import { guessLanguage } from '../shared/policy';
import { fnv1a } from '../shared/security';
import { LANGS } from '../shared/triage';
import type { ConversationSnapshot, TicketInfo } from '../shared/types';
import { CONVERSATION_SELECTOR, extractMessages } from './extractor';
import { readPanel } from './panel';
import { readOtherTickets, readTicket } from './ticket';

const MAX_MESSAGES = 24;
const APPROVED_LANGS: readonly string[] = LANGS;

const NO_TICKET: TicketInfo = {
  email: '',
  name: '',
  subject: '',
  language: '',
  purchaseEmail: '',
  closed: false,
  botScheduled: false,
  specialTags: [],
  canReplyByEmail: false,
  missingAttachments: false,
  rawView: false,
};

/** Fotografa o ticket aberto: cabeçalho, conversa, outros tickets e cartão do cliente. */
export function readScreen(doc: ParentNode = document): ConversationSnapshot | null {
  const root = doc.querySelector(CONVERSATION_SELECTOR);
  if (!root) return null;
  const ticket = readTicket(doc) ?? NO_TICKET;
  const all = extractMessages(root);
  const last = all[all.length - 1] ?? null;

  const pending = [];
  for (let i = all.length - 1; i >= 0 && all[i].sender === 'client'; i--) pending.unshift(all[i]);
  const lastClient = [...all].reverse().find((m) => m.sender === 'client') ?? null;
  const pendingText = pending
    .map((m) => m.text)
    .filter(Boolean)
    .join('\n\n');
  // A resposta sai no idioma em que o cliente escreveu (quando o texto deixa claro); senão, o do ticket.
  // Rótulo sem texto aprovado (ex.: PT num e-mail curto em espanhol): basta uma palavra típica para desempatar.
  const language = guessLanguage(pendingText) ?? (APPROVED_LANGS.includes(ticket.language) ? ticket.language : guessLanguage(pendingText, 1) ?? ticket.language);

  return {
    conversationId: `${ticket.email}|${ticket.subject}`,
    ticket: { ...ticket, language },
    messages: all.slice(-MAX_MESSAGES),
    lastSender: last ? last.sender : null,
    lastClientMessage: lastClient,
    pendingText,
    pendingHasAttachment: pending.some((m) => m.hasAttachment),
    loading: Array.from(root.querySelectorAll('.m-conversa-carregando')).some((p) => !p.closest('.m-historico, .m-envios')),
    otherTickets: readOtherTickets(doc),
    panel: readPanel(doc),
  };
}

/**
 * Identidade da conversa na tela: e-mail do cliente + assunto + id da última mensagem + quantas mensagens há.
 * Se qualquer uma mudar (outro ticket, mensagem nova, colega respondeu), o robô desiste.
 */
export function identityOf(snapshot: ConversationSnapshot | null): string | null {
  if (!snapshot || !snapshot.ticket.email || !snapshot.messages.length) return null;
  const last = snapshot.messages[snapshot.messages.length - 1];
  return fnv1a(`${snapshot.ticket.email}|${snapshot.ticket.subject}|${last.id}|${last.sender}|${snapshot.messages.length}|${snapshot.pendingText}`);
}
