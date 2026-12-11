import { fnv1a } from '../shared/security';
import type { ConversationSnapshot } from '../shared/types';
import { normalizeText, sleep } from '../shared/utils';
import { expandPayments } from './panel';
import { identityOf, readScreen } from './reader';

/** Linha da lista de conversas do PVendas (EmailList.tsx). */
export const ROW_SELECTOR = 'button.m-linha';

export interface RowInfo {
  element: HTMLElement;
  name: string;
  subject: string;
  language: string;
  /** Pode precisar de resposta (não está apagada; fechada também: o cliente pode ter escrito depois). */
  pending: boolean;
  /** O Bot do servidor vai responder. */
  botScheduled: boolean;
  /** Texto das etiquetas da linha. */
  tags: string;
  /** Identidade estável da linha (muda quando chega outro e-mail). */
  key: string;
}

const text = (root: Element, selector: string): string => (root.querySelector(selector)?.textContent ?? '').replace(/\s+/g, ' ').trim();

export function readRow(row: HTMLElement): RowInfo {
  const name = text(row, '.m-linha-nome');
  const subject = text(row, '.m-linha-assunto-texto');
  const language = text(row, '.m-linha-idioma');
  const newText = text(row, '.m-linha-sinais [data-tom="novo"]');
  const tags = Array.from(row.querySelectorAll('.m-etiqueta'))
    .map((t) => (t.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' | ');
  return {
    element: row,
    name,
    subject,
    language: language.trim().toLowerCase(),
    pending: !row.hasAttribute('data-apagada'),
    botScheduled: Boolean(row.querySelector('.au-etiqueta-bot')),
    tags,
    key: fnv1a(`${name}|${subject}|${language}|${newText}`),
  };
}

/** Tickets esperando resposta: o 1º e-mail do cliente também (não só os "e-mail novo"). */
export function listPendingRows(doc: ParentNode = document): RowInfo[] {
  return Array.from(doc.querySelectorAll<HTMLElement>(ROW_SELECTOR))
    .map(readRow)
    .filter((row) => row.pending && !row.botScheduled);
}

const clean = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();
const LOAD_MORE_RE = /^(carregar|mostrar|ver) mais|^load more/i;

/**
 * Acabaram as linhas da tela: tenta carregar mais (botão "carregar mais" da lista ou rolagem até o fim).
 * Devolve true se apareceram linhas novas.
 */
export async function loadMoreRows(doc: Document = document): Promise<boolean> {
  const rows = doc.querySelectorAll<HTMLElement>(ROW_SELECTOR);
  const last = rows[rows.length - 1];
  if (!last) return false;
  const before = rows.length;
  const more = Array.from(doc.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => !b.matches(ROW_SELECTOR) && !b.closest('aside.m-cliente, .m-ticket') && !b.disabled && LOAD_MORE_RE.test(clean(b.textContent)),
  );
  if (more) more.click();
  else {
    last.scrollIntoView({ block: 'end' });
    let box: HTMLElement | null = last.parentElement;
    while (box && box.scrollHeight <= box.clientHeight) box = box.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }
  for (let i = 0; i < 8; i++) {
    await sleep(250);
    if (doc.querySelectorAll(ROW_SELECTOR).length > before) return true;
  }
  return false;
}

/** O ticket aberto é o desta linha? */
export function ticketMatchesRow(snapshot: ConversationSnapshot | null, row: Pick<RowInfo, 'name' | 'subject'>): boolean {
  if (!snapshot) return false;
  const subject = normalizeText(snapshot.ticket.subject || '(sem assunto)');
  return normalizeText(snapshot.ticket.name) === normalizeText(row.name) && subject === normalizeText(row.subject || '(sem assunto)');
}

/** Conversa e cartão prontos para ler? */
export function isReady(s: ConversationSnapshot | null): boolean {
  return Boolean(
    s && s.messages.length && !s.loading && s.ticket.email && s.panel.state !== 'loading' && s.panel.state !== 'absent' && !s.panel.updating,
  );
}

/**
 * Espera o ticket certo abrir e parar de mudar (conversa, cartão e pagamentos), lendo a cada `pollMs`.
 * Devolve a foto estável ou null no tempo limite — nunca uma leitura pela metade.
 */
export async function waitForTicket(
  row: Pick<RowInfo, 'name' | 'subject'> | null,
  doc: ParentNode = document,
  timeoutMs = 25_000,
  pollMs = 250,
): Promise<ConversationSnapshot | null> {
  const deadline = Date.now() + timeoutMs;
  let last = '';
  let stable = 0;
  while (Date.now() < deadline) {
    const s = readScreen(doc);
    if (s && (!row || ticketMatchesRow(s, row)) && isReady(s)) {
      if (s.panel.hiddenPayments > 0 && expandPayments(doc)) {
        await sleep(pollMs);
        continue;
      }
      const signature = `${identityOf(s)}|${JSON.stringify(s.panel)}`;
      stable = signature === last ? stable + 1 : 0;
      last = signature;
      if (stable >= 2) return s;
    } else {
      stable = 0;
      last = '';
    }
    await sleep(pollMs);
  }
  return null;
}
