import type { CancelLinkStep, CaseId } from './cases';
import { computeFacts, parseDate } from './facts';
import {
  agentSaid,
  has,
  hasLongNumber,
  isEmptyText,
  isForwardSubject,
  isGreetingOnly,
  isOwnSubject,
  isThanksOrReaction,
  otherEmails,
  stripBoilerplate,
} from './signals';
import type { ConversationSnapshot, PanelPayment } from './types';
import { DEFAULT_CUSTOMIZATION, type BotCustomization } from './variables';

/**
 * Triagem sem IA. Decide quem cuida do ticket:
 *   skip     → nada a fazer (já respondido, fechado, o Bot vai responder)
 *   ignore   → não responder; sugestão de finalizar (agradecimento, reação, resposta automática...)
 *   operator → equipe, com o motivo e o que fazer
 *   template → texto fixo, sem IA
 *   ai       → a IA classifica entre os casos permitidos para esta conta
 *   cancel_link → mandar o link de cancelamento pelo botão do cartão (se ainda não foi mandado)
 *
 * Regra de ouro: na dúvida, operator.
 */

/** Todos os 11 idiomas oficiais suportados com fluxo completo seguro (incluindo PT). */
export const LANGS = ['es', 'en', 'fr', 'pt', 'hi', 'it', 'ja', 'pl', 'th', 'ko', 'de'] as const;
export type Lang = (typeof LANGS)[number];

/** Idiomas com fluxo completo (na Onda 2, todos os 11 idiomas oficiais). */
export const FULL_LANGS = LANGS;
export type FullLang = Lang;

export const isFullLang = (lang: string): lang is FullLang => (FULL_LANGS as readonly string[]).includes(lang);

/** Casos de perguntas simples e orientações gerais disponíveis em todos os 11 idiomas. */
export const SIMPLE_CASES: readonly CaseId[] = [
  'CPA',
  'ENC',
  'HELP',
  'ABOUT',
  'HOW',
  'APP',
  'DURATION',
  'CERT',
  'LIVE',
  'LANGS',
  'LANG_PLATFORM',
  'PRICE',
  'COUNTRY',
  'METHODS',
  'CONTACT',
  'INVOICE',
  'N10',
  'REM',
  'NOPURCHASE',
  'NO_INTEREST',
  'PAY',
  'VUL',
  'JOB',
  'ACCESS',
];

const LANG_ALIAS: Record<string, string> = {
  esp: 'es',
  spa: 'es',
  spanish: 'es',
  espanol: 'es',
  ing: 'en',
  eng: 'en',
  english: 'en',
  ingles: 'en',
  fra: 'fr',
  fre: 'fr',
  french: 'fr',
  francais: 'fr',
  frances: 'fr',
  hin: 'hi',
  hindi: 'hi',
  ita: 'it',
  italian: 'it',
  italiano: 'it',
  jp: 'ja',
  jap: 'ja',
  jpn: 'ja',
  japanese: 'ja',
  japones: 'ja',
  pol: 'pl',
  polish: 'pl',
  polones: 'pl',
  tha: 'th',
  thai: 'th',
  tailandes: 'th',
  kr: 'ko',
  kor: 'ko',
  korean: 'ko',
  coreano: 'ko',
  ale: 'de',
  ger: 'de',
  deu: 'de',
  german: 'de',
  alemao: 'de',
  deutsch: 'de',
  por: 'pt',
  portuguese: 'pt',
  portugues: 'pt',
};

/** Normaliza códigos de idioma do PVendas ou da IA (ex.: "JP" → "ja", "KR" → "ko", "ALE" → "de", "en-US" → "en"). */
export function normalizeLang(raw: string): string {
  const clean = (raw ?? '').trim().toLowerCase();
  if (!clean) return '';
  const base = clean.split(/[-_]/)[0];
  return LANG_ALIAS[base] ?? base.slice(0, 2);
}
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export interface TriageResult {
  /** cancel_link: clicar em "Enviar link de cancelamento" no cartão (o próprio botão manda o e-mail). */
  outcome: 'skip' | 'ignore' | 'operator' | 'template' | 'ai' | 'cancel_link';
  reason: string;
  /** template: o caso; ai: os casos permitidos. */
  allowed: CaseId[];
  /** Depois de enviar o texto: clicar no link de cancelamento ('send') ou o texto avisa que ele já foi ('sent'). */
  cancelLink?: CancelLinkStep;
  /** Cliente em situação vulnerável: nada de link nem argumento de venda. */
  vulnerable: boolean;
}

