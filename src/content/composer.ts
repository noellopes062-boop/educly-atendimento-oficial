import { sleep } from '../shared/utils';

const FINISH_RE = /finaliz|encerr|resolv|fechar|conclu|f&e/i;

export function findComposer(doc: ParentNode = document): HTMLTextAreaElement | null {
  return doc.querySelector<HTMLTextAreaElement>('.m-ticket .m-compor-campo textarea') ?? doc.querySelector<HTMLTextAreaElement>('.m-compor-campo textarea');
}

/** Usa o setter nativo para que o React perceba a mudança. */
function setTextareaValue(textarea: HTMLTextAreaElement, text: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
  if (setter) setter.call(textarea, text);
  else textarea.value = text;
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
  textarea.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Botão Enviar do mesmo cartão do campo; nunca Finalizar nem F&E. */
export function findSendButton(textarea: HTMLTextAreaElement): HTMLButtonElement | null {
  const card = textarea.closest('.m-compor') ?? textarea.closest('.m-compor-campo');
  const button = card?.querySelector<HTMLButtonElement>('button.m-bt--enviar') ?? null;
  return button && !FINISH_RE.test(button.textContent ?? '') ? button : null;
}

export function requireEmptyComposer(doc: ParentNode = document): HTMLTextAreaElement {
  const textarea = findComposer(doc);
  if (!textarea) throw new Error('Campo de resposta do PVendas não encontrado.');
  if (textarea.value.trim()) throw new Error('O campo de resposta já tem texto: alguém pode estar respondendo.');
  return textarea;
}

export function insertReply(text: string, doc: ParentNode = document): void {
  setTextareaValue(requireEmptyComposer(doc), text);
}

export interface SafeSendOptions {
  /** Confere, antes de escrever e antes de clicar, que o ticket na tela ainda é o mesmo. */
  stillSame: () => boolean;
  doc?: ParentNode;
  /** Pausa entre escrever e clicar (ms). */
  thinkMs?: number;
  /** Quanto esperar a confirmação do envio (ms). */
  confirmMs?: number;
}

/**
 * Envia com todas as conferências. Erra (exceção) em vez de improvisar:
 *  - ticket mudou → não escreve; mudou depois de escrever → limpa o campo e não clica;
 *  - botão desabilitado → não força (o PVendas desabilita por um motivo);
 *  - depois do clique, confirma que o campo esvaziou ou o ticket saiu.
 */
export async function sendReplySafely(text: string, opts: SafeSendOptions): Promise<void> {
  const doc = opts.doc ?? document;
  if (!text.trim()) throw new Error('Resposta vazia.');
  if (!opts.stillSame()) throw new Error('O ticket na tela mudou antes de escrever.');
  const textarea = requireEmptyComposer(doc);
  setTextareaValue(textarea, text);
  await sleep(opts.thinkMs ?? 2500);

  const undo = (message: string): never => {
    if (textarea.isConnected && textarea.value === text) setTextareaValue(textarea, '');
    throw new Error(message);
  };
  if (!textarea.isConnected || findComposer(doc) !== textarea) throw new Error('O campo de resposta mudou: nada foi enviado.');
  if (textarea.value !== text) undo('O texto no campo não é o que o robô escreveu: nada foi enviado.');
  if (!opts.stillSame()) undo('O ticket mudou antes do envio: nada foi enviado.');
  const button = findSendButton(textarea);
  if (!button) return undo('Botão Enviar não encontrado.');
  if (button.disabled) undo('O botão Enviar está desabilitado: nada foi enviado.');
  button.click();

  const deadline = Date.now() + (opts.confirmMs ?? 12_000);
  while (Date.now() < deadline) {
    await sleep(150);
    if (!textarea.isConnected || !textarea.value.trim() || !opts.stillSame()) return;
  }
  throw new Error('Não deu para confirmar se o e-mail saiu: conferir na tela antes de continuar.');
}
