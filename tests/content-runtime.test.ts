import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KEYS } from '../src/shared/storage';
import type { ActivityEntry, GenerateResponse, Settings } from '../src/shared/types';
import { loadScreen } from './helpers';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

/** Content script inteiro sobre a tela real (fixture): fila, trava, pausa e envio. */

const ROW = `<button type="button" class="m-linha"><span class="m-linha-idioma">ES</span><span class="m-linha-nome">Ana Prueba</span><span class="m-linha-assunto-texto">Re: tu pedido sigue trabado</span><span class="m-linha-sinais"><span class="m-etiqueta">Ticket aberto</span></span></button>`;

const OK: GenerateResponse = {
  ok: true,
  reply: { language: 'es', case_id: 'VUL', source: 'template', summary: 'Sem dinheiro', reason: '', response: 'Texto da resposta' },
  decision: { blocked: false, reasons: [] },
};

const settle = async (done: () => boolean, ms = 9000): Promise<void> => {
  const end = Date.now() + ms;
  while (Date.now() < end && !done()) await new Promise((r) => setTimeout(r, 50));
};

describe('content script', () => {
  let mock: ChromeMockHandle;
  let writes = 0;
  let sends = 0;

  const start = async (settings: Partial<Settings>, response: GenerateResponse, screen = 'lead-sem-dinheiro', row = ROW) => {
    vi.resetModules();
    loadScreen(screen);
    document.body.insertAdjacentHTML('afterbegin', `<div>${row}</div>`);
    Element.prototype.scrollIntoView = () => undefined;
    const send = document.querySelector<HTMLButtonElement>('button.m-bt--enviar')!;
    const field = document.querySelector<HTMLTextAreaElement>('.m-compor-campo textarea')!;
    writes = 0;
    sends = 0;
    field.addEventListener('input', () => {
      writes++;
      send.disabled = !field.value.trim();
    });
    send.addEventListener('click', () => {
      sends++;
      field.value = '';
    });
    mock = installChromeMock({ [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'k' }, status: 'activated', scanIntervalSec: 10, ...settings } });
    mock.sendMessageMock.mockImplementation(async () => response as never);
    await import('../src/content/index');
  };
  const activity = () => (mock.store[KEYS.activity] as ActivityEntry[] | undefined) ?? [];
  const status = () => (mock.store[KEYS.settings] as Settings).status;
  const off = () => chrome.storage.local.set({ [KEYS.settings]: { ...(mock.store[KEYS.settings] as Settings), status: 'deactivated' } });

  beforeEach(() => {
    document.body.innerHTML = '';
  });
  afterEach(async () => {
    await off();
    await new Promise((r) => setTimeout(r, 2500)); // deixa o laço da fila perceber e sair
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('Teste: registra o que responderia e não encosta no campo nem no Enviar', async () => {
    await start({ mode: 'simulate' }, OK);
    await settle(() => activity().length > 0);
    expect(activity()[0]).toMatchObject({ action: 'would_send', client: 'Ana Prueba', email: 'ana.prueba@example.org', text: 'Texto da resposta' });
    expect([writes, sends]).toEqual([0, 0]);
    expect(mock.store[KEYS.processed]).toBeUndefined();
  }, 20_000);

  it('página traduzida pelo Chrome: não lê nem envia, e avisa', async () => {
    document.documentElement.className = 'translated-ltr';
    try {
      await start({ mode: 'auto_queue' }, OK);
      await settle(() => String(mock.store[KEYS.lastError] ?? '').includes('tradução'));
      expect(mock.store[KEYS.lastError]).toContain('Mostrar original');
      expect(activity()).toHaveLength(0);
      expect([writes, sends]).toEqual([0, 0]);
    } finally {
      document.documentElement.className = '';
    }
  }, 20_000);

  it('chave inválida (401): pausa na primeira falha, sem escrever nada', async () => {
    await start({ mode: 'auto_queue' }, { ok: false, error: 'o Jev respondeu 401', status: 401 });
    await settle(() => status() === 'connection_error');
    expect(status()).toBe('connection_error');
    expect(mock.store[KEYS.lastError]).toContain('401');
    expect([writes, sends]).toEqual([0, 0]);
  }, 20_000);

  it('Atendimento Oficial: envia uma vez, só no ticket certo, e não repete', async () => {
    await start({ mode: 'auto_queue' }, OK);
    await settle(() => activity().some((a) => a.action === 'sent'), 14_000);
    expect(activity().filter((a) => a.action === 'sent')).toHaveLength(1);
    expect([writes > 0, sends]).toEqual([true, 1]);
    await new Promise((r) => setTimeout(r, 4000));
    expect(sends).toBe(1);
  }, 30_000);

  describe('cliente quer cancelar com a assinatura ATIVA', () => {
    const CANCEL_ROW = ROW.replace('Re: tu pedido sigue trabado', 'Quiero cancelar y mi reembolso');
    let buttonClicks = 0;
    const wireButton = () => {
      buttonClicks = 0;
      const button = Array.from(document.querySelectorAll<HTMLButtonElement>('aside.m-cliente .cartao-cliente button')).find((b) =>
        /^Enviar link de cancelamento/.test(b.textContent ?? ''),
      )!;
      button.addEventListener('click', () => {
        buttonClicks++;
        const dialog = document.createElement('div');
        dialog.setAttribute('role', 'dialog');
        dialog.innerHTML = '<button>Cancelar</button><button>Enviar</button>';
        document.body.append(dialog);
      });
    };

    it('Atendimento Oficial (reembolso de renovação): envia o texto, depois clica uma vez no link e lembra do envio', async () => {
      await start({ mode: 'auto_queue' }, OK, 'pedido-so-no-assunto', CANCEL_ROW);
      wireButton();
      await settle(() => activity().some((a) => a.action === 'sent'), 14_000);
      expect(activity().find((a) => a.action === 'sent')!.detail).toMatch(/link de cancelamento/);
      expect([buttonClicks, sends]).toEqual([1, 1]);
      expect(Object.keys(mock.store[KEYS.cancelLinks] as Record<string, number>)).toHaveLength(1);
      expect(activity().some((a) => a.action === 'left')).toBe(false);
    }, 30_000);

    it('Teste: só registra o texto e que clicaria no link', async () => {
      await start({ mode: 'simulate' }, OK, 'pedido-so-no-assunto', CANCEL_ROW);
      wireButton();
      await settle(() => activity().length > 0);
      expect(activity()[0]).toMatchObject({ action: 'would_send', detail: expect.stringMatching(/link de cancelamento/) });
      expect([buttonClicks, writes, sends]).toEqual([0, 0, 0]);
    }, 20_000);
  });

  it('campo com texto de alguém: não apaga, não envia', async () => {
    await start({ mode: 'auto_queue' }, OK);
    document.querySelector<HTMLTextAreaElement>('.m-compor-campo textarea')!.value = 'rascunho da colega';
    await settle(() => activity().some((a) => a.action === 'error'));
    expect(document.querySelector<HTMLTextAreaElement>('.m-compor-campo textarea')!.value).toBe('rascunho da colega');
    expect(sends).toBe(0);
  }, 20_000);

  it('queda momentânea do Service Worker no meio da IA: tenta de novo sem queimar o ticket nem pausar', async () => {
    await start({ mode: 'auto_queue' }, OK);
    let calls = 0;
    mock.sendMessageMock.mockImplementation(async () => {
      calls++;
      if (calls === 1) throw new Error('The message port closed before a response was received.');
      return OK as never;
    });
    await settle(() => activity().some((a) => a.action === 'sent'), 14_000);
    expect(calls).toBe(2);
    expect(status()).toBe('activated');
    expect(sends).toBe(1);
  }, 25_000);

  it('ativar pelo storage (vindo de outra aba): inicia a fila imediatamente sem esperar debounce', async () => {
    await start({ mode: 'simulate', status: 'deactivated' }, OK);
    const startedAt = Date.now();
    await chrome.storage.local.set({
      [KEYS.settings]: { ...(mock.store[KEYS.settings] as Settings), status: 'activated', mode: 'simulate' },
    });
    await settle(() => activity().length > 0, 8000);
    expect(activity()[0]).toMatchObject({ action: 'would_send', client: 'Ana Prueba' });
    // Se tivesse aguardado debounce longo ou throttling, não teria lido e gravado tão rápido
    expect(Date.now() - startedAt).toBeLessThan(4000);
  }, 20_000);
});