const done = (outcome: TriageResult['outcome'], reason: string, allowed: CaseId[] = [], vulnerable = false): TriageResult => ({
  outcome,
  reason,
  allowed,
  vulnerable,
});

/**
 * Classificação fail-closed das etiquetas do cabeçalho (.m-ticket-meta .m-etiqueta):
 * - 'routine': etiquetas operacionais/contadores/status já mostrados no cartão.
 * - 'informative': lista FECHADA de badges puramente informativos de fila/categoria do PVendas (paddle_action = null).
 * - 'risk': qualquer etiqueta de risco/urgência/ação manual OU qualquer etiqueta desconhecida (bloqueia sempre).
 */
export type TicketTagClass = 'routine' | 'informative' | 'risk';

const ROUTINE_TAG_RE =
  /^(ticket (aberto|fechado)|(primeiro|segundo|terceiro|quarto|quinto|sexto|s[eé]timo|oitavo|nono|d[eé]cimo|\d+º) ticket|\d+ e-mails? novos?|formul[aá]rio|\d+\s*(min|m|h|d|dias?)\s*esperando|\d+\s*respostas?(?:\(s\))?\s*nossas?(?:\(s\))?)$/i;

/** Etiquetas que só repetem a situação da conta (o cartão já mostra): não pedem pessoa por si só. */
const STATUS_TAG_RE = /^(cancelamento agendado|assinatura encerrada|aceitou (pausa|novo valor))\b/i;

/** Bloqueio rígido com prioridade absoluta para etiquetas de risco, urgência ou ação manual no gateway. */
const RISK_TAG_RE =
  /(urg[eê]nc|urgente|fraude|vamp|chargeback|disputa|contesta|[oó]rg[aã]o|procon|indecopi|jur[ií]dic|processo|advogad|den[uú]ncia|reclame|pol[ií]cia|chat de acesso|troca de e-?mail|crise|\bvip\b|prioridade|escalad|humano|manual|alterar\s*\$?1|\bcancelar\b|ativar pacote|reemb|\baceitou\b|oferecer\s*60%|^upsell$)/i;

/** Badges de categoria puramente informativos do PVendas (sem ação destrutiva no gateway). */
const INFORMATIVE_TAG_RE =
  /^(funil|auto a1|pitch \$(?:344|381)|fora prazo|explica (produtos|assinatura|upsells)|atualizar pagto|pr[eé]-venda|aula|sem interesse|pediu email correto|dv|d[uú]vidas|out|outros|outros assuntos|enviado)$/i;

export function classifyTicketTag(rawTag: string): TicketTagClass {
  const tag = rawTag.replace(/\s+/g, ' ').trim();
  if (!tag) return 'routine';
  if (ROUTINE_TAG_RE.test(tag) || STATUS_TAG_RE.test(tag)) return 'routine';
  if (RISK_TAG_RE.test(tag)) return 'risk';
  if (INFORMATIVE_TAG_RE.test(tag)) return 'informative';
  return 'risk'; // fail-closed: etiqueta desconhecida pede pessoa
}

export const isNonBlockingTicketTag = (tag: string): boolean => classifyTicketTag(tag) !== 'risk';

const CANCEL_LINK_TTL_MS = 7 * 24 * 3_600_000;

/** "Re: Cancel" também é pedido do cliente: o assunto com palavra de risco conta sempre. */
const RISKY_SUBJECT = ['crisis', 'refund', 'cancel', 'legal', 'fraud', 'dispute', 'charge'] as const;

/** Remetentes automáticos/sistema que nunca devem receber resposta (evita loop de bot). */
const SYSTEM_SENDER_RE = /mailer-daemon|postmaster|no-?reply|noreply|donotreply|do-not-reply|bounce|autoreply|auto-reply|trustpilot/i;

/** Aviso automático neutro (fim de semana/fora de horário ou CPA simples) que não caracteriza atendimento iniciado. */
const isNeutralAuto = (text: string): boolean =>
  agentSaid('weekendOoo', text) ||
  (text.trim().length < 260 &&
    agentSaid('cpaPrompt', text) &&
    !agentSaid('refusal', text) &&
    !agentSaid('freeOffer', text) &&
    !agentSaid('rsOffer', text) &&
    !agentSaid('askedData', text) &&
    !agentSaid('promised', text) &&
    !agentSaid('cancelLink', text) &&
    !agentSaid('doneRefund', text));

/** Texto que falta responder, sem rodapés. */
export const pendingOf = (s: ConversationSnapshot): string => stripBoilerplate(s.pendingText);

