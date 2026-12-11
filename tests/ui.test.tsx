import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Options from '../src/options/Options';
import Popup from '../src/popup/Popup';
import { KEYS } from '../src/shared/storage';
import type { Settings } from '../src/shared/types';
import { APP_VERSION } from '../src/shared/version';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const flush = () => new Promise((r) => setTimeout(r, 20));

function setInputValue(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('Popup e Opções', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  let mock: ChromeMockHandle;

  const mount = async (node: React.ReactNode) => {
    root = createRoot(container);
    await act(async () => {
      root!.render(node);
      await flush();
    });
  };
  const button = (text: string) => Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
  const click = async (text: string) => {
    await act(async () => {
      button(text)!.click();
      await flush();
    });
  };
  const input = async (sel: string, value: string) => {
    await act(async () => {
      setInputValue(container.querySelector<HTMLInputElement>(sel)!, value);
      await flush();
    });
  };
  const settings = () => mock.store[KEYS.settings] as Settings;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root!.unmount();
      });
      root = null;
    }
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('Popup: sem chave não ativa; histórico, reavaliar e limpar (com confirmação)', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: {}, mode: 'simulate', status: 'deactivated' },
      [KEYS.activity]: [{ at: 1, client: 'João', subject: 'Dúvida login', action: 'would_send', detail: 'ACCESS', text: '¡Hola!' }],
      [KEYS.leftForHuman]: [{ at: 2, client: 'Maria', subject: 'Pedido de reembolso', action: 'left', detail: 'Dentro dos 14 dias' }],
      [KEYS.processed]: ['sent-key-1'],
      [KEYS.leftMessages]: ['left-key-1'],
      [KEYS.handledRows]: ['row-left-1'],
      [KEYS.stats]: { since: 1, sent: 0, wouldSend: 1, left: 1, errors: 0 },
    });
    await mount(<Popup />);
    expect(container.textContent).toContain(`v${APP_VERSION}`);
    expect(button('Ativar')?.disabled).toBe(true);
    await click('Opções ⚙');
    expect(mock.openOptionsPageMock).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('Dúvida login');
    expect(container.textContent).toContain('Pedido de reembolso');
    expect(container.textContent).toContain('1 responderia');

    await click('Reavaliar as que ficaram');
    expect(mock.store[KEYS.handledRows]).toBeUndefined();
    expect(mock.store[KEYS.leftMessages]).toBeUndefined();
    expect(mock.store[KEYS.processed]).toEqual(['sent-key-1']);

    await click('Limpar histórico');
    expect(mock.store[KEYS.activity]).toBeDefined();
    await click('Confirmar limpeza');
    expect(mock.store[KEYS.activity]).toBeUndefined();
    expect(mock.store[KEYS.leftForHuman]).toBeUndefined();
  });

  it('Popup: trocar de modo PAUSA (ninguém vira automático sem ativar de novo) e limpa o rascunho', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: { openrouter: 'sk-or' }, mode: 'simulate', status: 'activated' },
      [KEYS.draft]: { key: 'k1', conversationId: 'c1', reply: { language: 'es', case_id: 'CPA', source: 'template', summary: '', reason: '', response: 'Oi' }, blocked: false, reasons: [], state: 'pending' },
    });
    await mount(<Popup />);
    await input('#mode', 'auto_queue');
    expect(settings()).toMatchObject({ mode: 'auto_queue', status: 'paused' });
    expect(mock.store[KEYS.draft]).toBeUndefined();
    expect(container.textContent).toContain('Atendimento Oficial: responde sozinho');
  });

  it('Popup: retomar limpa o erro', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'sk-or' }, mode: 'auto_queue', status: 'connection_error' },
      [KEYS.lastError]: 'Erro anterior',
    });
    await mount(<Popup />);
    await click('Retomar');
    expect(settings().status).toBe('activated');
    expect(mock.store[KEYS.lastError]).toBe('');
  });

  it('Opções: salvar não religa um robô pausado nem muda o modo sem querer', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'sk-existing' }, status: 'activated', mode: 'simulate', scanIntervalSec: 45 },
    });
    await mount(<Options />);
    expect(container.textContent).toContain(`v${APP_VERSION}`);
    expect(container.querySelector<HTMLInputElement>('#key')!.value).toBe('sk-existing');
    // o popup pausou e trocou o modo com a página de Opções aberta
    mock.store[KEYS.settings] = { ...settings(), status: 'paused', mode: 'manual_approval' };
    await input('#kb', 'aviso do dia');
    await click('Salvar');
    expect(settings()).toMatchObject({ status: 'paused', mode: 'manual_approval', knowledgeBase: 'aviso do dia', scanIntervalSec: 45 });
  });

  it('Opções: trocar o modo pausa o robô', async () => {
    mock = installChromeMock({ [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'k' }, status: 'activated', mode: 'auto_queue' } });
    await mount(<Options />);
    await input('#mode', 'simulate');
    await click('Salvar');
    expect(settings()).toMatchObject({ status: 'paused', mode: 'simulate' });
  });

  it('Opções: regex inválida trava o Salvar; URL inválida avisa; permissão já dada não pergunta de novo', async () => {
    mock = installChromeMock({ [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'k' } } });
    await mount(<Options />);
    await input('#exclude', '[invalido(');
    expect(button('Salvar')!.disabled).toBe(true);
    expect(container.textContent).toContain('Regex inválida');
    await input('#exclude', 'juridico|procon');
    expect(button('Salvar')!.disabled).toBe(false);

    await input('#provider', 'compatible');
    await input('#base', 'https://[invalido');
    await click('Salvar');
    expect(container.textContent).toMatch(/URL base inválida/i);

    mock.permissionsContainsMock.mockResolvedValueOnce(true);
    await input('#base', 'https://api.deepseek.com/v1');
    await click('Salvar');
    expect(mock.permissionsContainsMock).toHaveBeenCalledWith({ origins: ['https://api.deepseek.com/*'] });
    expect(mock.permissionsRequestMock).not.toHaveBeenCalled();
  });

  it('Opções: com o Jev, a chave da OpenRouter já salva serve para testar', async () => {
    mock = installChromeMock({ [KEYS.settings]: { provider: 'jev', apiKeys: { openrouter: 'sk-or-1' } } });
    await mount(<Options />);
    expect(button('Testar conexão')!.disabled).toBe(false);
    await click('Testar conexão');
    expect(mock.sendMessageMock).toHaveBeenCalledWith(expect.objectContaining({ type: 'TEST_KEY', provider: 'jev', apiKey: 'sk-or-1' }));
  });
});
