import type { AccountFacts, PanelData, PanelPayment, PaymentKind, SubscriptionStatus } from './types';
import { DEFAULT_VARS } from './variables';

/** Garantia: 14 dias da 1ª compra. Com 1 dia de folga a favor do cliente (fuso do extrato). */
export const GUARANTEE_DAYS = DEFAULT_VARS.guaranteeDays + 1;
/** Cobranças da assinatura com menos dias que isso entre si não são renovação. */
const MIN_RENEWAL_GAP_DAYS = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_RE = /(\d{1,2})\/(\d{1,2})\/(\d{4})/;

/** "20/11/2026" → Date (meia-noite local). */
export function parseDate(text: string | undefined): Date | null {
  const m = (text ?? '').match(DATE_RE);
  if (!m) return null;
  const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Pacotes avulsos (pagamento único). "Educly3Day.AddOn", "Educly.Combo.AddOn" e downsells também são. */
const ADDON_RE =
  /add-?on|one-?time|downsell|pagamento [uú]nico|pago [uú]nico|single payment|premium|freelanc|ai ?pack|\bpack\b|combo|desaf|challenge|reto\b|3 ?d[ií]as|3 ?day|studio|est[uú]dio|m[aá]quina|\bkit\b|e-?book|token|certificad|ambassador|embaj|embaix/i;
/** Assinatura: só os nomes conhecidos. Nome novo vira "unknown" e o caso fica com a equipe. */
const SUBSCRIPTION_RE =
  /^(educly(\.app)?([ .\-]+(suscripci[oó]n|subscription|assinatura|abonnement( mensuel)?|abo))?|cart recovery \d+h\b.*|intensivo educly\b.*|initial offer\b.*|trial \d+m\b.*)$|\bmensal\b/i;

export function paymentKind(p: Pick<PanelPayment, 'product'>): PaymentKind {
  const name = p.product.trim();
  if (ADDON_RE.test(name)) return 'addon';
  return SUBSCRIPTION_RE.test(name) ? 'subscription' : 'unknown';
}

export function subscriptionStatus(panel: PanelData): SubscriptionStatus {
  const s = (panel.status ?? '').toLowerCase();
  if (/cancel|inactiv|inativ/.test(s)) return 'cancelled';
  if (/past_due|atras|venc|delayed|overdue|unpaid|grace/.test(s)) return 'past_due';
  if (panel.scheduledCancelUntil) return 'scheduled';
  if (/^(active|ativa|trialing|trial)$/.test(s)) return 'active';
  return 'unknown';
}

export function computeFacts(panel: PanelData | undefined, now: Date = new Date(), guaranteeDays: number = DEFAULT_VARS.guaranteeDays): AccountFacts {
  const guaranteeLimit = Math.max(1, guaranteeDays) + 1;
  const facts: AccountFacts = {
    state: panel?.state ?? 'absent',
    status: 'unknown',
    daysSinceFirstPurchase: null,
    withinGuarantee: null,
    subscriptionPayments: [],
    addonPayments: [],
    unknownPayments: [],
    renewals: 0,
    lastChargeIsRenewal: false,
    possibleDuplicate: false,
    multipleSubscriptions: false,
    hasRefund: false,
    hasDispute: false,
  };
  if (!panel || panel.state !== 'loaded') return facts;

  facts.status = subscriptionStatus(panel);
  for (const p of panel.payments) {
    const kind = paymentKind(p);
    (kind === 'subscription' ? facts.subscriptionPayments : kind === 'addon' ? facts.addonPayments : facts.unknownPayments).push(p);
    if (p.refund === 'dispute') facts.hasDispute = true;
    else if (p.refund) facts.hasRefund = true;
  }

  const dates = facts.subscriptionPayments
    .map((p) => parseDate(p.date))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  for (let i = 1; i < dates.length; i++) {
    const gap = (dates[i].getTime() - dates[i - 1].getTime()) / DAY_MS;
    if (gap >= MIN_RENEWAL_GAP_DAYS) facts.renewals++;
    else facts.possibleDuplicate = true;
  }
  if (dates.length >= 2) {
    facts.lastChargeIsRenewal = (dates[dates.length - 1].getTime() - dates[dates.length - 2].getTime()) / DAY_MS >= MIN_RENEWAL_GAP_DAYS;
  }

  const all = panel.payments
    .map((p) => parseDate(p.date))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  const declared = parseDate(panel.firstPurchase);
  // A mais ANTIGA conhecida: se o painel mostra uma cobrança antes da "1ª compra", vale a cobrança.
  const first = declared && all[0] ? (declared < all[0] ? declared : all[0]) : (declared ?? all[0] ?? null);
  if (first) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    facts.daysSinceFirstPurchase = Math.floor((today.getTime() - first.getTime()) / DAY_MS);
    facts.withinGuarantee = facts.daysSinceFirstPurchase <= guaranteeLimit;
  }

  const liveOthers = panel.otherSubscriptions.filter((o) => o.charging || (!/cancel/i.test(o.status) && !o.scheduledCancel));
  facts.multipleSubscriptions = panel.chargingCount > 1 || liveOthers.length > 0;
  return facts;
}

