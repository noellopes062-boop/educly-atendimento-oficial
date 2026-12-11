import { sanitizeUrl, STEP_LABEL } from '../shared/diagnostics';
import {
  accessLinkSentRecently,
  acquireQueueLock,
  bumpStats,
  cancelLinkSentRecently,
  getSettings,
  handledRowSet,
  isProcessed,
  KEYS,
  logActivity,
  logDiag,
  markLeft,
  markProcessed,
  markRowHandled,
  patchSettings,
  providerConfig,
  recordAccessLink,
  recordCancelLink,
  releaseQueueLock,
  setDraft,
  setLastError,
  setLiveState,
  unmarkProcessed,
} from '../shared/storage';
import { pendingOf, rowExcluded, triage } from '../shared/triage';
import type { ActivityEntry, BotStep, ConversationSnapshot, DiagnosticLevel, DomProbe, GenerateResponse, PendingDraft, Settings } from '../shared/types';
import { sleep } from '../shared/utils';
import { getExtensionVersion } from '../shared/version';
import { installClock, startClockInterval, withBackgroundKeepAlive } from './clock';
import { findComposer, insertReply, sendReplySafely } from './composer';
import { CONVERSATION_SELECTOR } from './extractor';
import { mountOverlay } from './overlay';
import { readPanel, sendAccessLink, sendCancelLink } from './panel';
import { listPendingRows, loadMoreRows, readRow, ROW_SELECTOR, waitForTicket, type RowInfo } from './queue';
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

/* =====================================================================
 * Feedback visual ao vivo + trilha de diagnóstico por etapa
 * ===================================================================== */

let lastDiagSignature = '';

function collectDomProbe(handled?: Set<string>): DomProbe {
  const allRows = Array.from(document.querySelectorAll<HTMLElement>(ROW_SELECTOR)).map(readRow);
  const pendingRows = allRows.filter((r) => r.pending && !r.botScheduled);
  const botRows = allRows.filter((r) => r.botScheduled);
  const handledCount = handled ? pendingRows.filter((r) => handled.has(r.key)).length : 0;
  const panel = readPanel(document);
  return {
    rowsTotal: allRows.length,
    rowsPending: pendingRows.length,
    rowsBot: botRows.length,
    rowsHandled: handledCount,
    hasConversation: Boolean(document.querySelector(CONVERSATION_SELECTOR)),
    hasPanel: Boolean(document.querySelector('aside.m-cliente')),
    panelState: panel.state,
    hasComposer: Boolean(findComposer(document)),
    translated: pageTranslated(),
  };
}

interface ReportOptions {
  level?: DiagnosticLevel;
  client?: string;
  subject?: string;
  dom?: DomProbe;
  meta?: Record<string, string | number | boolean | null>;
  /** false = atualiza apenas o indicador visual ao vivo, sem adicionar linha ao log. */
  log?: boolean;
  /** true = registra no log mesmo se a mensagem repetir a anterior. */
  forceLog?: boolean;
}

function reportStep(step: BotStep, detail: string, opts: ReportOptions = {}): void {
  const level: DiagnosticLevel = opts.level ?? (step === 'error' ? 'error' : 'info');
  const now = Date.now();
  void setLiveState({
    at: now,
    tabId: TAB_ID,
    url: sanitizeUrl(window.location?.href),
    version: getExtensionVersion(),
    step,
    stepLabel: STEP_LABEL[step],
    detail,
    level,
    ...(opts.client ? { client: opts.client } : {}),
    ...(opts.subject ? { subject: opts.subject } : {}),
    ...(opts.dom ? { dom: opts.dom } : {}),
  });

  if (opts.log === false) return;
  const sig = `${step}|${level}|${detail}|${opts.client ?? ''}`;
  if (!opts.forceLog && sig === lastDiagSignature) return;
  lastDiagSignature = sig;
  void logDiag({
    at: now,
    source: 'content',
    step,
    level,
    message: detail,
    ...(opts.meta ? { meta: opts.meta } : {}),
  });
}