/** Tudo que o cliente disse neste ticket (com o assunto, se foi ele que escreveu). */
export function clientTextOf(s: ConversationSnapshot): string {
  return [
    isOwnSubject(s.ticket.subject) || RISKY_SUBJECT.some((k) => has(k, s.ticket.subject)) ? s.ticket.subject : '',
    ...s.messages.filter((m) => m.sender === 'client').map((m) => stripBoilerplate(m.text)),
  ]
    .filter(Boolean)
    .join('\n');
}

export function triage(s: ConversationSnapshot, now: Date = new Date(), customization?: BotCustomization): TriageResult {
  const custom = customization ?? DEFAULT_CUSTOMIZATION;
  const vars = custom.vars;
  const cancelTtlMs = Math.max(1, vars.cancelLinkDays) * DAY;
  const { ticket, panel } = s;
  const op = (reason: string) => done('operator', reason);
  const applyDisabled = (res: TriageResult, activeLang?: Lang): TriageResult => {
    if (res.outcome !== 'ai' && res.outcome !== 'template') return res;
    const hasStartLink = !activeLang || Boolean(vars.startLinks[activeLang]?.trim());
    const allowed = res.allowed.filter((id) => !custom.disabledCases.includes(id) && (id !== 'PAY' || hasStartLink));
    if (allowed.length) return { ...res, allowed };
    return op(`Caso(s) ${res.allowed.join(', ')} desativado(s) nas Opções ou sem link configurado: equipe`);
  };

  /* 1. A tela está pronta e o ticket é para responder? */
  if (!s.messages.length || !s.lastClientMessage) return op('Conversa sem mensagem do cliente na tela');
  if (s.loading) return op('A conversa ainda está carregando');
  if (s.lastSender !== 'client') return done('skip', 'A última mensagem é nossa');
  if (ticket.botScheduled) return done('skip', 'O Bot vai responder este ticket');
  if (ticket.rawView) return op('A conversa está no modo "Bruto"');
  if (!ticket.canReplyByEmail) return op('Não dá para responder por e-mail neste ticket');
  const specialTags = ticket.specialTags.filter((tag) => !isNonBlockingTicketTag(tag));
  if (specialTags.length) return op(`Etiqueta que pede pessoa: ${specialTags.join(', ')}`);
  if (ticket.missingAttachments) return op('Há anexo que não entrou no PVendas (ver no Gmail)');
  if (s.otherTickets.some((t) => t.urgent)) return op('Outro ticket deste cliente tem marca de urgência');

  const pending = pendingOf(s);
  const all = clientTextOf(s);
  const subjectIsOwn = isOwnSubject(ticket.subject);
  const agentMessages = s.messages.filter((m) => m.sender === 'agent');
  const lastAgent = agentMessages[agentMessages.length - 1];
  const substantiveAgent = agentMessages.filter((m) => !isNeutralAuto(m.text));
  const lastSubstantive = substantiveAgent[substantiveAgent.length - 1];
  const replied = substantiveAgent.length > 0;

  const lang = normalizeLang(ticket.language);

  /* 1.5. Crise emocional / risco de autoextermínio: prioridade máxima humana, antes de qualquer macro ou ignore. */
  if (has('crisis', all)) return op('URGENTE — Crise emocional ou risco de autoextermínio: atendimento humano prioritário');

  /* 2. Não é para responder. */
  if (
    SYSTEM_SENDER_RE.test(ticket.email) ||
    has('autoReply', `${ticket.subject}\n${pending}`) ||
    (panel.state !== 'loaded' && has('helpdeskAuto', `${ticket.subject}\n${pending}`))
  ) {
    return done('ignore', 'Resposta automática, helpdesk externo ou erro de entrega: finalizar sem responder');
  }
  if (s.messages.some((m) => m.sender === 'client' && m.quotedOnly)) return op('A mensagem do cliente está só na citação: abrir e ler');
  if (s.pendingHasAttachment) return op('O cliente mandou anexo: precisa de alguém para abrir');
  if (isThanksOrReaction(pending)) {
    // Encerramento (também em ticket finalizado); se o último e-mail nosso já foi o encerramento, não repete.
    if (lastAgent && agentSaid('closing', lastAgent.text)) return done('ignore', 'Agradeceu depois do nosso encerramento: finalizar sem responder');
    if ((LANGS as readonly string[]).includes(lang)) {
      if (custom.disabledLangs.includes(lang as Lang)) return op(`Idioma desativado nas Opções (${lang})`);
      return applyDisabled(done('template', 'Só agradecimento ou reação: encerramento', ['ENC']));
    }
    return done('ignore', 'Só agradecimento ou reação: finalizar sem responder');
  }

  /* 3. Risco: sempre pessoa. */
  if (!(LANGS as readonly string[]).includes(lang)) return op(`Idioma sem texto aprovado (${ticket.language || 'vazio'})`);
  if (custom.disabledLangs.includes(lang as Lang)) return op(`Idioma desativado nas Opções (${lang})`);
  if (isForwardSubject(ticket.subject) || has('forwarded', all)) return op('E-mail encaminhado (banco, Paddle ou recibo): ler o original');
  if (has('legal', all)) return op('Ameaça legal, órgão, polícia, denúncia ou exposição pública');
  if (has('dispute', all)) return op('Banco, contestação ou cobrança não reconhecida');
  if (has('fraud', all)) return op('Acusação de golpe, roubo ou engano');
  if (has('asksHuman', pending)) return op('Pede para falar com uma pessoa');
  if (has('accountAction', pending) || (subjectIsOwn && has('accountAction', ticket.subject))) {
    return op('Pede ação na conta (trocar e-mail, apagar, pausar, fatura...)');
  }
  const emails = otherEmails(all, ticket.email);
  if (emails.length) return op(`O cliente citou outro e-mail (${emails[0]}): consultar a compra por ele`);
  if (hasLongNumber(pending)) return op('O cliente mandou dados ou números: precisa de conferência');

  /* 4. Histórico desta conversa. */
  const refund = has('refund', all);
  const loaded = panel.state === 'loaded';
  const loadedFacts = loaded ? computeFacts(panel, now, vars.guaranteeDays) : null;
  const endedAccount = loadedFacts?.status === 'cancelled' || loadedFacts?.status === 'scheduled';
  // Fluxo de retenção: houve oferta nossa (O1/O2/O3 ou RS) e o pedido é de reembolso com a compra na tela.
  const offerMade = substantiveAgent.some((m) => agentSaid('freeOffer', m.text) || agentSaid('rsOffer', m.text));
  const inRetention = offerMade && refund && loaded;
  if (offerMade && !inRetention) return op('Já houve oferta da equipe/Bot nesta conversa');
  if (substantiveAgent.some((m) => agentSaid('doneRefund', m.text))) return op('Já houve reembolso confirmado nesta conversa');
  if (lastSubstantive && agentSaid('askedData', lastSubstantive.text)) return op('A equipe pediu dados e o cliente respondeu: conferir');
  if (lastSubstantive && agentSaid('promised', lastSubstantive.text)) return op('A equipe prometeu verificar: dar o retorno');
  if (!inRetention && lastSubstantive?.by === 'human' && (!lastSubstantive.at || now.getTime() - lastSubstantive.at < 48 * HOUR)) {
    return op(`Atendente conduzindo o caso (${lastSubstantive.author || 'equipe'}, menos de 48 h)`);
  }
  if (substantiveAgent.length >= 3) return op('Conversa longa (3 ou mais respostas nossas)');

  const cancel = has('cancel', all);
  const charge = has('charge', all);
  const money = refund || cancel || charge;
  const vulnerable = has('vulnerable', all);
  const cancelledBefore = has('cancelledBefore', all);
  const notMe = has('notMe', all);

  if (!inRetention && replied && substantiveAgent.some((m) => agentSaid('refusal', m.text)) && (money || vulnerable)) {
    return op('Já recebeu a recusa/explicação e insiste');
  }
  // Já mandamos o link de cancelamento ou a conta já está cancelada/agendada: permite confirmar (LINK_SENT ou C3).
  const linkInConversation = substantiveAgent.some((m) => agentSaid('cancelLink', m.text));
  if (!inRetention && replied && (refund || cancel) && !(cancel && !refund && (linkInConversation || endedAccount))) {
    return op('Pedido de cancelamento/reembolso com resposta nossa antes: ler o histórico');
  }
  // Com a compra na tela, quem decide é a situação da conta (triageAccount).
  if (!loaded && (refund || cancel || charge) && cancelledBefore) return op('Diz que já tinha cancelado ou que não consegue cancelar');
  // sem data legível conta como recente (falha fechada)
  if (money && s.otherTickets.some((t) => !t.at || now.getTime() - t.at < 60 * DAY)) {
    return op('Cobrança/cancelamento e o cliente tem outro ticket recente: ler os dois');
  }

  /* 5. A conta. */
  if (panel.state === 'loading' || panel.updating) return op('O cartão do cliente ainda está carregando');
  if (panel.state === 'unavailable' || panel.state === 'absent') return op('Não deu para consultar a compra agora');
  if (panel.inheritedEmail) return op('E-mail da compra herdado de outro ticket: conferir antes');
  if (ticket.purchaseEmail && ticket.purchaseEmail !== ticket.email) return op(`A compra está em outro e-mail (${ticket.purchaseEmail})`);

  /* 6. Vazio ou só saudação: pergunta como ajudar. */
  const subjectIsNoise = (!subjectIsOwn && !RISKY_SUBJECT.some((k) => has(k, ticket.subject))) || isEmptyText(ticket.subject) || isGreetingOnly(ticket.subject.replace(/@|\./g, ' ')) || /^\(sem assunto\)$/i.test(ticket.subject);
  if ((isEmptyText(pending) || isGreetingOnly(pending)) && subjectIsNoise) {
    if (agentMessages.length > 0) return op('Mensagem vazia ou só saudação depois de resposta nossa');
    // Conta com problema: nem um "em que podemos ajudar?" sai sozinho (o caso precisa de alguém de qualquer jeito).
    const risk = panel.state === 'loaded' ? accountRisk(s, now, vars.guaranteeDays) : null;
    if (risk) return op(risk);
    return applyDisabled(done('template', 'Mensagem vazia ou só saudação', ['CPA']));
  }

  const activeLang = lang as Lang;
  const full = isFullLang(lang);
  if (!full && (refund || cancel || charge || notMe || cancelledBefore)) {
    return op('Pedido financeiro ou de cancelamento em idioma apenas com perguntas simples: equipe');
  }

  const res =
    panel.state === 'not_found'
      ? triageNotFound(s, { pending, refund, cancel, charge, vulnerable })
      : triageAccount(s, { all, refund, cancel, charge, vulnerable, cancelledBefore, notMe, inRetention, full }, now, vars.guaranteeDays, cancelTtlMs);
  if (full) return applyDisabled(res, activeLang);
  if (res.outcome === 'ai' || res.outcome === 'template') {
    const allowed = res.allowed.filter((id) => SIMPLE_CASES.includes(id) || id === 'INFO');
    return allowed.length ? applyDisabled({ ...res, allowed }, activeLang) : op('Caso sem resposta simples aprovada neste idioma: equipe');
  }
  return res;
}

