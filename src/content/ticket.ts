import { normalizeLang } from '../shared/triage';
import type { OtherTicket, TicketInfo } from '../shared/types';
import { parsePtDateTime } from './extractor';

/** Cabeçalho do ticket aberto e lista de outros tickets do cliente (EmailDetail.tsx / OutrosTicketsDoCliente.tsx). */

const clean = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, ' ').trim();

/** Etiquetas de rotina; qualquer outra pede pessoa. */
const ROUTINE_TAG_RE =
  /^(ticket (aberto|fechado)|(primeiro|segundo|terceiro|quarto|quinto|sexto|s[eé]timo|oitavo|nono|d[eé]cimo|\d+º) ticket|\d+ e-mails? novos?|formul[aá]rio)$/i;

export function readTicket(doc: ParentNode = document): TicketInfo | null {
  const root = doc.querySelector('.m-ticket');
  if (!root) return null;
  const subjectEl = root.querySelector('.m-ticket-assunto');
  const email = clean(root.querySelector('.m-ticket-email span')?.textContent).toLowerCase();
  const purchase = root.querySelector<HTMLInputElement>('aside.m-cliente input[aria-label="E-mail do cliente no Paddle"]');
  const tags = Array.from(root.querySelectorAll('.m-ticket-meta .m-etiqueta'))
    .map((t) => clean(t.textContent))
    .filter(Boolean);
  const warning = Array.from(root.querySelectorAll('.m-conversa-dentro .m-faixa')).some((f) =>
    /anexos? n[aã]o importados?/i.test(f.textContent ?? ''),
  );
  return {
    email,
    name: clean(root.querySelector('.m-ticket-nome')?.textContent),
    subject: clean(subjectEl?.getAttribute('title') || subjectEl?.textContent),
    language: normalizeLang(clean(root.querySelector('.m-idioma-codigo')?.textContent)),
    purchaseEmail: clean(purchase?.value).toLowerCase(),
    closed: Boolean(root.querySelector('.m-encerrado')) || tags.some((t) => /^ticket fechado$/i.test(t)),
    botScheduled: Boolean(root.querySelector('.au-bot-agendado')),
    specialTags: tags.filter((t) => !ROUTINE_TAG_RE.test(t)),
    canReplyByEmail: Boolean(root.querySelector('.m-compor-campo textarea')) && !/@sem-email\.invalid$/.test(email),
    missingAttachments: warning,
    rawView: Boolean(root.querySelector('.m-msg[data-bruto]')),
  };
}

export function readOtherTickets(doc: ParentNode = document): OtherTicket[] {
  return Array.from(doc.querySelectorAll('.m-historico [data-historico-ticket]')).map((li) => {
    const tags = Array.from(li.querySelectorAll('.m-historico-linha .m-etiqueta'));
    return {
      at: parsePtDateTime(li.querySelector('.m-historico-data')?.textContent),
      status: clean(tags[0]?.textContent).toLowerCase(),
      subject: clean(li.querySelector('.m-historico-assunto')?.textContent),
      urgent: tags.length > 1,
    };
  });
}
