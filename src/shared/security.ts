/** Números de cartão (13–19 dígitos, com espaços ou hífens). */
const CARD_RE = /\b(?:\d[ -]*?){13,19}\b/g;

const CARD_PLACEHOLDER = '[DADO_CARTAO_OCULTADO]';

export function maskCardNumbers(text: string): string {
  return text.replace(CARD_RE, CARD_PLACEHOLDER);
}

/** FNV-1a de 32 bits, em hexadecimal. */
export function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** Chave de deduplicação: nunca responder duas vezes à mesma mensagem. */
export function buildMessageKey(conversationId: string, messageId: string, text: string): string {
  return fnv1a(`${conversationId}:${messageId}:${text}`);
}
