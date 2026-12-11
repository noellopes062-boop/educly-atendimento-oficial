import type { Decision } from './policy';
import type { BotReply } from './schema';
import type { BotCustomization } from './variables';

export type Sender = 'client' | 'agent';

export interface ChatMessage {
  /** id real da mensagem (data-mensagem-id), usado para saber se a conversa mudou. */
  id: string;
  sender: Sender;
  text: string;
  /** A mensagem tem anexo (imagem, PDF etc.). */
  hasAttachment?: boolean;
  /** Nome de quem escreveu, como aparece na tela. */
  author?: string;
  /** Do nosso lado: pessoa ou automação. */
  by?: 'human' | 'bot';
  /** Quando foi enviada (ms). */
  at?: number;
  /** O corpo veio vazio e o texto é o próprio assunto. */
  subjectOnly?: boolean;
  /** Sem texto novo, só uma citação que não é nossa: o pedido pode estar dentro dela. */
  quotedOnly?: boolean;
}

/** Cabeçalho do ticket aberto. */
export interface TicketInfo {
  email: string;
  name: string;
  subject: string;
  /** "es", "en", "fr"... (idioma da resposta no PVendas). */
  language: string;
  /** E-mail usado na consulta da compra (campo do cartão). */
  purchaseEmail: string;
  closed: boolean;
  /** O Bot do servidor vai responder sozinho. */
  botScheduled: boolean;
  /** Etiquetas que pedem pessoa (urgência, órgão, ofertas do funil...). */
  specialTags: string[];
  canReplyByEmail: boolean;
  /** Anexo que não entrou no PVendas. */
  missingAttachments: boolean;
  /** A conversa está em modo "Bruto". */
  rawView: boolean;
}

/** Outro ticket do mesmo cliente (lista em cima da conversa). */
export interface OtherTicket {
  at?: number;
  status: string;
  subject: string;
  /** Ticket com marca de urgência. */
  urgent: boolean;
}

export type PanelState = 'loaded' | 'not_found' | 'loading' | 'unavailable' | 'absent';

/** Uma linha de "Pagamentos realizados". */
export interface PanelPayment {
  product: string;
  /** DD/MM/AAAA, como aparece no painel. */
  date: string;
  /** Valor como aparece (ex.: "13.90"). */
  amount: string;
  currency: string;
  /** Já devolvido (total/parcial) ou em disputa no banco. */
  refund?: 'total' | 'partial' | 'dispute';
}

export interface OtherSubscription {
  status: string;
  scheduledCancel: boolean;
  charging: boolean;
}

/** Cartão do cliente (aside.m-cliente). */
export interface PanelData {
  state: PanelState;
  found: boolean;
  /** "atualizando…": o dado na tela ainda pode mudar. */
  updating?: boolean;
  /** E-mail da conta mostrada no cartão. */
  accountEmail?: string;
  plan?: string;
  value?: string;
  status?: string;
  /** "cancelada · acesso até DD/MM/AAAA" (cancelamento agendado). */
  scheduledCancelUntil?: string;
  /** "Cancelada em". */
  cancelledAt?: string;
  cancelRequested?: string;
  nextCharge?: string;
  lastPurchase?: string;
  firstPurchase?: string;
  payments: PanelPayment[];
  /** Pagamentos escondidos atrás de "ver mais (N)". */
  hiddenPayments: number;
  otherSubscriptions: OtherSubscription[];
  /** "N assinaturas cobrando". */
  chargingCount: number;
  /** "E-mail da compra herdado do ticket anterior". */
  inheritedEmail: boolean;
  /** "Possíveis correspondências" (a compra pode estar em outro e-mail). */
  candidates: boolean;
  /** Abriu checkout e não pagou. */
  unpaidCheckouts: boolean;
  /** O botão diz "Enviar link de cancelamento (já enviado antes)". */
  cancelLinkSent?: boolean;
  /** O botão diz "Enviar link de acesso (já enviado antes)". */
  accessLinkSent?: boolean;
  /** O botão "Enviar link de acesso" existe no cartão e está habilitado para clique. */
  hasAccessLinkButton?: boolean;
}

export type SubscriptionStatus = 'active' | 'scheduled' | 'cancelled' | 'past_due' | 'unknown';
export type PaymentKind = 'subscription' | 'addon' | 'unknown';

/** Fatos calculados a partir do painel (sem IA). */
export interface AccountFacts {
  state: PanelState;
  status: SubscriptionStatus;
  /** Dias desde a 1ª compra, se a data for conhecida. */
  daysSinceFirstPurchase: number | null;
  /** Dentro da garantia (com 1 dia de folga, a favor do cliente). */
  withinGuarantee: boolean | null;
  subscriptionPayments: PanelPayment[];
  addonPayments: PanelPayment[];
  unknownPayments: PanelPayment[];
  /** Quantas renovações (cobranças da assinatura 20+ dias depois da anterior). */
  renewals: number;
  /** A última cobrança da assinatura é renovação. */
  lastChargeIsRenewal: boolean;
  /** Duas cobranças da assinatura com menos de 20 dias entre elas. */
  possibleDuplicate: boolean;
  /** Mais de uma assinatura viva. */
  multipleSubscriptions: boolean;
  hasRefund: boolean;
  hasDispute: boolean;
}

