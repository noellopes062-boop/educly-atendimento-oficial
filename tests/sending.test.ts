import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findSendButton, insertReply, sendReplySafely } from '../src/content/composer';
import { isReady, listPendingRows, ticketMatchesRow, waitForTicket } from '../src/content/queue';
import { identityOf, readScreen } from '../src/content/reader';
import { DEFAULT_SETTINGS, migrateToV5, withDefaults } from '../src/shared/storage';
import { loadScreen, snap, ticket } from './helpers';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const fast = { thinkMs: 0, confirmMs: 400 };

describe('envio seguro (compositor real)', () => {
  let same = true;
  beforeEach(() => {
    loadScreen('lead-sem-dinheiro');
    same = true;
    const send = $<HTMLButtonElement>('button.m-bt--enviar');
    const ta = $<HTMLTextAreaElement>('.m-compor-campo textarea');
    // o PVendas habilita o Enviar quando há texto
    ta.addEventListener('input', () => {
      send.disabled = !ta.value.trim();
    });
  });
  const stillSame = () => same;

  it('escreve, clica em Enviar uma vez e confirma', async () => {
    const ta = $<HTMLTextAreaElement>('.m-compor-campo textarea');
    const clicks = vi.fn(() => {
      ta.value = '';
    });
    $('button.m-bt--enviar').addEventListener('click', clicks);
    await sendReplySafely('Resposta', { stillSame, ...fast });
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('ticket mudou antes → não escreve; mudou depois → limpa e não clica', async () => {
    const ta = $<HTMLTextAreaElement>('.m-compor-campo textarea');
    const clicks = vi.fn();
    $('button.m-bt--enviar').addEventListener('click', clicks);
    same = false;
    await expect(sendReplySafely('x', { stillSame, ...fast })).rejects.toThrow(/mudou/);
    expect(ta.value).toBe('');
    same = true;
    let n = 0;
    await expect(sendReplySafely('x', { stillSame: () => n++ === 0, ...fast })).rejects.toThrow(/mudou/);
    expect(ta.value).toBe('');
    expect(clicks).not.toHaveBeenCalled();
  });

  it('nunca força botão desabilitado (a v3 forçava)', async () => {
    const send = $<HTMLButtonElement>('button.m-bt--enviar');
    const clone = send.cloneNode(true) as HTMLButtonElement;
    clone.disabled = true;
    send.replaceWith(clone);
    const clicks = vi.fn();
    clone.addEventListener('click', clicks);
    await expect(sendReplySafely('x', { stillSame, ...fast })).rejects.toThrow(/desabilitado/);
    expect(clone.disabled).toBe(true);
    expect(clicks).not.toHaveBeenCalled();
  });

  it('campo já com texto: alguém está respondendo', async () => {
    $<HTMLTextAreaElement>('.m-compor-campo textarea').value = 'rascunho da colega';
    await expect(sendReplySafely('x', { stillSame, ...fast })).rejects.toThrow(/já tem texto/);
    expect(() => insertReply('x')).toThrow(/já tem texto/);
    expect($<HTMLTextAreaElement>('.m-compor-campo textarea').value).toBe('rascunho da colega');
  });

  it('sem confirmação de envio → erro (não segue para o próximo)', async () => {
    await expect(sendReplySafely('x', { stillSame, ...fast })).rejects.toThrow(/confirmar/);
  });

  it('nunca usa Finalizar nem F&E', () => {
    const ta = $<HTMLTextAreaElement>('.m-compor-campo textarea');
    expect(findSendButton(ta)?.className).toContain('m-bt--enviar');
    findSendButton(ta)!.textContent = 'Finalizar e enviar';
    expect(findSendButton(ta)).toBeNull();
  });
});

describe('fila', () => {
  const row = (name: string, subject: string, attrs = '', sinais = '') =>
    `<button type="button" class="m-linha" ${attrs}><span class="m-linha-idioma">ES</span><span class="m-linha-corpo"><span class="m-linha-topo"><span class="m-linha-nome">${name}</span></span><span class="m-linha-assunto"><span class="m-linha-assunto-texto">${subject}</span></span><span class="m-linha-sinais">${sinais}</span></span></button>`;

  it('pega o PRIMEIRO e-mail também (a v3 só pegava continuações)', () => {
    document.body.innerHTML = [
      row('Nova', 'Hola', '', '<span class="m-etiqueta">Ticket aberto</span>'),
      row('Volta', 'Oi', '', '<span class="m-etiqueta">Ticket aberto</span><span class="m-etiqueta" data-tom="novo">1 e-mail novo</span>'),
      row('Respondida', 'x', 'data-apagada=""', '<span class="m-etiqueta">Ticket aberto</span>'),
      row('Fechada', 'x', '', '<span class="m-etiqueta">Ticket fechado</span>'),
      row('Do Bot', 'x', '', '<span class="m-etiqueta au-etiqueta-bot">Bot às 17:33</span>'),
    ].join('');
    // fechada também: o cliente pode ter escrito depois (encerramento ou pedido novo)
    expect(listPendingRows().map((r) => r.name)).toEqual(['Nova', 'Volta', 'Fechada']);
  });

  it('só lê o ticket certo e inteiro', async () => {
    loadScreen('lead-sem-dinheiro');
    const ok = await waitForTicket({ name: 'Ana Prueba', subject: 'Re: tu pedido sigue trabado' }, document, 2000, 5);
    expect(ok?.ticket.email).toBe('ana.prueba@example.org');
    expect(await waitForTicket({ name: 'Outra Pessoa', subject: 'Hola' }, document, 60, 5)).toBeNull();
    loadScreen('compra-carregando');
    expect(isReady(readScreen(document))).toBe(false);
    expect(await waitForTicket(null, document, 60, 5)).toBeNull();
  });

  it('compara nome e assunto sem depender de acento ou maiúscula', () => {
    const s = snap('x', { t: ticket({ name: 'José  Pérez', subject: '' }) });
    expect(ticketMatchesRow(s, { name: 'jose perez', subject: '(sem assunto)' })).toBe(true);
    expect(ticketMatchesRow(s, { name: 'jose perez', subject: 'Hola' })).toBe(false);
  });

  it('mensagem nova na tela muda a identidade', () => {
    loadScreen('lead-sem-dinheiro');
    const before = identityOf(readScreen(document));
    const msg = $('article.m-msg').cloneNode(true) as HTMLElement;
    msg.setAttribute('data-mensagem-id', 'm2');
    $('article.m-msg').after(msg);
    expect(identityOf(readScreen(document))).not.toBe(before);
  });
});

describe('configuração', () => {
  it('padrão: Atendimento Oficial, começando desligado', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ mode: 'auto_queue', status: 'deactivated' });
  });
  it('quem atualiza começa a v5 desligado, no Atendimento Oficial, sem perder as chaves nem guardar campos velhos', () => {
    const v5 = migrateToV5({ mode: 'simulate', status: 'activated', apiKeys: { anthropic: 'k' }, apiKey: 'antiga', autoSendUnlocked: true } as never);
    expect(v5).toMatchObject({ mode: 'auto_queue', status: 'deactivated' });
    expect(v5.apiKeys).toEqual({ anthropic: 'k', gemini: 'antiga' });
    expect('autoSendUnlocked' in v5).toBe(false);
  });
  it('modos da v3 que não existem mais viram Atendimento Oficial', () => {
    expect(withDefaults({ mode: 'auto_simple' as never }).mode).toBe('auto_queue');
  });
});
