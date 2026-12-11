import type { OtherSubscription, PanelData, PanelPayment } from '../shared/types';
import { normalizeText as norm, sleep } from '../shared/utils';

/**
 * Leitura do cartão do cliente (aside.m-cliente → CustomerCard.tsx).
 *
 * O cartão é nativo do PVendas (o iframe do n8n saiu em 01/10/2026). Os únicos botões que o robô aperta são
 * "Enviar link de cancelamento" (sendCancelLink) e "Enviar link de acesso" (sendAccessLink): ambos disparam o e-mail
 * oficial do PVendas (e o ticket já recebe a resposta oficial), então o robô nunca escreve nada depois deles.
 * Botões destrutivos (Cancelar agora, Cancelar fim do período, Reembolsar) nunca são tocados.
 */

const clean = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();

const LABELS: Record<string, keyof PanelData> = {
  plano: 'plan',
  valor: 'value',
  'cancelada em': 'cancelledAt',
  'cancelamento pedido': 'cancelRequested',
  'proxima cobranca': 'nextCharge',
  'ultima compra': 'lastPurchase',
  '1a compra': 'firstPurchase',
  '1ª compra': 'firstPurchase',
};

const PAYMENT_DATE_RE = /^(\d{2}\/\d{2}\/\d{4}) · /;
const MONEY_RE = /([\d.,]+)\s*([A-Z]{3})/;

const ownText = (el: Element): string =>
  clean(
    Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.nodeValue ?? '')
      .join(' '),
  );

export function emptyPanel(state: PanelData['state']): PanelData {
  return {
    state,
    found: false,
    payments: [],
    hiddenPayments: 0,
    otherSubscriptions: [],
    chargingCount: 0,
    inheritedEmail: false,
    candidates: false,
    unpaidCheckouts: false,
  };
}

function readPayments(card: Element): PanelPayment[] {
  const out: PanelPayment[] = [];
  card.querySelectorAll<HTMLElement>('div[title]').forEach((dateEl) => {
    const m = clean(dateEl.textContent).match(PAYMENT_DATE_RE);
    if (!m) return;
    const nameEl = dateEl.previousElementSibling;
    const valueEl = dateEl.parentElement?.nextElementSibling;
    const money = clean(valueEl?.textContent).match(MONEY_RE);
    const badge = norm(nameEl?.querySelector('span')?.textContent);
    const payment: PanelPayment = {
      product: nameEl ? ownText(nameEl) || '(sem nome)' : '(sem nome)',
      date: m[1],
      amount: money ? money[1] : '',
      currency: money ? money[2] : '',
    };
    if (badge) {
      payment.refund = /reembolso total/.test(badge) ? 'total' : /reembolso parcial/.test(badge) ? 'partial' : 'dispute';
    }
    out.push(payment);
  });
  return out;
}

function readSubscriptionRows(card: Element, data: PanelData): void {
  card.querySelectorAll<HTMLElement>('section span').forEach((label) => {
    const key = norm(label.textContent);
    const value = label.nextElementSibling;
    if (!value || label.parentElement?.children.length !== 2) return;
    if (key === 'status') {
      const pills = Array.from(value.querySelectorAll('span'));
      data.status = clean(pills[0]?.textContent ?? value.textContent);
      const scheduled = pills.map((p) => clean(p.textContent)).find((t) => /acesso at[eé]/i.test(t));
      if (scheduled) data.scheduledCancelUntil = scheduled.match(/\d{2}\/\d{2}\/\d{4}/)?.[0] ?? scheduled;
      return;
    }
    const field = LABELS[key];
    if (field) (data as unknown as Record<string, unknown>)[field] = clean(value.textContent);
  });
}

function readOthers(card: Element): OtherSubscription[] {
  const section = card.querySelector('section[aria-label="Outras assinaturas"]');
  if (!section) return [];
  return Array.from(section.querySelectorAll('span[data-tom]'))
    .filter((s) => s.previousElementSibling?.hasAttribute('data-tom')) // o 1º é o gateway, o 2º é o status
    .map((s) => {
      const row = clean(s.parentElement?.textContent);
      return {
        status: clean(s.textContent),
        scheduledCancel: /acesso at[eé]/i.test(row),
        charging: /pr[oó]x\. \d{2}\/\d{2}\/\d{4}/i.test(row),
      };
    });
}