export interface ConversationSnapshot {
  /** Identidade do ticket: e-mail + assunto. */
  conversationId: string;
  ticket: TicketInfo;
  /** Da mais antiga para a mais recente. */
  messages: ChatMessage[];
  lastSender: Sender | null;
  lastClientMessage: ChatMessage | null;
  /** Tudo que o cliente escreveu depois da nossa última mensagem (o que falta responder). */
  pendingText: string;
  pendingHasAttachment: boolean;
  /** A conversa ainda está carregando. */
  loading: boolean;
  otherTickets: OtherTicket[];
  panel: PanelData;
  /** O robô já mandou o link de cancelamento a este e-mail nos últimos 7 dias (preenchido pela fila). */
  cancelLinkSent?: boolean;
  /** O robô já mandou o link de acesso a este e-mail nas últimas 24h (preenchido pela fila). */
  accessLinkSent?: boolean;
}

/**
 * auto_queue      → Atendimento Oficial: percorre a fila e envia o que passar por todas as travas (padrão)
 * manual_approval → só a conversa aberta, rascunho para aprovar
 * simulate        → Teste: percorre a fila e mostra o que faria, sem enviar nada
 */
export type BotMode = 'simulate' | 'manual_approval' | 'auto_queue';

export type BotStatus = 'activated' | 'paused' | 'deactivated' | 'connection_error';

export type Provider = 'jev' | 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'compatible';

export interface QueueLock {
  id: string;
  at: number;
}

export interface Settings {
  provider: Provider;
  /** Uma chave por provedor; troca de provedor sem perder as outras. */
  apiKeys: Partial<Record<Provider, string>>;
  /** Modelo por provedor. */
  models: Partial<Record<Provider, string>>;
  /** Modelo da revisora (vazio = o mesmo da triagem). */
  reviewModel: string;
  /** URL base para provedores compatíveis com a API da OpenAI (DeepSeek, Groq, etc.). */
  baseUrl: string;
  /** Legado (versão 2): migrado uma única vez para apiKeys.gemini / models.gemini e descartado. */
  apiKey?: string;
  model?: string;
  mode: BotMode;
  status: BotStatus;
  /** Notas extras do operador, somadas aos fatos oficiais. */
  knowledgeBase: string;
  /** Respostas que usam os dados da conta (cobranças, renovação, já cancelada, acesso). */
  allowAccountReplies: boolean;
  /** Regex (sem barras) de assuntos/etiquetas da lista que o robô nem abre. */
  excludeRowPattern: string;
  /** Intervalo entre varreduras da fila quando não há nada novo (segundos). */
  scanIntervalSec: number;
  /** Variáveis globais, respostas personalizadas e casos/idiomas ativos. */
  customization: BotCustomization;
}

export interface PendingDraft {
  key: string;
  conversationId: string;
  reply: BotReply;
  blocked: boolean;
  reasons: string[];
  state: 'pending' | 'sent' | 'discarded';
}

export interface ActivityEntry {
  at: number;
  client: string;
  subject: string;
  action: 'sent' | 'would_send' | 'left' | 'ignore' | 'error';
  detail: string;
  /** A resposta (enviada ou que sairia no Teste). */
  text?: string;
  /** O que o cliente escreveu. */
  clientText?: string;
  email?: string;
}

export interface QueueStats {
  since: number;
  sent: number;
  wouldSend: number;
  left: number;
  errors: number;
}

export type DiagnosticLevel = 'info' | 'warn' | 'error';

export type BotStep =
  | 'boot'
  | 'idle'
  | 'waiting_lock'
  | 'scanning'
  | 'opening_ticket'
  | 'waiting_ticket'
  | 'reading_screen'
  | 'triaging'
  | 'calling_ai'
  | 'sending'
  | 'waiting_scan'
  | 'error';

/** Raio-X rápido dos seletores principais do PVendas na tela atual. */
export interface DomProbe {
  rowsTotal: number;
  rowsPending: number;
  rowsBot: number;
  rowsHandled: number;
  hasConversation: boolean;
  hasPanel: boolean;
  panelState: PanelState;
  hasComposer: boolean;
  translated: boolean;
}

/** Estado da etapa atual do robô, atualizado em tempo real para feedback visual. */
export interface BotLiveState {
  at: number;
  tabId: string;
  url: string;
  version: string;
  step: BotStep;
  stepLabel: string;
  detail: string;
  level: DiagnosticLevel;
  client?: string;
  subject?: string;
  dom?: DomProbe;
}

/** Registro detalhado de cada etapa/evento para diagnóstico. */
export interface DiagnosticEntry {
  at: number;
  source: 'content' | 'background' | 'clock' | 'popup';
  step: BotStep | 'clock' | 'background' | 'settings';
  level: DiagnosticLevel;
  message: string;
  meta?: Record<string, string | number | boolean | null>;
}

export interface BackgroundDiagnostics {
  ok: true;
  swVersion: string;
  swStartedAt: number;
  connectedTabs: number;
  pvendasTabsOpen: number;
  pvendasUrls: string[];
}

export type BackgroundRequest =
  | { type: 'GENERATE'; snapshot: ConversationSnapshot }
  | { type: 'TEST_KEY'; provider: Provider; apiKey: string; model: string; baseUrl: string }
  | { type: 'GET_DIAGNOSTICS' };

export type GenerateResponse =
  | { ok: true; reply: BotReply; decision: Decision }
  | { ok: false; error: string; status?: number };

export type SimpleResponse = { ok: true } | { ok: false; error: string };
