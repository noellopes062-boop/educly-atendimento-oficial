import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KEYS } from '../src/shared/storage';
import type { BackgroundRequest, GenerateResponse, Settings } from '../src/shared/types';
import { agent, client, snap } from './helpers';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

const ans = (choice: string, p = 0.95) => ({ type: 'choice', choice, probabilities: { [choice]: p } });
const FIRST = { answers: { case: ans('VUL'), person: { type: 'choice', choice: 'no', probabilities: { no: 0.97, yes: 0.03 } }, language: ans('es') } };
const SECOND = { answers: { verdict: ans('ready', 0.9) } };
const lead = snap('No tengo dinero por ahora');

describe('background', () => {
  let mock: ChromeMockHandle;

  beforeEach(async () => {
    vi.resetModules();
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: { openrouter: 'sk-or-test' }, status: 'activated', mode: 'simulate' },
      [KEYS.version]: 4,
    });
    await import('../src/background/index');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function send(msg: BackgroundRequest, senderId = 'ext-test-id'): Promise<unknown> {
    return new Promise((resolve) => {
      const keepOpen = mock.onMessageListeners[0]!(msg, { id: senderId }, (res) => resolve(res));
      if (keepOpen === false) resolve('__REJECTED__');
    });
  }

  it('quem vem de versão anterior começa a v5 desligado, no Atendimento Oficial, com as chaves', async () => {
    delete mock.store[KEYS.version];
    mock.store[KEYS.settings] = { provider: 'gemini', apiKey: 'AIza-v2', mode: 'auto_queue', status: 'activated' };
    mock.store[KEYS.processed] = ['velha'];
    await mock.onInstalledListeners[0]!();
    const migrated = mock.store[KEYS.settings] as Settings;
    expect(migrated).toMatchObject({ provider: 'gemini', mode: 'auto_queue', status: 'deactivated' });
    expect(migrated.apiKeys.gemini).toBe('AIza-v2');
    expect('apiKey' in migrated).toBe(false);
    expect(mock.store[KEYS.processed]).toBeUndefined();

    // atualizar a v5 depois não mexe no que o operador escolheu
    mock.store[KEYS.settings] = { ...migrated, mode: 'manual_approval', status: 'activated' };
    await mock.onInstalledListeners[0]!();
    expect(mock.store[KEYS.settings]).toMatchObject({ mode: 'manual_approval', status: 'activated' });
  });

  it('primeira instalação sem chave abre Opções automaticamente; com chave já salva não abre', async () => {
    delete mock.store[KEYS.settings];
    delete mock.store[KEYS.version];
    await mock.onInstalledListeners[0]!({ reason: 'install' });
    expect(mock.openOptionsPageMock).toHaveBeenCalledTimes(1);

    mock.openOptionsPageMock.mockClear();
    mock.store[KEYS.settings] = { provider: 'jev', apiKeys: { openrouter: 'sk-or-test' } };
    await mock.onInstalledListeners[0]!({ reason: 'install' });
    expect(mock.openOptionsPageMock).not.toHaveBeenCalled();
  });

  it('mostra TEST no Teste e ERR na falha de conexão', async () => {
    await chrome.storage.local.set({ [KEYS.settings]: { status: 'activated', mode: 'simulate' } });
    expect(mock.setBadgeTextMock).toHaveBeenLastCalledWith({ text: 'TEST' });
    await chrome.storage.local.set({ [KEYS.settings]: { status: 'connection_error', mode: 'simulate' } });
    expect(mock.setBadgeTextMock).toHaveBeenLastCalledWith({ text: 'ERR' });
  });

  it('recusa mensagem de outra extensão', async () => {
    expect(await send({ type: 'GENERATE', snapshot: lead }, 'other-ext')).toBe('__REJECTED__');
  });

  it('GENERATE decide com o Jev usando a chave da OpenRouter', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify(FIRST), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(SECOND), { status: 200 }));
    const res = (await send({ type: 'GENERATE', snapshot: lead })) as GenerateResponse;
    expect(res.ok && res.reply.case_id).toBe('VUL');
    expect(res.ok && res.decision.blocked).toBe(false);
    expect((fetchMock.mock.calls[0]![1]!.headers as Record<string, string>).Authorization).toBe('Bearer sk-or-test');
  });

  it('propaga o status HTTP da IA (a fila pausa com 401/402)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"error":{"message":"chave inválida"}}', { status: 401 }));
    const res = (await send({ type: 'GENERATE', snapshot: lead })) as GenerateResponse;
    expect(res).toMatchObject({ ok: false, status: 401 });
  });

  it('sem chave avisa; com a última mensagem nossa não gasta IA', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    const replied = snap([client('hola'), agent('hola')]);
    const r1 = (await send({ type: 'GENERATE', snapshot: replied })) as GenerateResponse;
    expect(r1.ok && r1.decision.blocked).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();

    mock.store[KEYS.settings] = { provider: 'jev', apiKeys: {} };
    const r2 = (await send({ type: 'GENERATE', snapshot: lead })) as GenerateResponse;
    expect(!r2.ok && r2.error).toMatch(/não configurada/i);
  });

  it('TEST_KEY', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({ answers: { q: ans('yes') } }), { status: 200 }));
    expect(await send({ type: 'TEST_KEY', provider: 'jev', apiKey: 'sk-or', model: '', baseUrl: '' })).toEqual({ ok: true });
  });

  it('protege a aba do PVendas contra Economia de Memória enquanto ativo e responde ping/timers no relógio', async () => {
    const messageListeners: Array<(msg: unknown) => void> = [];
    const disconnectListeners: Array<() => void> = [];
    const postMessage = vi.fn();
    const fakePort = {
      name: 'educly-clock',
      sender: { id: 'ext-test-id', tab: { id: 42 } },
      onMessage: { addListener: (fn: (msg: unknown) => void) => messageListeners.push(fn) },
      onDisconnect: { addListener: (fn: () => void) => disconnectListeners.push(fn) },
      postMessage,
    };

    mock.onConnectListeners[0]!(fakePort);
    await new Promise((r) => setTimeout(r, 10));
    expect(mock.tabsUpdateMock).toHaveBeenCalledWith(42, { autoDiscardable: false });

    // Ping de keep-alive responde pong na hora
    messageListeners[0]!({ ping: true });
    expect(postMessage).toHaveBeenCalledWith({ pong: true });

    // Timer do relógio dispara e cancela se desconectar antes
    messageListeners[0]!({ id: 7, ms: 20 });
    await new Promise((r) => setTimeout(r, 40));
    expect(postMessage).toHaveBeenCalledWith({ id: 7 });

    postMessage.mockClear();
    messageListeners[0]!({ id: 8, ms: 50 });
    disconnectListeners[0]!();
    await new Promise((r) => setTimeout(r, 70));
    expect(postMessage).not.toHaveBeenCalledWith({ id: 8 });

    // Ao pausar, devolve autoDiscardable: true para abas do PVendas encontradas
    mock.tabsUpdateMock.mockClear();
    mock.tabsQueryMock.mockResolvedValueOnce([{ id: 42 }]);
    await chrome.storage.local.set({ [KEYS.settings]: { status: 'paused', mode: 'auto_queue' } });
    await new Promise((r) => setTimeout(r, 10));
    expect(mock.tabsUpdateMock).toHaveBeenCalledWith(42, { autoDiscardable: true });
  });
});