export function readPanel(doc: ParentNode = document): PanelData {
  const aside = doc.querySelector('aside.m-cliente');
  if (!aside) return emptyPanel('absent');
  const card = aside.querySelector('.cartao-cliente');
  const text = norm(aside.textContent);

  if (!card) {
    if (/cliente nao encontrado/.test(text)) {
      return {
        ...emptyPanel('not_found'),
        candidates: Boolean(aside.querySelector('[aria-label="Possíveis correspondências"]')),
        unpaidCheckouts: /checkouts? e nao pagou/.test(text),
      };
    }
    if (/nao deu para consultar|sem dados em cache/.test(text)) return emptyPanel('unavailable');
    return emptyPanel('loading'); // "Carregando…" ou ainda vazio
  }

  const data = emptyPanel('loaded');
  data.found = true;
  data.updating = /atualizando…|atualizando\.\.\./.test(text);
  data.accountEmail = clean(card.querySelector('header p[title]')?.getAttribute('title')).toLowerCase();
  readSubscriptionRows(card, data);
  data.payments = readPayments(card);
  const more = Array.from(card.querySelectorAll('button'))
    .map((b) => clean(b.textContent).match(/^ver mais \((\d+)\)/i))
    .find(Boolean);
  data.hiddenPayments = more ? Number(more[1]) : 0;
  data.otherSubscriptions = readOthers(card);
  const charging = text.match(/(\d+) assinaturas cobrando/);
  data.chargingCount = charging ? Number(charging[1]) : 0;
  data.inheritedEmail = /e-mail da compra herdado/.test(text);
  data.cancelLinkSent = /ja enviado/.test(norm(cancelLinkButton(card)?.textContent));
  const accessBtn = accessLinkButton(card);
  data.accessLinkSent = /ja enviado/.test(norm(accessBtn?.textContent));
  data.hasAccessLinkButton = Boolean(
    accessBtn && !accessBtn.disabled && accessBtn.getAttribute('aria-disabled') !== 'true' && !data.accessLinkSent,
  );
  return data;
}

/** Abre "ver mais (N)" dos pagamentos (só mostra linhas; não muda nada no sistema). */
export function expandPayments(doc: ParentNode = document): boolean {
  const button = Array.from(doc.querySelectorAll<HTMLButtonElement>('aside.m-cliente .cartao-cliente button')).find((b) =>
    /^ver mais \(\d+\)/i.test(clean(b.textContent)),
  );
  if (!button) return false;
  button.click();
  return true;
}

/* ---------- "Enviar link de cancelamento" ---------- */

const DIALOG_SEL = '[role="dialog"], [role="alertdialog"], dialog[open], [aria-modal="true"]';
const CONFIRM_RE = /^(enviar|confirmar|sim|ok|continuar|send|confirm|yes)\b/i;
const NOT_CONFIRM_RE = /^(cancelar|voltar|fechar|n[aã]o|cancel|close|back|no)\b/i;

/** "Enviar link de cancelamento" ou "Enviar link de cancelamento (já enviado antes)"; nunca o "copiar". */
function cancelLinkButton(root: ParentNode): HTMLButtonElement | null {
  const scope = root instanceof Element && root.matches('.cartao-cliente') ? root : root.querySelector('aside.m-cliente .cartao-cliente');
  if (!scope) return null;
  return (
    Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      norm(b.querySelector('span')?.textContent).startsWith('enviar link de cancelamento'),
    ) ?? null
  );
}

/** "Enviar link de acesso" ou "Enviar link de acesso (já enviado antes)"; nunca o "copiar" nem botões destrutivos. */
function accessLinkButton(root: ParentNode): HTMLButtonElement | null {
  const scope = root instanceof Element && root.matches('.cartao-cliente') ? root : root.querySelector('aside.m-cliente .cartao-cliente');
  if (!scope) return null;
  return (
    Array.from(scope.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      norm(b.querySelector('span')?.textContent).startsWith('enviar link de acesso'),
    ) ?? null
  );
}

const ticketEmail = (doc: ParentNode): string => clean(doc.querySelector('.m-ticket .m-ticket-email span')?.textContent).toLowerCase();

/** Botão de confirmar de um diálogo aberto pelo clique (o PVendas "pede confirmação antes"). */
function confirmButton(doc: ParentNode, origin: HTMLElement): HTMLButtonElement | null {
  for (const dialog of Array.from(doc.querySelectorAll<HTMLElement>(DIALOG_SEL))) {
    if (dialog.contains(origin)) continue;
    const button = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button')).find((b) => {
      const label = clean(b.textContent);
      return !b.disabled && CONFIRM_RE.test(label) && !NOT_CONFIRM_RE.test(label);
    });
    if (button) return button;
  }
  return null;
}