/** Lê a tela e anota se o robô já mandou o link de cancelamento ou de acesso a este e-mail. */
async function withCancelLinkState(snapshot: ConversationSnapshot, ttlDays?: number): Promise<ConversationSnapshot> {
  const [cancelLinkSent, accessLinkSent] = await Promise.all([
    cancelLinkSentRecently(snapshot.ticket.email, Date.now(), ttlDays),
    accessLinkSentRecently(snapshot.ticket.email),
  ]);
  return { ...snapshot, cancelLinkSent, accessLinkSent };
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
  const client = row.name || '(sem nome)';
  const subject = row.subject || '(sem assunto)';
  reportStep('opening_ticket', `Abrindo linha da fila (${row.language || 'sem idioma'})`, {
    client,
    subject,
    meta: { rowLang: row.language || null, tags: row.tags || null },
    forceLog: true,
  });
  row.element.scrollIntoView({ block: 'center' });
  row.element.click();

  let lastWaitReason = '';
  const screen = await waitForTicket(row, document, 25_000, 250, (reason) => {
    lastWaitReason = reason;
    reportStep('waiting_ticket', reason, {
      client,
      subject,
      level: reason.startsWith('estabilizando') || reason.startsWith('expandindo') ? 'info' : 'warn',
      dom: collectDomProbe(),
    });
  });
  if (!screen) {
    reportStep('waiting_ticket', `Tempo esgotado ao carregar ticket: ${lastWaitReason || 'tela não estabilizou'}`, {
      level: 'warn',
      client,
      subject,
      dom: collectDomProbe(),
      forceLog: true,
    });
    return 'retry'; // não abriu inteiro a tempo
  }

  const currentSettings = await getSettings();
  const ttlDays = currentSettings.customization.vars.cancelLinkDays;
  const snapshot = await withCancelLinkState(screen, ttlDays);

  const key = identityOf(snapshot);
  if (!key) {
    reportStep('reading_screen', 'Identidade do ticket vazia (sem e-mail ou mensagens)', {
      level: 'warn',
      client,
      subject,
      dom: collectDomProbe(),
      forceLog: true,
    });
    return 'retry';
  }

  reportStep(
    'reading_screen',
    `Ticket lido: ${snapshot.messages.length} msg(s), último=${snapshot.lastSender ?? 'nenhum'}, idioma=${snapshot.ticket.language || '?'}, cartão=${snapshot.panel.state}`,
    {
      client,
      subject,
      meta: {
        msgs: snapshot.messages.length,
        lastSender: snapshot.lastSender,
        lang: snapshot.ticket.language || null,
        panelState: snapshot.panel.state,
        canReply: snapshot.ticket.canReplyByEmail,
      },
    },
  );

  const base = { at: Date.now(), client, subject: row.subject, email: snapshot.ticket.email, clientText: pendingOf(snapshot).slice(0, 1500) };
  const close = async (action: ActivityEntry['action'], detail: string, text?: string): Promise<Outcome> => {
    await markRowHandled(row.key);
    await bumpStats(action === 'sent' ? 'sent' : action === 'would_send' ? 'wouldSend' : action === 'error' ? 'errors' : 'left');
    await logActivity({ ...base, action, detail, ...(text ? { text } : {}) });
    return action === 'sent' ? 'sent' : 'done';
  };

  if (await isProcessed(key)) {
    reportStep('reading_screen', 'Ticket já processado antes — pulando linha', { client, subject });
    await markRowHandled(row.key);
    return 'done';
  }

  const tri = triage(snapshot, new Date(), currentSettings.customization);
  reportStep('triaging', `Triagem: ${tri.outcome}${tri.reason ? ` — ${tri.reason}` : ''}`, {
    client,
    subject,
    meta: {
      outcome: tri.outcome,
      allowed: tri.outcome === 'ai' ? tri.allowed.length : 0,
      cancelLink: tri.outcome === 'ai' ? (tri.cancelLink ?? null) : null,
      lang: snapshot.ticket.language || null,
    },
  });

  if (tri.outcome === 'skip') {
    await markRowHandled(row.key);
    return 'done';
  }
  if (tri.outcome === 'ignore') return close('ignore', tri.reason);
  if (tri.outcome === 'operator') return close('left', tri.reason);
  if (tri.outcome === 'cancel_link') {
    if (!sendsAlone(await getSettings())) return close('would_send', `CANCEL_LINK: ${tri.reason}: clicaria em "Enviar link de cancelamento"`);
    if (!sameScreen(key)()) {
      reportStep('sending', 'Ticket mudou antes do clique no link de cancelamento', { level: 'warn', client, subject, forceLog: true });
      return 'retry';
    }
    reportStep('sending', 'Clicando em "Enviar link de cancelamento" no cartão', { client, subject, forceLog: true });
    await markProcessed(key); // antes do clique: se algo falhar no meio, não manda de novo
    const sent = await sendCancelLink({ stillSame: sameScreen(key), email: snapshot.ticket.email });
    if (!sent.ok) {
      reportStep('error', `Falha no link de cancelamento: ${sent.error}`, { level: 'error', client, subject, forceLog: true });
      return close('error', `Link de cancelamento: ${sent.error}`);
    }
    await recordCancelLink(snapshot.ticket.email, Date.now(), ttlDays);
    await setLastError('');
    reportStep('sending', 'Link de cancelamento enviado pelo cartão', { client, subject, forceLog: true });
    return close('sent', `CANCEL_LINK: ${tri.reason}: link de cancelamento enviado pelo botão do cartão`);
  }

  reportStep('calling_ai', `Consultando IA (${tri.allowed.length} casos permitidos, idioma=${snapshot.ticket.language || '?'})`, {
    client,
    subject,
    forceLog: true,
  });
  const aiStart = Date.now();
  const response = await generate(snapshot);
  const aiMs = Date.now() - aiStart;
  if (!response.ok) {
    reportStep('error', `Falha na IA (${aiMs}ms): ${response.error}`, {
      level: 'error',
      client,
      subject,
      meta: { status: response.status ?? null, ms: aiMs },
      forceLog: true,
    });
    await setLastError(response.error);
    await bumpStats('errors');
    await logActivity({ ...base, action: 'error', detail: response.error });
    return isFatalAiError(response) ? 'ai_fatal' : 'ai_error';
  }
  const { reply, decision } = response;
  reportStep(
    'calling_ai',
    decision.blocked
      ? `IA/Trava bloqueou (${aiMs}ms) · ${reply.case_id}: ${decision.reasons.join(' • ')}`
      : `IA aprovou (${aiMs}ms) · ${reply.case_id} (${reply.language}): ${reply.summary}`,
    {
      level: decision.blocked ? 'warn' : 'info',
      client,
      subject,
      meta: { caseId: reply.case_id, blocked: decision.blocked, ms: aiMs },
      forceLog: true,
    },
  );
  if (decision.blocked) {
    return close(reply.case_id === 'IGNORAR' ? 'ignore' : 'left', `${reply.case_id}: ${decision.reasons.join(' • ')}`, reply.response || undefined);
  }

  if (reply.case_id === 'LA') {
    if (!sendsAlone(await getSettings())) {
      reportStep('sending', 'Modo Teste: simulado LA — clicaria em "Enviar link de acesso" (não clicado)', { client, subject, forceLog: true });
      return close('would_send', 'LA: clicaria em "Enviar link de acesso" no cartão (magic link + resposta oficial)', reply.response);
    }
    if (!sameScreen(key)()) {
      reportStep('sending', 'Ticket mudou antes do clique no link de acesso — tentando novamente', { level: 'warn', client, subject, forceLog: true });
      return 'retry';
    }
    reportStep('sending', 'Clicando em "Enviar link de acesso" no cartão (/LA)', { client, subject, forceLog: true });
    await markProcessed(key); // antes do clique: se algo falhar no meio, não clica de novo
    const sent = await sendAccessLink({ stillSame: sameScreen(key), email: snapshot.ticket.email });
    if (!sent.ok) {
      reportStep('error', `Falha no link de acesso: ${sent.error}`, { level: 'error', client, subject, forceLog: true });
      return close('error', `Link de acesso (/LA): ${sent.error}`);
    }
    await recordAccessLink(snapshot.ticket.email);
    await setLastError('');
    reportStep('sending', 'Link de acesso (/LA) enviado pelo botão do cartão', { client, subject, forceLog: true });
    return close('sent', 'LA: link de acesso enviado pelo botão do cartão (magic link + resposta oficial)', reply.response);
  }

  const withLink = tri.cancelLink === 'send' ? ' + link de cancelamento pelo botão' : '';
  if (!sendsAlone(await getSettings())) {
    reportStep('sending', `Modo Teste: simulado ${reply.case_id}${withLink} (não enviado)`, { client, subject, forceLog: true });
    return close('would_send', `${reply.case_id}${withLink}: ${reply.summary}`, reply.response);
  }
  if (!sameScreen(key)()) {
    reportStep('sending', 'Ticket mudou antes de escrever a resposta — tentando novamente', { level: 'warn', client, subject, forceLog: true });
    return 'retry';
  }

  reportStep('sending', `Escrevendo e enviando resposta (${reply.case_id})`, { client, subject, forceLog: true });
  await markProcessed(key); // antes do clique: se algo falhar no meio, não reenvia
  await sendReplySafely(reply.response, { stillSame: sameScreen(key), thinkMs: TYPE_TO_SEND_MS });
  await setLastError('');
  if (tri.cancelLink === 'send') {
    reportStep('sending', 'Resposta enviada; acionando link de cancelamento no cartão', { client, subject, forceLog: true });
    const pending = await cancelLinkAfterReply(snapshot.ticket.email, ttlDays);
    if (pending) {
      reportStep('sending', `Resposta enviada, mas faltou link: ${pending}`, { level: 'warn', client, subject, forceLog: true });
      await bumpStats('left');
      await logActivity({ ...base, at: Date.now(), action: 'left', detail: `${reply.case_id} enviado; falta ${pending}` });
    }
  }
  reportStep('sending', `Concluído: ${reply.case_id}${withLink}`, { client, subject, forceLog: true });
  return close('sent', `${reply.case_id}${withLink}: ${reply.summary}`, reply.response);
}