/** Pedido que se resolve com o link de cancelamento: manda pelo botão, ou avisa que já foi mandado. */
function cancelLink(s: ConversationSnapshot, reason: string, now: Date, cancelTtlMs: number): TriageResult {
  if (linkAlreadySent(s, now, cancelTtlMs)) return done('template', `${reason}: o link de cancelamento já foi enviado`, ['LINK_SENT']);
  return done('cancel_link', reason);
}

/** O link de cancelamento já foi (botão "já enviado antes", registro do robô ou e-mail na conversa dentro da validade). */
function linkAlreadySent(s: ConversationSnapshot, now: Date, cancelTtlMs: number = CANCEL_LINK_TTL_MS): boolean {
  return Boolean(
    s.panel.cancelLinkSent ||
      s.cancelLinkSent ||
      s.messages.some((m) => m.sender === 'agent' && agentSaid('cancelLink', m.text) && (!m.at || now.getTime() - m.at < cancelTtlMs)),
  );
}

/** O link de acesso (/LA) já foi enviado recentemente (botão, registro do robô nas últimas 24h ou conversa). */
function accessLinkAlreadySent(s: ConversationSnapshot, now: Date): boolean {
  return Boolean(
    s.panel.accessLinkSent ||
      s.accessLinkSent ||
      s.messages.some((m) => m.sender === 'agent' && agentSaid('accessLink', m.text) && (!m.at || now.getTime() - m.at < DAY)),
  );
}

