import {
  acquireQueueLock,
  bumpStats,
  cancelLinkSentRecently,
  getSettings,
  handledRowSet,
  isProcessed,
  KEYS,
  logActivity,
  markLeft,
  markProcessed,
  markRowHandled,
  patchSettings,
  recordCancelLink,
  releaseQueueLock,
  setDraft,
  setLastError,
  unmarkProcessed,
} from '../shared/storage';
import { pendingOf, rowExcluded, triage } from '../shared/triage';
import type { ActivityEntry, ConversationSnapshot, GenerateResponse, PendingDraft, Settings } from '../shared/types';
import { sleep } from '../shared/utils';
import { findComposer, insertReply, sendReplySafely } from './composer';
import { installClock, startClockInterval, withBackgroundKeepAlive } from './clock';
import { mountOverlay } from './overlay';
import { sendCancelLink } from './panel';
import { listPendingRows, loadMoreRows, waitForTicket, type RowInfo } from './queue';
import { identityOf, readScreen } from './reader';

const DEBOUNCE_MS = 900;
const LOCK_TTL_MS = 45_000;
const LOCK_HEARTBEAT_MS = 15_000;
const MAX_ERRORS_IN_A_ROW = 2;
const MAX_AI_ERRORS_IN_A_ROW = 3;
const TAB_ID = Math.random().toString(36).slice(2);
/** Entre um ticket e outro: só o tempo de a lista atualizar. */
const BETWEEN_TICKETS_MS = 250;
/** Entre escrever e clicar em Enviar: o React do PVendas precisa registrar o texto. */
const TYPE_TO_SEND_MS = 400;
const TRANSLATED_ERROR = 'A tradução do Chrome está ligada na aba do PVendas: clique em "Mostrar original" para o robô ler o texto real do cliente.';

/** Com a página traduzida, o robô leria o texto traduzido (idioma e palavras erradas). */
const pageTranslated = (): boolean => /\btranslated-(ltr|rtl)\b/.test(document.documentElement.className);

/** Lê a tela e anota se o robô já mandou o link de cancelamento a este e-mail. */
async function withCancelLinkState(snapshot: ConversationSnapshot, ttlDays?: number): Promise<ConversationSnapshot> {
  return { ...snapshot, cancelLinkSent: await cancelLinkSentRecently(snapshot.ticket.email, Date.now(), ttlDays) };
}

/**
 * Depois da resposta (renovação/prazo com a assinatura ativa): clica em "Enviar link de cancelamento" do MESMO
 * cliente. Se a aba já passou para outro ticket, não clica em nada e devolve o que a equipe precisa fazer.
 */
async function cancelLinkAfterReply(email: string, ttlDays?: number): Promise<string | null> {
  const sameCustomer = (): boolean => {
    const s = readScreen();
    return Boolean(s && s.ticket.email === email && s.panel.state === 'loaded' && s.panel.accountEmail === email);
  };
  for (let i = 0; i < 12 && !sameCustomer(); i++) await sleep(250);
  if (!sameCustomer()) return 'a aba passou depois da resposta: clicar em "Enviar link de cancelamento" deste cliente';
  const sent = await sendCancelLink({ stillSame: sameCustomer, email });
  if (!sent.ok) return `link de cancelamento: ${sent.error}`;
  await recordCancelLink(email, Date.now(), ttlDays);
  return null;
}

const sameScreen = (key: string) => (): boolean => identityOf(readScreen()) === key;

async function generate(snapshot: ConversationSnapshot): Promise<GenerateResponse> {
  try {
    const response = await withBackgroundKeepAlive(
      () => chrome.runtime.sendMessage({ type: 'GENERATE', snapshot }) as Promise<GenerateResponse | undefined>,
    );
    return response ?? { ok: false, error: 'O background não respondeu.' };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error ?? '');
    if (/context invalidated/i.test(detail)) {
      return { ok: false, error: 'A extensão foi atualizada ou recarregada: recarregue a aba do PVendas (F5).' };
    }
    return {
      ok: false,
      error: detail ? `Falha de comunicação com o motor da extensão: ${detail}` : 'Falha de comunicação com o motor da extensão.',
    };
  }
}

/** Chave/endpoint errado ou extensão recarregada na aba: não adianta insistir. */
function isFatalAiError(res: Extract<GenerateResponse, { ok: false }>): boolean {
  if (res.status === 401 || res.status === 402 || res.status === 403 || res.status === 404) return true;
  return /não configurada|chave.*inv[aá]lida|unauthorized|forbidden|context invalidated|extensão foi atualizada/i.test(res.error);
}