async function queueLoop(): Promise<void> {
  if (queueRunning) return;
  queueRunning = true;
  const retries = new Map<string, number>();
  let errors = 0;
  let aiErrors = 0;
  let exitReason = 'robô pausado ou desativado';
  try {
    const initial = await getSettings();
    reportStep('scanning', `Loop da fila iniciado (modo=${initial.mode})`, {
      dom: collectDomProbe(),
      meta: { mode: initial.mode, scanIntervalSec: initial.scanIntervalSec },
      forceLog: true,
    });
    await setDraft(null); // rascunho da aprovação manual não fica na tela durante a fila
    while (await queueActive()) {
      if (!(await holdLock())) {
        reportStep('waiting_lock', 'Outra aba do PVendas está segurando a trava da fila (aguardando liberar)', {
          level: 'warn',
          dom: collectDomProbe(),
        });
        if (!(await waitForLockRelease(LOCK_TTL_MS))) {
          exitReason = 'encerrado enquanto aguardava trava de outra aba';
          break; // outra aba do PVendas já está trabalhando
        }
        continue;
      }
      if (pageTranslated()) {
        reportStep('error', TRANSLATED_ERROR, {
          level: 'error',
          dom: collectDomProbe(),
        });
        await setLastError(TRANSLATED_ERROR);
        if (!(await idle(5000))) {
          exitReason = 'parado durante aviso de página traduzida';
          break;
        }
        continue;
      }
      const settings = await getSettings();
      const handled = await handledRowSet();
      const dom = collectDomProbe(handled);
      const pendingRows = listPendingRows();
      let next: RowInfo | undefined;
      let excludedCount = 0;
      for (const row of pendingRows) {
        if (handled.has(row.key)) continue;
        if (rowExcluded(row.subject, row.tags, settings.excludeRowPattern)) {
          excludedCount++;
          await markRowHandled(row.key);
          await bumpStats('left');
          await logActivity({ at: Date.now(), client: row.name, subject: row.subject, action: 'left', detail: 'Filtrado pela lista (assunto/etiqueta)' });
          continue;
        }
        next = row;
        break;
      }
      if (!next) {
        const loadedMore = await loadMoreRows();
        if (loadedMore) {
          reportStep('scanning', 'Fim das linhas visíveis — mais tickets carregados na lista', { dom: collectDomProbe(handled), forceLog: true });
          continue; // ainda havia e-mails mais abaixo na lista
        }
        const scanSec = Math.max(10, settings.scanIntervalSec);
        let waitDetail: string;
        let waitLevel: DiagnosticLevel = 'info';
        if (dom.rowsTotal === 0) {
          waitDetail = `Nenhuma linha da fila (${ROW_SELECTOR}) encontrada na tela — aguardando ${scanSec}s`;
          waitLevel = 'warn';
        } else if (dom.rowsPending === 0) {
          waitDetail = `${dom.rowsTotal} linha(s) na tela, mas 0 pendentes (${dom.rowsBot} com bot agendado) — aguardando ${scanSec}s`;
        } else {
          waitDetail = `${dom.rowsTotal} linha(s) na tela: todas as ${dom.rowsPending} pendentes já foram avaliadas (${dom.rowsHandled} já vistas${excludedCount ? `, ${excludedCount} filtradas` : ''}) — aguardando ${scanSec}s`;
        }
        reportStep('waiting_scan', waitDetail, {
          level: waitLevel,
          dom,
          meta: {
            rowsTotal: dom.rowsTotal,
            rowsPending: dom.rowsPending,
            rowsBot: dom.rowsBot,
            rowsHandled: dom.rowsHandled,
            excluded: excludedCount,
          },
        });
        if (!(await idle(scanSec * 1000))) {
          exitReason = 'parado durante espera da próxima varredura';
          break;
        }
        continue;
      }

      reportStep('scanning', `Fila: ${dom.rowsPending - dom.rowsHandled} ticket(s) novo(s) de ${dom.rowsTotal} linha(s)`, {
        dom,
        client: next.name || '(sem nome)',
        subject: next.subject || '(sem assunto)',
        log: false,
      });

      let outcome: Outcome;
      try {
        outcome = await processRow(next);
        errors = outcome === 'retry' ? errors : 0;
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'Erro inesperado.';
        reportStep('error', `Exceção ao processar ticket: ${detail}`, {
          level: 'error',
          client: next.name || '(sem nome)',
          subject: next.subject || '(sem assunto)',
          dom: collectDomProbe(),
          forceLog: true,
        });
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
          exitReason = outcome === 'ai_fatal' ? 'erro fatal de IA/chave/contexto' : `${aiErrors} falhas seguidas de IA`;
          await patchSettings({ status: 'connection_error' });
          break;
        }
        outcome = 'retry';
      } else if (outcome !== 'retry') {
        aiErrors = 0;
      }
      if (outcome === 'stop') {
        exitReason = 'dois erros seguidos ao enviar/processar';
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
      if (!(await idle(BETWEEN_TICKETS_MS))) {
        exitReason = 'parado entre tickets';
        break;
      }
    }
  } finally {
    queueRunning = false;
    await releaseLock();
    const after = await getSettings();
    const isErr = after.status === 'connection_error' || exitReason.includes('erro');
    reportStep(isErr ? 'error' : 'idle', `Fila parada: ${exitReason} (status=${after.status}, modo=${after.mode})`, {
      level: isErr ? 'error' : 'info',
      dom: collectDomProbe(),
      meta: { status: after.status, mode: after.mode },
      forceLog: true,
    });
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
    if (settings.status !== 'activated') {
      reportStep('idle', `Robô ${settings.status === 'paused' ? 'pausado' : settings.status === 'connection_error' ? 'em erro de conexão' : 'desativado'} (modo=${settings.mode})`, {
        level: settings.status === 'connection_error' ? 'error' : 'info',
        dom: collectDomProbe(),
        log: false,
      });
      return;
    }
    if (settings.mode !== 'manual_approval') {
      void queueLoop();
      return;
    }

    if (pageTranslated()) {
      reportStep('error', TRANSLATED_ERROR, { level: 'error', dom: collectDomProbe() });
      await setLastError(TRANSLATED_ERROR);
      return;
    }
    const first = readScreen();
    await clearStaleDraft(first?.conversationId ?? null);
    if (!first) {
      reportStep('waiting_scan', 'Aprovação manual: abra um ticket (nenhuma .m-conversa-dentro na tela)', {
        level: 'warn',
        dom: collectDomProbe(),
      });
      return;
    }
    if (!first.lastClientMessage || first.lastSender !== 'client') {
      reportStep('waiting_scan', `Aprovação manual: última mensagem não é do cliente (remetente=${first.lastSender ?? 'nenhum'})`, {
        client: first.ticket.name || '(sem nome)',
        subject: first.ticket.subject || '(sem assunto)',
        dom: collectDomProbe(),
      });
      return;
    }

    let lastWaitReason = '';
    const screen = await waitForTicket(null, document, 25_000, 250, (reason) => {
      lastWaitReason = reason;
      reportStep('waiting_ticket', `Aprovação manual: ${reason}`, {
        client: first.ticket.name || '(sem nome)',
        subject: first.ticket.subject || '(sem assunto)',
        level: reason.startsWith('estabilizando') || reason.startsWith('expandindo') ? 'info' : 'warn',
        dom: collectDomProbe(),
      });
    });
    const key = identityOf(screen);
    if (!screen || !key) {
      reportStep('waiting_ticket', `Aprovação manual: ticket não estabilizou (${lastWaitReason || 'sem identidade'})`, {
        level: 'warn',
        dom: collectDomProbe(),
        forceLog: true,
      });
      return;
    }
    if (await isProcessed(key)) {
      reportStep('reading_screen', 'Aprovação manual: conversa já avaliada', {
        client: screen.ticket.name || '(sem nome)',
        subject: screen.ticket.subject || '(sem assunto)',
        log: false,
      });
      return;
    }
    const snapshot = await withCancelLinkState(screen, settings.customization.vars.cancelLinkDays);
    await markProcessed(key);

    const tri = triage(snapshot, new Date(), settings.customization);
    reportStep('triaging', `Aprovação manual — triagem: ${tri.outcome}${tri.reason ? ` (${tri.reason})` : ''}`, {
      client: snapshot.ticket.name || '(sem nome)',
      subject: snapshot.ticket.subject || '(sem assunto)',
    });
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

    reportStep('calling_ai', `Aprovação manual — consultando IA (${tri.allowed.length} casos)`, {
      client: snapshot.ticket.name || '(sem nome)',
      subject: snapshot.ticket.subject || '(sem assunto)',
      forceLog: true,
    });
    const response = await generate(snapshot);
    if (!response.ok) {
      reportStep('error', `Aprovação manual — erro de IA: ${response.error}`, {
        level: 'error',
        client: snapshot.ticket.name || '(sem nome)',
        subject: snapshot.ticket.subject || '(sem assunto)',
        forceLog: true,
      });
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
    reportStep('waiting_scan', `Rascunho pronto: ${response.reply.case_id}${response.decision.blocked ? ' (fica com você)' : ''}`, {
      client: snapshot.ticket.name || '(sem nome)',
      subject: snapshot.ticket.subject || '(sem assunto)',
      forceLog: true,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Erro inesperado no content script.';
    reportStep('error', msg, { level: 'error', dom: collectDomProbe(), forceLog: true });
    await setLastError(msg);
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
      if (draft.reply.case_id === 'LA') {
        const email = readScreen()?.ticket.email ?? '';
        const sent = await sendAccessLink({ stillSame: sameScreen(draft.key), email });
        if (!sent.ok) throw new Error(`Link de acesso: ${sent.error}`);
        await recordAccessLink(email);
        await setDraft({ ...draft, state: 'sent' });
        return;
      }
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

  void getSettings().then((s) => {
    const cfg = providerConfig(s);
    const dom = collectDomProbe();
    reportStep(
      'boot',
      `Script iniciado na aba (status=${s.status}, modo=${s.mode}, chave=${cfg.apiKey ? 'ok' : 'ausente'}, linhas=${dom.rowsTotal})`,
      {
        dom,
        meta: {
          status: s.status,
          mode: s.mode,
          provider: cfg.provider,
          hasKey: Boolean(cfg.apiKey),
          rowsTotal: dom.rowsTotal,
        },
        forceLog: true,
      },
    );
  });

  const observer = new MutationObserver(() => {
    if (!queueRunning) schedule();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[KEYS.settings]) return;
    const next = changes[KEYS.settings].newValue as Partial<Settings> | undefined;
    void logDiag({
      source: 'content',
      step: 'settings',
      level: 'info',
      message: `Configuração alterada (status=${next?.status ?? '?'}, modo=${next?.mode ?? '?'})`,
      meta: { status: next?.status ?? null, mode: next?.mode ?? null },
    });
    // Ao ativar o modo fila vindo de outra aba, inicia na hora sem depender do setTimeout freado em aba oculta.
    if (next?.status === 'activated' && next.mode !== 'manual_approval') {
      window.clearTimeout(timer);
      void queueLoop();
      return;
    }
    if (next?.status && next.status !== 'activated') {
      reportStep('idle', `Robô ${next.status === 'paused' ? 'pausado' : next.status === 'connection_error' ? 'em erro de conexão' : 'desativado'}`, {
        level: next.status === 'connection_error' ? 'error' : 'info',
        dom: collectDomProbe(),
        log: false,
      });
    }
    schedule();
  });

  window.addEventListener('pagehide', () => {
    void releaseLock();
  });

  schedule();
}

if (window.top === window) main();