/** Texto do caso e, com a assinatura ativa, o link de cancelamento depois dele (ou o aviso de que já foi). */
function withCancelLink(s: ConversationSnapshot, reason: string, caseId: CaseId, wantsLink: boolean, now: Date, cancelTtlMs: number): TriageResult {
  const result = done('template', reason, [caseId]);
  if (wantsLink) result.cancelLink = linkAlreadySent(s, now, cancelTtlMs) ? 'sent' : 'send';
  return result;
}

/** Reembolso dentro dos 14 dias: oferta conforme o que comprou (O1/O2/O3), depois a RS; aceite e resposta à RS = equipe. */
function retention(s: ConversationSnapshot, addons: PanelPayment[], status: ReturnType<typeof computeFacts>['status']): TriageResult {
  const agent = s.messages.filter((m) => m.sender === 'agent');
  if (agent.some((m) => agentSaid('rsOffer', m.text))) return done('operator', 'Respondeu à oferta de 60% (RS): equipe processa ou analisa');
  if (agent.some((m) => agentSaid('freeOffer', m.text))) return done('ai', 'Resposta à oferta grátis: recusou → RS; aceitou ou não ficou claro → equipe', ['RS']);
  // Paddle e FunnelFox não permitem adiar (+3 meses grátis) em assinatura já cancelada ou com cancelamento agendado.
  if (status === 'cancelled' || status === 'scheduled') {
    return done('operator', 'Reembolso dentro do prazo com assinatura já cancelada/agendada: não oferecer +3 meses grátis (equipe)');
  }
  const owns = (re: RegExp) => addons.some((p) => re.test(p.product));
  const id: CaseId = owns(/combo/i) || (owns(/premium|freelanc/i) && owns(/ai ?pack/i)) ? 'O3' : owns(/premium|freelanc/i) ? 'O2' : 'O1';
  return done('template', `Reembolso dentro dos 14 dias: oferta ${id}`, [id]);
}