/* =====================================================================
 * Fila: Atendimento Oficial (envia) e Teste (só mostra o que faria)
 * ===================================================================== */

let queueRunning = false;

const holdLock = (): Promise<boolean> => acquireQueueLock(TAB_ID, LOCK_TTL_MS);
const releaseLock = (): Promise<void> => releaseQueueLock(TAB_ID);

/** Só o Atendimento Oficial envia; o Teste percorre a fila sem enviar. */
const sendsAlone = (s: Settings): boolean => s.mode === 'auto_queue';

async function queueActive(): Promise<boolean> {
  const s = await getSettings();
  return s.status === 'activated' && (s.mode === 'simulate' || s.mode === 'auto_queue');
}

/** Espera em pedaços curtos, renovando o lock e saindo se o robô for pausado. */
async function idle(ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (!(await queueActive()) || !(await holdLock())) return false;
    await sleep(Math.min(2000, Math.max(0, end - Date.now())));
  }
  return true;
}

/** Outra aba está trabalhando: espera sem encerrar o loop e assume quando ela soltar. */
async function waitForLockRelease(ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (!(await queueActive())) return false;
    if (await holdLock()) return true;
    await sleep(Math.min(1000, Math.max(0, end - Date.now())));
  }
  return queueActive();
}

type Outcome = 'sent' | 'done' | 'retry' | 'stop' | 'ai_error' | 'ai_fatal';

/** Mantém a trava viva enquanto a tela carrega e a IA responde (senão outra aba assumia no meio). */
async function processRow(row: RowInfo): Promise<Outcome> {
  const stopHeartbeat = startClockInterval(() => {
    void holdLock();
  }, LOCK_HEARTBEAT_MS);
  try {
    return await processRowLocked(row);
  } finally {
    stopHeartbeat();
  }
}

async function processRowLocked(row: RowInfo): Promise<Outcome> {
  row.element.scrollIntoView({ block: 'center' });
  row.element.click();
  const screen = await waitForTicket(row);
  if (!screen) return 'retry'; // não abriu inteiro a tempo
  const currentSettings = await getSettings();
  const ttlDays = currentSettings.customization.vars.cancelLinkDays;
  const snapshot = await withCancelLinkState(screen, ttlDays);

  const key = identityOf(snapshot);
  if (!key) return 'retry';
  const base = { at: Date.now(), client: row.name || '(sem nome)', subject: row.subject, email: snapshot.ticket.email, clientText: pendingOf(snapshot).slice(0, 1500) };
  const close = async (action: ActivityEntry['action'], detail: string, text?: string): Promise<Outcome> => {
    await markRowHandled(row.key);
    await bumpStats(action === 'sent' ? 'sent' : action === 'would_send' ? 'wouldSend' : action === 'error' ? 'errors' : 'left');
    await logActivity({ ...base, action, detail, ...(text ? { text } : {}) });
    return action === 'sent' ? 'sent' : 'done';
  };

  if (await isProcessed(key)) {
    await markRowHandled(row.key);
    return 'done';
  }

  const tri = triage(snapshot, new Date(), currentSettings.customization);
  if (tri.outcome === 'skip') {
    await markRowHandled(row.key);
    return 'done';
  }
  if (tri.outcome === 'ignore') return close('ignore', tri.reason);
  if (tri.outcome === 'operator') return close('left', tri.reason);
  if (tri.outcome === 'cancel_link') {
    if (!sendsAlone(await getSettings())) return close('would_send', `CANCEL_LINK: ${tri.reason}: clicaria em "Enviar link de cancelamento"`);
    if (!sameScreen(key)()) return 'retry';
    await markProcessed(key); // antes do clique: se algo falhar no meio, não manda de novo
    const sent = await sendCancelLink({ stillSame: sameScreen(key), email: snapshot.ticket.email });
    if (!sent.ok) return close('error', `Link de cancelamento: ${sent.error}`);
    await recordCancelLink(snapshot.ticket.email, Date.now(), ttlDays);
    await setLastError('');
    return close('sent', `CANCEL_LINK: ${tri.reason}: link de cancelamento enviado pelo botão do cartão`);
  }

  const response = await generate(snapshot);
  if (!response.ok) {
    await setLastError(response.error);
    await bumpStats('errors');
    await logActivity({ ...base, action: 'error', detail: response.error });
    return isFatalAiError(response) ? 'ai_fatal' : 'ai_error';
  }
  const { reply, decision } = response;
  if (decision.blocked) {
    return close(reply.case_id === 'IGNORAR' ? 'ignore' : 'left', `${reply.case_id}: ${decision.reasons.join(' • ')}`, reply.response || undefined);
  }

  const withLink = tri.cancelLink === 'send' ? ' + link de cancelamento pelo botão' : '';
  if (!sendsAlone(await getSettings())) return close('would_send', `${reply.case_id}${withLink}: ${reply.summary}`, reply.response);
  if (!sameScreen(key)()) return 'retry';

  await markProcessed(key); // antes do clique: se algo falhar no meio, não reenvia
  await sendReplySafely(reply.response, { stillSame: sameScreen(key), thinkMs: TYPE_TO_SEND_MS });
  await setLastError('');
  if (tri.cancelLink === 'send') {
    const pending = await cancelLinkAfterReply(snapshot.ticket.email, ttlDays);
    if (pending) {
      await bumpStats('left');
      await logActivity({ ...base, at: Date.now(), action: 'left', detail: `${reply.case_id} enviado; falta ${pending}` });
    }
  }
  return close('sent', `${reply.case_id}${withLink}: ${reply.summary}`, reply.response);
}

