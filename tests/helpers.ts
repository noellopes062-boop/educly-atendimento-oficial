import { emptyPanel } from '../src/content/panel';
import type { ChatMessage, ConversationSnapshot, PanelData, PanelPayment, TicketInfo } from '../src/shared/types';

/** 23/11/2026, 18:00. */
export const NOW = new Date(2026, 10, 23, 18);

/** Carrega uma fixture gerada pela tela REAL do PVendas (dados fictícios). */
const FIXTURES = import.meta.glob('./fixtures/*.html', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export function loadScreen(name: string): void {
  const html = FIXTURES[`./fixtures/${name}.html`];
  if (!html) throw new Error(`fixture ${name} não existe`);
  document.body.innerHTML = html;
}

export const ticket = (over: Partial<TicketInfo> = {}): TicketInfo => ({
  email: 'ana.prueba@example.org',
  name: 'Ana Prueba',
  subject: 'Re: tu pedido sigue trabado',
  language: 'es',
  purchaseEmail: 'ana.prueba@example.org',
  closed: false,
  botScheduled: false,
  specialTags: [],
  canReplyByEmail: true,
  missingAttachments: false,
  rawView: false,
  ...over,
});

export const pay = (date: string, product = 'Educly.app Suscripcion', amount = '29.90', over: Partial<PanelPayment> = {}): PanelPayment => ({
  product,
  date,
  amount,
  currency: 'USD',
  ...over,
});

export const notFound = (over: Partial<PanelData> = {}): PanelData => ({ ...emptyPanel('not_found'), ...over });

export const loaded = (over: Partial<PanelData> = {}): PanelData => ({
  ...emptyPanel('loaded'),
  found: true,
  accountEmail: 'ana.prueba@example.org',
  status: 'active',
  nextCharge: '18/12/2026',
  firstPurchase: '18/10/2026',
  lastPurchase: '18/11/2026',
  payments: [pay('18/11/2026'), pay('18/10/2026', 'Educly.app Suscripcion', '7.90')],
  ...over,
});

export const client = (text: string, over: Partial<ChatMessage> = {}): ChatMessage => ({ id: `c-${text.slice(0, 8)}`, sender: 'client', text, ...over });
export const agent = (text: string, over: Partial<ChatMessage> = {}): ChatMessage => ({
  id: `a-${text.slice(0, 8)}`,
  sender: 'agent',
  by: 'bot',
  author: 'Bot',
  at: NOW.getTime() - 10 * 24 * 3_600_000,
  text,
  ...over,
});

/** Foto do ticket. A última mensagem é do cliente (o que falta responder). */
export function snap(messages: string | ChatMessage[], over: Partial<ConversationSnapshot> & { t?: Partial<TicketInfo> } = {}): ConversationSnapshot {
  const { t, ...rest } = over;
  const list = typeof messages === 'string' ? [client(messages)] : messages;
  const pending: ChatMessage[] = [];
  for (let i = list.length - 1; i >= 0 && list[i].sender === 'client'; i--) pending.unshift(list[i]);
  return {
    conversationId: 'x',
    ticket: ticket(t),
    messages: list,
    lastSender: list.length ? list[list.length - 1].sender : null,
    lastClientMessage: [...list].reverse().find((m) => m.sender === 'client') ?? null,
    pendingText: pending.map((m) => m.text).join('\n\n'),
    pendingHasAttachment: pending.some((m) => m.hasAttachment),
    loading: false,
    otherTickets: [],
    panel: notFound(),
    ...rest,
  };
}