/** Perguntas frequentes sobre o produto: valem com e sem compra. */
const FAQ: CaseId[] = ['APP', 'DURATION', 'CERT', 'LIVE'];
/** Perguntas puramente informacionais sobre o produto (não dependem de status financeiro da conta). */
const PURE_INFO_CASES: CaseId[] = ['APP', 'DURATION', 'CERT', 'LIVE', 'LANGS', 'LANG_PLATFORM', 'HOW', 'ABOUT', 'CONTACT', 'COUNTRY', 'METHODS'];

/** Sem compra com este e-mail (lead ou compra em outro e-mail). */
function triageNotFound(
  s: ConversationSnapshot,
  f: { pending: string; refund: boolean; cancel: boolean; charge: boolean; vulnerable: boolean },
): TriageResult {
  const claims = f.refund || f.charge;
  const first: CaseId[] = s.messages.some((m) => m.sender === 'agent') ? [] : ['CPA'];
  if (s.panel.candidates && (claims || f.cancel)) return done('operator', 'A compra pode estar em outro e-mail (possíveis correspondências no cartão)');
  if (has('unsubscribe', f.pending) && !claims) return done('ai', '', ['NOPURCHASE', 'REM', 'HELP']);
  if (f.pending.length < 140 && has('notInterested', f.pending) && !claims && !f.cancel) {
    return done('ignore', 'Diz que não tem interesse e não tem compra: finalizar sem responder');
  }
  if (claims && f.vulnerable) return done('operator', 'Cobrança/reembolso com cliente em situação vulnerável');
  if (f.vulnerable) return done('ai', '', ['VUL', 'NO_INTEREST', 'JOB', 'N10', 'HELP'], true);
  if (claims) return done('ai', '', ['PDE', 'PC', 'NOPURCHASE', 'N10', 'PAY', 'INFO', 'REM', 'VUL']);
  if (f.cancel) return done('ai', '', ['PDE', 'NOPURCHASE', 'NO_INTEREST', 'REM', 'VUL', 'HELP']);
  const asksAccess = has('accessIssue', f.pending) || has('techIssue', f.pending);
  if (asksAccess) return done('ai', '', ['PDE', 'NOPURCHASE', 'REM', 'HOW', 'APP', 'PAY', 'HELP']);
  return done('ai', '', [
    ...(first.length ? (['ABOUT'] as CaseId[]) : []),
    ...FAQ,
    'HOW',
    'METHODS',
    'CONTACT',
    'LANGS',
    'PRICE',
    'COUNTRY',
    'INFO',
    'PAY',
    'N10',
    'REM',
    'NOPURCHASE',
    'NO_INTEREST',
    'JOB',
    'VUL',
    'HELP',
    ...first,
  ]);
}

/** Risco estrutural da conta: bloqueia qualquer resposta, seja qual for a mensagem. */
function hardAccountRisk(s: ConversationSnapshot, now: Date, guaranteeDays: number): string | null {
  const { panel, ticket } = s;
  const facts = computeFacts(panel, now, guaranteeDays);
  if (panel.accountEmail && panel.accountEmail !== ticket.email) return `A conta do cartão é de outro e-mail (${panel.accountEmail})`;
  if (panel.hiddenPayments > 0) return 'Há pagamentos escondidos ("ver mais") que não deu para ler';
  if (facts.hasDispute) return 'Cobrança em disputa/chargeback no cartão';
  if (!panel.payments.length) return 'Conta sem pagamentos na tela';
  return null;
}