async function queueLoop(): Promise<void> {
  if (queueRunning) return;
  queueRunning = true;
  const retries = new Map<string, number>();
  let errors = 0;
  let aiErrors = 0;
  try {
    await setDraft(null); // rascunho da aprovação manual não fica na tela durante a fila
    while (await queueActive()) {
      if (!(await holdLock())) {
        if (!(await waitForLockRelease(LOCK_TTL_MS))) break; // outra aba do PVendas já está trabalhando
        continue;
      }
      if (pageTranslated()) {
        await setLastError(TRANSLATED_ERROR);
        if (!(await idle(5000))) break;
        continue;
      }
      const settings = await getSettings();
      const handled = await handledRowSet();
      let next: RowInfo | undefined;
      for (const row of listPendingRows()) {
        if (handled.has(row.key)) continue;
        if (rowExcluded(row.subject, row.tags, settings.excludeRowPattern)) {
          await markRowHandled(row.key);
          await bumpStats('left');
          await logActivity({ at: Date.now(), client: row.name, subject: row.subject, action: 'left', detail: 'Filtrado pela lista (assunto/etiqueta)' });
          continue;
        }
        next = row;
        break;
      }
      if (!next) {
        if (await loadMoreRows()) continue; // ainda havia e-mails mais abaixo na lista
        if (!(await idle(Math.max(10, settings.scanIntervalSec) * 1000))) break;
        continue;
      }

      let outcome: Outcome;
      try {
        outcome = await processRow(next);
        errors = outcome === 'retry' ? errors : 0;
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Erro inesperado.';
        await markRowHandled(next.key); // envio incerto: nunca tentar de novo sozinho
        await bumpStats('errors');
        await logActivity({ at: Date.now(), client: next.name, subject: next.subject, action: 'error', detail });
        await setLastError(detail);
        outcome = ++errors >= MAX_ERRORS_IN_A_ROW ? 'stop' : 'done';
      }

      // Pausa na hora com chave/endpoint errado, ou depois de 3 falhas seguidas da IA.
      const wasAiError = outcome === 'ai_error' || outcome === 'ai_fatal';
      if (wasAiError) {
        aiErrors++;
        if (outcome === 'ai_fatal' || aiErrors >= MAX_AI_ERRORS_IN_A_ROW) {
          await patchSettings({ status: 'connection_error' });
          break;
        }
        outcome = 'retry';
      } else if (outcome !== 'retry') {
        aiErrors = 0;
      }
      if (outcome === 'stop') {
        await patchSettings({ status: 'paused' });
        await setLastError('Robô pausado: dois erros seguidos. Confira os últimos tickets antes de retomar.');
        break;
      }
      if (outcome === 'retry') {
        const n = (retries.get(next.key) ?? 0) + 1;
        retries.set(next.key, n);
        if (n >= 2) {
          retries.delete(next.key);
          await markRowHandled(next.key);
          await bumpStats('left');
          await logActivity({
            at: Date.now(),
            client: next.name,
            subject: next.subject,
            action: 'left',
            detail: wasAiError
              ? 'Falha repetida ao consultar a IA (ficou para a equipe)'
              : 'Não deu para ler o ticket inteiro (conversa ou cartão não carregou)',
          });
        }
      }
      if (!(await idle(BETWEEN_TICKETS_MS))) break;
    }
  } finally {
    queueRunning = false;
    await releaseLock();
  }
}