const STATUS_PT: Record<SubscriptionStatus, string> = {
  active: 'ATIVA (vai renovar)',
  scheduled: 'CANCELAMENTO JÁ AGENDADO (não haverá novas cobranças; o acesso segue até o fim do período)',
  cancelled: 'CANCELADA (não haverá novas cobranças)',
  past_due: 'EM ATRASO',
  unknown: 'DESCONHECIDO',
};

/** Resumo da conta para a IA: só o que o painel mostra. */
export function describePanel(panel: PanelData | undefined, now: Date = new Date(), guaranteeDays: number = DEFAULT_VARS.guaranteeDays): string {
  const f = computeFacts(panel, now, guaranteeDays);
  if (!panel || f.state !== 'loaded') {
    return f.state === 'not_found'
      ? `CONTA: nenhuma compra com o e-mail do cliente.${panel?.unpaidCheckouts ? ' Ele abriu um checkout e NÃO pagou.' : ''}`
      : 'CONTA: não foi possível consultar (não afirme nada sobre compras).';
  }
  const kind = (p: PanelPayment) =>
    paymentKind(p) === 'subscription' ? 'assinatura mensal' : paymentKind(p) === 'addon' ? 'pacote avulso, pagamento único' : 'PRODUTO DESCONHECIDO';
  const refund = (p: PanelPayment) =>
    p.refund === 'total' ? ' — JÁ REEMBOLSADO' : p.refund === 'partial' ? ' — REEMBOLSO PARCIAL JÁ FEITO' : p.refund ? ' — EM DISPUTA NO BANCO' : '';
  return [
    'CONTA (lida da tela, fonte oficial):',
    `- Situação da assinatura: ${STATUS_PT[f.status]}`,
    `- Próxima cobrança: ${panel.nextCharge || 'não informada'}`,
    `- 1ª compra: ${panel.firstPurchase || 'não informada'} (há ${f.daysSinceFirstPurchase ?? '?'} dias; garantia de ${guaranteeDays} dias ${
      f.withinGuarantee === null ? 'desconhecida' : f.withinGuarantee ? 'AINDA VALE' : 'já passou'
    })`,
    '- Pagamentos:',
    ...panel.payments.map((p) => `   • ${p.date} — ${p.product} — ${p.amount} ${p.currency} (${kind(p)})${refund(p)}`),
    ...(f.lastChargeIsRenewal ? ['- A última cobrança da assinatura é uma RENOVAÇÃO.'] : []),
    ...(f.multipleSubscriptions ? ['- HÁ MAIS DE UMA ASSINATURA.'] : []),
  ].join('\n');
}