/** Risco financeiro/cadastral da conta: bloqueia assuntos de cobrança/cancelamento/reembolso, mas não impede FAQs puras. */
function financialAccountRisk(s: ConversationSnapshot, now: Date, guaranteeDays: number): string | null {
  const { panel } = s;
  const facts = computeFacts(panel, now, guaranteeDays);
  if (facts.multipleSubscriptions) return 'Mais de uma assinatura viva: decidir qual';
  if (facts.hasRefund) return 'Já há reembolso nesta conta: conferir antes de responder';
  if (facts.unknownPayments.length) return `Produto desconhecido no cartão: ${facts.unknownPayments[0].product}`;
  if (facts.possibleDuplicate) return 'Duas cobranças da assinatura muito próximas: possível duplicidade';
  if (facts.status === 'unknown') return `Situação da assinatura não reconhecida (${panel.status || 'vazia'})`;
  return null;
}

/** Situação da conta que pede pessoa (estrutural ou financeira). */
function accountRisk(s: ConversationSnapshot, now: Date, guaranteeDays: number): string | null {
  return hardAccountRisk(s, now, guaranteeDays) ?? financialAccountRisk(s, now, guaranteeDays);
}

/** Com compra na tela. */
function triageAccount(
  s: ConversationSnapshot,
  f: { all: string; refund: boolean; cancel: boolean; charge: boolean; vulnerable: boolean; cancelledBefore: boolean; notMe: boolean; inRetention: boolean; full: boolean },
  now: Date,
  guaranteeDays: number,
  cancelTtlMs: number,
): TriageResult {
  const { panel } = s;
  const facts = computeFacts(panel, now, guaranteeDays);
  const op = (reason: string) => done('operator', reason);

  const hardRisk = hardAccountRisk(s, now, guaranteeDays);
  if (hardRisk) return op(hardRisk);

  const finRisk = financialAccountRisk(s, now, guaranteeDays);
  const touchesAccountOrMoney =
    f.refund ||
    f.cancel ||
    f.charge ||
    f.notMe ||
    f.cancelledBefore ||
    f.vulnerable ||
    has('charged', f.all) ||
    has('bonus', f.all) ||
    has('bonus', s.ticket.subject) ||
    has('unsubscribe', f.all) ||
    has('notInterested', f.all);
  if (finRisk) {
    if (touchesAccountOrMoney) return op(finRisk);
    // Conta com alerta financeiro, mas cliente fez pergunta puramente informacional sobre o produto: libera apenas FAQs puras.
    return done('ai', '', PURE_INFO_CASES);
  }

  const ended = facts.status === 'cancelled' || facts.status === 'scheduled';
  const active = facts.status === 'active';
  const pastDue = facts.status === 'past_due';

  if (f.refund) {
    if (f.vulnerable) return op('Reembolso com cliente em situação vulnerável');
    const hasAddons = facts.addonPayments.length > 0 || facts.unknownPayments.length > 0;
    const ownsPremium = facts.addonPayments.some((p) => /premium|freelanc/i.test(p.product));
    const ownsAiPackOrCombo = facts.addonPayments.some((p) => /ai ?pack|combo/i.test(p.product));
    const asksOnlyPremium = /premium/i.test(f.all) && !/ai ?pack|combo|desaf|challenge|reto de|studio|estudio de|certificad/i.test(f.all);
    if (
      asksOnlyPremium &&
      active &&
      facts.withinGuarantee === true &&
      !f.inRetention &&
      ownsPremium &&
      !ownsAiPackOrCombo &&
      !facts.unknownPayments.length
    ) {
      return done('template', 'Reembolso de Premium dentro do prazo: oferta O_PREMIUM (manter Premium + AI Pack)', ['O_PREMIUM']);
    }
    if (has('optionalNamed', f.all) || (hasAddons && has('optional', f.all))) return op('Reembolso de pacote avulso: decisão da equipe');
    if (pastDue) return op('Reembolso com pagamento em atraso: conferir');
    if (facts.withinGuarantee === null) return op('Sem a data da 1ª compra: não dá para saber se está no prazo');
    // 1. Compra inicial dentro dos 14 dias: retenção (O1/O2/O3 → RS → equipe).
    if (facts.withinGuarantee) return retention(s, facts.addonPayments, facts.status);
    if (f.inRetention) return op('Já houve oferta nesta conversa e o prazo passou: equipe decide');
    if (facts.addonPayments.some((p) => recent(p.date, now, guaranteeDays))) return op(`Há pacote avulso comprado há menos de ${guaranteeDays + 1} dias`);
    // 3. Renovação: não reembolsável + link de cancelamento se ainda está ativa.
    if (facts.lastChargeIsRenewal) return withCancelLink(s, 'Reembolso de renovação (RBR)', 'RBR', active, now, cancelTtlMs);
    // 2. Compra inicial fora dos 14 dias: prazo expirou (+ link se também pediu para cancelar).
    return withCancelLink(s, `Reembolso da compra inicial fora dos ${guaranteeDays} dias (RFP)`, 'RFP', active && f.cancel, now, cancelTtlMs);
  }
  if (f.cancel) {
    if (f.cancelledBefore && !ended) return op('Diz que já tinha cancelado e a assinatura segue ATIVA');
    if (!ended) return cancelLink(s, 'Quer cancelar e a assinatura está ATIVA', now, cancelTtlMs);
    return done('ai', '', ['C3']);
  }
  if (!ended && f.cancelledBefore) return op('Diz que já cancelou e a assinatura segue ATIVA');
  // "Não reconheço a compra/cobrança": explicar as transações do cartão (com a UVP).
  if (f.notMe) return done('ai', '', ['EXP']);
  // Situação pessoal: pergunta como podemos ajudar (ou o texto de quem está sem dinheiro).
  if (f.vulnerable) return done('ai', '', ['VUL', 'HELP'], true);
  if (has('unsubscribe', f.all) || has('notInterested', f.all)) return done('template', 'Cliente com compra diz que não quer mais: perguntar como podemos ajudar', ['HELP']);

  if (has('bonus', f.all) || has('bonus', s.ticket.subject)) return op('Fala de bônus ou presente: ver o que foi prometido e ativado');
  if (has('language', f.all)) return done('ai', '', ['LANG_PLATFORM', 'LANGS', 'ACCESS', 'HELP']);
  if (pastDue) return done('ai', '', ['PAST_DUE', 'VUL', 'JOB', 'HELP']);
  // Reclama ou pergunta de cobrança: só explicação da cobrança serve (nunca só o passo a passo de acesso).
  if (has('charged', f.all)) return done('ai', '', ['EXP', 'RENEW']);
  // Cancelada: pode não ter mais acesso; explica conta inativa e não manda para dentro da plataforma.
  if (facts.status === 'cancelled') return done('ai', '', ['INACTIVE_ACCOUNT', 'EXP', 'RENEW', 'JOB', 'CONTACT', 'INVOICE', 'METHODS', 'HELP']);
  const sentResetCache = s.messages.some((m) => m.sender === 'agent' && agentSaid('resetCache', m.text));
  if (has('techIssue', f.all)) {
    return done('ai', '', [...(!sentResetCache ? (['RESET_CACHE'] as CaseId[]) : []), 'SCREENSHOT', 'ACCESS', 'HELP']);
  }
  const canSendAccessLink =
    (active || facts.status === 'scheduled') &&
    Boolean(s.panel.hasAccessLinkButton) &&
    s.panel.accountEmail === s.ticket.email &&
    !accessLinkAlreadySent(s, now);
  return done('ai', '', [
    'EXP',
    'RENEW',
    ...FAQ,
    'HOW',
    'METHODS',
    'CONTACT',
    'INVOICE',
    'INFO',
    'JOB',
    ...(canSendAccessLink ? (['LA'] as CaseId[]) : []),
    'ACCESS',
    ...(!sentResetCache ? (['RESET_CACHE'] as CaseId[]) : []),
    'SCREENSHOT',
    'HELP',
  ]);
}

function recent(date: string, now: Date, guaranteeDays: number): boolean {
  const d = parseDate(date);
  return !d || now.getTime() - d.getTime() < (guaranteeDays + 1) * DAY;
}

/** Linhas da lista que nem vale abrir: só o padrão das Opções (o resto a triagem decide com o ticket aberto). */
export function rowExcluded(subject: string, tags: string, userPattern: string): boolean {
  if (!userPattern.trim()) return false;
  try {
    return new RegExp(userPattern, 'i').test(`${subject} ${tags}`);
  } catch {
    return false; // regex inválida nas Opções: ignora
  }
}
