import type { ChatMessage, Sender } from '../shared/types';

/**
 * Leitura da conversa do PVendas (front do support-pulse: ThreadMessage.tsx / EmailDetail.tsx).
 *
 *   <article class="m-msg" data-lado="cliente|nos" data-mensagem-id="…">
 *     .m-msg-topo  → .m-msg-quem (autor) · .so-leitor (cliente|nós) · .m-msg-marca[data-tom] · .m-msg-hora[title]
 *     .m-msg-titulo               → o assunto, quando ele É a mensagem (corpo vazio ou igual)
 *     .m-msg-corpo                → texto do cliente (a citação fica em .m-msg-citacao-corpo)
 *     .m-msg-previa-conteudo      → o NOSSO e-mail (só aqui; não existe .m-msg-corpo nas nossas)
 *     .m-anexo                    → anexos
 */

export const CONVERSATION_SELECTOR = '.m-conversa-dentro';
const MESSAGE_SELECTOR = 'article.m-msg';
/** Trechos que não são mensagens deste ticket (outros tickets, e-mails do app, eventos, cartões). */
const IGNORED_ANCESTORS = '.m-historico, .m-envios, .m-historico-ticket, .au-evento, .m-conversa-barra, .decision-card';

const BLOCK_TAGS = new Set([
  'P', 'DIV', 'LI', 'TR', 'TABLE', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'SECTION', 'ARTICLE', 'HR', 'PRE',
]);

/** Caracteres invisíveis usados em e-mails (largura zero, hífen suave). */
const INVISIBLE_RE = /[​-‍﻿­͏]/g;

/** Texto com quebra de linha onde a tela quebra (senão "Hola" + "Quiero cancelar" viram uma palavra só). */
export function textWithBreaks(node: Node): string {
  let out = '';
  const walk = (n: Node): void => {
    if (n.nodeType === Node.TEXT_NODE) {
      out += n.nodeValue ?? '';
      return;
    }
    if (n.nodeType !== Node.ELEMENT_NODE) return;
    const el = n as Element;
    const tag = el.tagName;
    if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'TITLE' || tag === 'HEAD' || tag === 'TEMPLATE') return;
    if (tag === 'BR') {
      out += '\n';
      return;
    }
    const block = BLOCK_TAGS.has(tag);
    if (block) out += '\n';
    el.childNodes.forEach(walk);
    if (block) out += '\n';
  };
  walk(node);
  return out
    .replace(INVISIBLE_RE, '')
    .replace(/[ \t ]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Quem escreveu. Em dúvida, "agent" (falha fechada: melhor não responder). */
export function detectSender(article: Element): Sender {
  const side = (article.getAttribute('data-lado') ?? '').toLowerCase();
  if (side === 'cliente') return 'client';
  if (side) return 'agent';
  const label = (article.querySelector('.m-msg-topo .so-leitor')?.textContent ?? '').trim().toLowerCase();
  return label === 'cliente' ? 'client' : 'agent';
}

/** Nosso lado: foi pessoa ou automação? Sem certeza, pessoa (falha fechada). */
export function detectAuthorKind(article: Element): 'human' | 'bot' {
  if (article.querySelector('.m-msg-marca[data-tom="bot"], .m-msg-marca[data-tom="antigo"]')) return 'bot';
  const name = (article.querySelector('.m-msg-quem')?.textContent ?? '').trim();
  return /^bot$/i.test(name) ? 'bot' : 'human';
}

/** "23/11/2026, 14:05:33" ou "23/11/26 · 14:05" → ms. */
export function parsePtDateTime(raw: string | null | undefined): number | undefined {
  const m = (raw ?? '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?:(?:,|\s*·)?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return undefined;
  const year = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  const t = new Date(year, Number(m[2]) - 1, Number(m[1]), Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0)).getTime();
  return Number.isNaN(t) ? undefined : t;
}

/** Imagem que conta como anexo (fora pixel de rastreio e emoji). */
function isRealImage(img: Element): boolean {
  if (img.getAttribute('width') === '1' || img.getAttribute('height') === '1') return false;
  if (img.hasAttribute('data-emoji') || /emoji/i.test(`${img.getAttribute('src') ?? ''} ${img.getAttribute('class') ?? ''}`)) return false;
  return true;
}

function detectAttachment(article: Element, sender: Sender): boolean {
  if (article.querySelector('.m-anexo')) return true;
  if (sender === 'agent') return false; // o nosso e-mail tem logo e botões
  return Array.from(article.querySelectorAll('img')).some(
    (img) => !img.closest('.m-msg-citacao') && !img.closest('.m-msg-topo') && isRealImage(img),
  );
}

/** Texto da mensagem, sem citação de e-mails anteriores. */
export function extractText(article: Element): string {
  const body =
    article.querySelector('.m-msg-previa-conteudo') ?? article.querySelector('.m-msg-corpo:not(.m-msg-citacao-corpo)');
  if (!body) return '';
  const clone = body.cloneNode(true) as Element;
  clone.querySelectorAll('.m-msg-citacao, .m-msg-citacao-corpo, .so-leitor').forEach((n) => n.remove());
  return textWithBreaks(clone);
}

export function extractMessages(root: ParentNode): ChatMessage[] {
  const messages: ChatMessage[] = [];
  root.querySelectorAll(MESSAGE_SELECTOR).forEach((article, index) => {
    if (article.closest(IGNORED_ANCESTORS)) return;
    const sender = detectSender(article);
    let text = extractText(article);
    const title = (article.querySelector('.m-msg-titulo')?.textContent ?? '').replace(/\s+/g, ' ').trim();
    let subjectOnly = false;
    if (!text && title) {
      text = title;
      subjectOnly = true;
    }
    const message: ChatMessage = {
      id: article.getAttribute('data-mensagem-id') || article.id || `sem-id-${index}`,
      sender,
      text,
      author: (article.querySelector('.m-msg-quem')?.textContent ?? '').trim(),
      at: parsePtDateTime(article.querySelector('.m-msg-hora')?.getAttribute('title')),
    };
    if (subjectOnly) message.subjectOnly = true;
    if (sender === 'client' && (!text || subjectOnly) && article.querySelector('.m-msg-citacao:not([data-equipe]):not([data-noreply])')) message.quotedOnly = true;
    if (detectAttachment(article, sender)) message.hasAttachment = true;
    if (sender === 'agent') message.by = detectAuthorKind(article);
    messages.push(message);
  });
  return messages;
}