/* =====================================================================
 * Aprovação manual: só a conversa aberta
 * ===================================================================== */

let timer: number | undefined;
let busy = false;

function schedule(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    void run();
  }, DEBOUNCE_MS);
}

/** Rascunho de outro ticket não fica na tela. */
async function clearStaleDraft(conversationId: string | null): Promise<void> {
  const stored = await chrome.storage.local.get(KEYS.draft);
  const draft = stored[KEYS.draft] as PendingDraft | undefined;
  if (draft && (!conversationId || draft.conversationId !== conversationId)) await setDraft(null);
}

async function run(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    const settings = await getSettings();
    if (settings.status !== 'activated') return;
    if (settings.mode !== 'manual_approval') {
      void queueLoop();
      return;
    }

    if (pageTranslated()) {
      await setLastError(TRANSLATED_ERROR);
      return;
    }
    const first = readScreen();
    await clearStaleDraft(first?.conversationId ?? null);
    if (!first?.lastClientMessage || first.lastSender !== 'client') return;
    const screen = await waitForTicket(null);
    const key = identityOf(screen);
    if (!screen || !key || (await isProcessed(key))) return;
    const snapshot = await withCancelLinkState(screen, settings.customization.vars.cancelLinkDays);
    await markProcessed(key);

    const tri = triage(snapshot, new Date(), settings.customization);
    if (tri.outcome === 'skip') return;
    const draft = (over: Partial<PendingDraft> & Pick<PendingDraft, 'reply'>): PendingDraft => ({
      key,
      conversationId: snapshot.conversationId,
      blocked: true,
      reasons: [],
      state: 'pending',
      ...over,
    });
    if (tri.outcome === 'operator' || tri.outcome === 'ignore' || tri.outcome === 'cancel_link') {
      const caseId = tri.outcome === 'ignore' ? 'IGNORAR' : tri.outcome === 'cancel_link' ? 'CANCEL_LINK' : 'OPERADOR';
      const reason = tri.outcome === 'cancel_link' ? `${tri.reason}: clique em "Enviar link de cancelamento" no cartão` : tri.reason;
      await unmarkProcessed(key);
      await markLeft(key);
      await setDraft(
        draft({
          reply: { language: snapshot.ticket.language, case_id: caseId, source: 'template', summary: reason, reason: '', response: '' },
          reasons: [reason],
        }),
      );
      return;
    }

    const response = await generate(snapshot);
    if (!response.ok) {
      await unmarkProcessed(key);
      await setLastError(response.error);
      await patchSettings({ status: 'connection_error' });
      return;
    }
    if (!sameScreen(key)()) {
      await unmarkProcessed(key);
      schedule();
      return;
    }
    if (response.decision.blocked) {
      await unmarkProcessed(key);
      await markLeft(key);
    }
    await setDraft(draft({ reply: response.reply, blocked: response.decision.blocked, reasons: response.decision.reasons }));
    await setLastError('');
  } catch (error) {
    await setLastError(error instanceof Error ? error.message : 'Erro inesperado no content script.');
  } finally {
    busy = false;
  }
}

function assertSame(draft: PendingDraft): void {
  if (!sameScreen(draft.key)()) throw new Error('A conversa mudou desde que o rascunho foi gerado. Descarte-o e gere outro.');
}

function main(): void {
  installClock();
  mountOverlay({
    async onApprove(draft, text) {
      assertSame(draft);
      await markProcessed(draft.key); // antes do clique: se algo falhar no meio, não reenvia
      await sendReplySafely(text, { stillSame: sameScreen(draft.key), thinkMs: 400 });
      await setDraft({ ...draft, state: 'sent' });
    },
    async onInsert(draft, text) {
      assertSame(draft);
      if (!findComposer()) throw new Error('Campo de resposta não encontrado.');
      insertReply(text);
    },
    async onDiscard(draft) {
      await setDraft({ ...draft, state: 'discarded' });
    },
  });

  const observer = new MutationObserver(() => {
    if (!queueRunning) schedule();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[KEYS.settings]) return;
    const next = changes[KEYS.settings].newValue as Partial<Settings> | undefined;
    // Ao ativar o modo fila vindo de outra aba, inicia na hora sem depender do setTimeout freado em aba oculta.
    if (next?.status === 'activated' && next.mode !== 'manual_approval') {
      window.clearTimeout(timer);
      void queueLoop();
      return;
    }
    schedule();
  });

  window.addEventListener('pagehide', () => {
    void releaseLock();
  });

  schedule();
}

if (window.top === window) main();