export interface CancelLinkResult {
  ok: boolean;
  error?: string;
}

/**
 * Aperta "Enviar link de cancelamento". No PVendas o clique já manda o e-mail e a aba passa para o próximo ticket.
 * Conta como enviado quando: a aba saiu deste cliente, o botão passou a dizer "já enviado", ou apareceu uma
 * confirmação (diálogo da página ou confirm() do navegador, aprovado pelo confirm-main.js só neste clique).
 * Nada disso em `timeoutMs` → erro, e nunca clica de novo. Botão já dizendo "já enviado" → não clica.
 */
export async function sendCancelLink(
  opts: { stillSame: () => boolean; email: string; doc?: Document; timeoutMs?: number },
): Promise<CancelLinkResult> {
  const doc = opts.doc ?? document;
  const button = cancelLinkButton(doc);
  if (!button) return { ok: false, error: 'botão "Enviar link de cancelamento" não encontrado no cartão' };
  if (/ja enviado/.test(norm(button.textContent))) return { ok: false, error: 'o botão já diz que o link foi enviado antes' };
  if (button.disabled || button.getAttribute('aria-disabled') === 'true') return { ok: false, error: 'o botão "Enviar link de cancelamento" está desabilitado' };
  if (!opts.stillSame()) return { ok: false, error: 'o ticket mudou antes do clique: nada foi enviado' };
  const email = opts.email.toLowerCase();
  const moved = (): boolean => ticketEmail(doc) !== email || !button.isConnected || /ja enviado/.test(norm(button.textContent));

  const root = doc.documentElement;
  delete root.dataset.educlyConfirmed;
  root.dataset.educlyAutoconfirm = '1';
  try {
    button.click();
    const deadline = Date.now() + (opts.timeoutMs ?? 8000);
    while (Date.now() < deadline) {
      if (root.dataset.educlyConfirmed || moved()) return { ok: true };
      const confirm = confirmButton(doc, button);
      if (confirm) {
        confirm.click();
        return { ok: true };
      }
      await sleep(150);
    }
    return { ok: false, error: 'a aba não passou e o botão não mudou: conferir no ticket se o link saiu' };
  } finally {
    delete root.dataset.educlyAutoconfirm;
  }
}

/* ---------- "Enviar link de acesso" ---------- */

/**
 * Aperta "Enviar link de acesso". No PVendas, o app manda o e-mail de acesso (magic link) ao e-mail da compra e o
 * ticket recebe automaticamente a resposta oficial com as instruções (/LA).
 * Mesmas travas rígidas do link de cancelamento: confere stillSame(), não clica se já foi enviado ou desabilitado,
 * aprova confirm() / diálogo só neste clique e nunca clica duas vezes.
 */
export async function sendAccessLink(
  opts: { stillSame: () => boolean; email: string; doc?: Document; timeoutMs?: number },
): Promise<CancelLinkResult> {
  const doc = opts.doc ?? document;
  const button = accessLinkButton(doc);
  if (!button) return { ok: false, error: 'botão "Enviar link de acesso" não encontrado no cartão' };
  if (/ja enviado/.test(norm(button.textContent))) return { ok: false, error: 'o botão já diz que o link de acesso foi enviado antes' };
  if (button.disabled || button.getAttribute('aria-disabled') === 'true') return { ok: false, error: 'o botão "Enviar link de acesso" está desabilitado' };
  if (!opts.stillSame()) return { ok: false, error: 'o ticket mudou antes do clique: nada foi enviado' };
  const email = opts.email.toLowerCase();
  const beforeMsgs = doc.querySelectorAll('.m-msg').length;
  const succeeded = (): boolean =>
    ticketEmail(doc) !== email ||
    !button.isConnected ||
    /ja enviado|\benviado\b/.test(norm(button.textContent)) ||
    doc.querySelectorAll('.m-msg').length > beforeMsgs;

  const root = doc.documentElement;
  delete root.dataset.educlyConfirmed;
  root.dataset.educlyAutoconfirm = '1';
  try {
    button.click();
    const deadline = Date.now() + (opts.timeoutMs ?? 8000);
    while (Date.now() < deadline) {
      if (root.dataset.educlyConfirmed || succeeded()) return { ok: true };
      const confirm = confirmButton(doc, button);
      if (confirm) {
        confirm.click();
        return { ok: true };
      }
      await sleep(150);
    }
    return { ok: false, error: 'o botão de acesso não confirmou o envio: conferir no ticket se o link saiu' };
  } finally {
    delete root.dataset.educlyAutoconfirm;
  }
}
