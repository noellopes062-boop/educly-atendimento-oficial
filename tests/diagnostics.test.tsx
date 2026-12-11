import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOCK_PORT } from '../src/content/clock';
import { mountOverlay } from '../src/content/overlay';
import { diagnoseWaitState } from '../src/content/queue';
import Popup from '../src/popup/Popup';
import { formatDiagnosticsText, sanitizeUrl } from '../src/shared/diagnostics';
import { DEFAULT_SETTINGS, KEYS } from '../src/shared/storage';
import type { BackgroundDiagnostics, BotLiveState, DiagnosticEntry } from '../src/shared/types';
import { snap } from './helpers';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const flush = () => new Promise((r) => setTimeout(r, 25));

const SAMPLE_LIVE: BotLiveState = {
  at: Date.UTC(2026, 11, 11, 14, 15, 30),
  tabId: 'tab-abc',
  url: 'https://atendimento.contraestatisticallc.com/fila',
  version: '5.1.2',
  step: 'waiting_scan',
  stepLabel: 'Aguardando próxima varredura',
  detail: 'Nenhuma linha da fila (button.m-linha) encontrada na tela — aguardando 10s',
  level: 'warn',
  dom: {
    rowsTotal: 0,
    rowsPending: 0,
    rowsBot: 0,
    rowsHandled: 0,
    hasConversation: false,
    hasPanel: false,
    panelState: 'absent',
    hasComposer: false,
    translated: false,
  },
};

const SAMPLE_LOGS: DiagnosticEntry[] = [
  {
    at: Date.UTC(2026, 11, 11, 14, 15, 30),
    source: 'content',
    step: 'waiting_scan',
    level: 'warn',
    message: 'Nenhuma linha da fila (button.m-linha) encontrada na tela — aguardando 10s',
    meta: { rowsTotal: 0, rowsPending: 0 },
  },
  {
    at: Date.UTC(2026, 11, 11, 14, 15, 20),
    source: 'content',
    step: 'boot',
    level: 'info',
    message: 'Script iniciado na aba (status=activated, modo=auto_queue, chave=ok, linhas=0)',
  },
];

describe('diagnóstico, logs e feedback visual por etapa', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  let mock: ChromeMockHandle;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.innerHTML = '';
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
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('formatDiagnosticsText inclui etapas, DOM e conexão, e NUNCA vaza chaves de API', () => {
    const secretKey = 'sk-or-v1-SEGREDO-ABSOLUTO-999';
    const text = formatDiagnosticsText({
      settings: { ...DEFAULT_SETTINGS, status: 'activated', apiKeys: { openrouter: secretKey } },
      liveState: SAMPLE_LIVE,
      diagLog: SAMPLE_LOGS,
      bgDiag: {
        ok: true,
        swVersion: '5.1.2',
        swStartedAt: Date.UTC(2026, 11, 11, 14, 10, 0),
        connectedTabs: 1,
        pvendasTabsOpen: 1,
        pvendasUrls: ['https://atendimento.contraestatisticallc.com/fila'],
      },
      queueLock: { id: 'tab-abc', at: Date.UTC(2026, 11, 11, 14, 15, 25) },
      lastError: '',
      now: Date.UTC(2026, 11, 11, 14, 15, 35),
    });

    expect(text).not.toContain(secretKey);
    expect(text).toContain('chave=configurada');
    expect(text).toContain('Abas do PVendas abertas: 1 | conectadas ao motor: 1');
    expect(text).toContain('linhas=0');
    expect(text).toContain('[waiting_scan] Aguardando próxima varredura');
    expect(text).toContain('Nenhuma linha da fila');
    expect(sanitizeUrl('https://app.contraestatisticallc.com/tickets?token=secret#abc')).toBe('https://app.contraestatisticallc.com/tickets');
  });

  it('diagnoseWaitState aponta exatamente o motivo de espera no ticket', () => {
    expect(diagnoseWaitState(null, null)).toMatch(/m-conversa-dentro/);

    const base = snap('Hola');
    expect(diagnoseWaitState(base, { name: 'Outro Nome', subject: 'Outro' })).toMatch(/não bate com a linha/);

    const loading = { ...base, loading: true };
    expect(diagnoseWaitState(loading, null)).toMatch(/carregando/);

    const panelAbsent = { ...base, panel: { ...base.panel, state: 'absent' as const } };
    expect(diagnoseWaitState(panelAbsent, null)).toMatch(/ausente/);

    const panelLoading = { ...base, panel: { ...base.panel, state: 'loading' as const } };
    expect(diagnoseWaitState(panelLoading, null)).toMatch(/cartão do cliente ainda carregando/);

    expect(diagnoseWaitState(base, null)).toBeNull();
  });

  it('background GET_DIAGNOSTICS informa abas abertas vs conectadas sem expor query string', async () => {
    vi.resetModules();
    mock = installChromeMock({ [KEYS.settings]: { status: 'activated', mode: 'auto_queue' }, [KEYS.version]: 5 });
    mock.tabsQueryMock.mockResolvedValue([
      { id: 10, url: 'https://pvendas.contraestatisticallc.com/fila?secret=123' },
      { id: 11, url: 'https://pvendas.contraestatisticallc.com/ticket/99#hash' },
    ]);
    await import('../src/background/index');

    const port = {
      name: CLOCK_PORT,
      sender: { id: 'ext-test-id', tab: { id: 10, url: 'https://pvendas.contraestatisticallc.com/fila?secret=123' } },
      postMessage: vi.fn(),
      onMessage: { addListener: vi.fn() },
      onDisconnect: { addListener: vi.fn() },
    };
    mock.onConnectListeners[0]!(port);

    const res = await new Promise<BackgroundDiagnostics>((resolve) => {
      mock.onMessageListeners[0]!({ type: 'GET_DIAGNOSTICS' }, { id: 'ext-test-id' }, (r) => resolve(r as BackgroundDiagnostics));
    });

    expect(res).toMatchObject({
      ok: true,
      connectedTabs: 1,
      pvendasTabsOpen: 2,
      pvendasUrls: ['https://pvendas.contraestatisticallc.com/fila', 'https://pvendas.contraestatisticallc.com/ticket/99'],
    });
  });

  it('overlay HUD mostra etapa ao vivo, chips de DOM e expande/minimiza logs na tela do PVendas', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { mode: 'auto_queue', status: 'activated' },
      [KEYS.liveState]: SAMPLE_LIVE,
      [KEYS.diagLog]: SAMPLE_LOGS,
    });
    mountOverlay({ onApprove: async () => undefined, onInsert: async () => undefined, onDiscard: async () => undefined });
    await flush();

    const shadow = document.getElementById('educly-bot-overlay')!.shadowRoot!;
    const hud = shadow.querySelector<HTMLElement>('.hud')!;
    expect(hud.textContent).toContain('Aguardando próxima varredura');
    expect(hud.textContent).toContain('Linhas: 0');
    expect(hud.textContent).toContain('Cartão: absent');

    const logBtn = Array.from(hud.querySelectorAll('button')).find((b) => b.textContent?.includes('Logs (2)'))!;
    logBtn.click();
    expect(hud.textContent).toContain('Script iniciado na aba');

    const minBtn = Array.from(hud.querySelectorAll('button')).find((b) => b.textContent === '–')!;
    minBtn.click();
    expect(hud.className).toContain('minimized');
    expect(hud.textContent).not.toContain('Linhas: 0');
  });

  it('Popup alerta quando aba do PVendas está sem script (pedir F5), mostra etapa ao vivo e copia diagnóstico', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: { openrouter: 'sk-or-secret' }, mode: 'auto_queue', status: 'activated' },
      [KEYS.liveState]: SAMPLE_LIVE,
      [KEYS.diagLog]: SAMPLE_LOGS,
    });
    mock.sendMessageMock.mockResolvedValue({
      ok: true,
      swVersion: '5.1.2',
      swStartedAt: Date.now() - 5000,
      connectedTabs: 0,
      pvendasTabsOpen: 1,
      pvendasUrls: ['https://pvendas.contraestatisticallc.com/fila'],
    } satisfies BackgroundDiagnostics);

    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    root = createRoot(container);
    await act(async () => {
      root!.render(<Popup />);
      await flush();
    });

    expect(container.textContent).toContain('Aperte F5 na aba do PVendas');
    expect(container.textContent).toContain('Aguardando próxima varredura');
    expect(container.textContent).toContain('Linhas: 0');
    expect(container.textContent).toContain('Logs de diagnóstico (2)');

    const copyBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Copiar diagnóstico')!;
    await act(async () => {
      copyBtn.click();
      await flush();
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = String((writeText.mock.calls[0] as unknown[])[0]);
    expect(copied).toContain('DIAGNÓSTICO EDUCLY');
    expect(copied).not.toContain('sk-or-secret');
    expect(copied).toContain('Nenhuma linha da fila');

    const clearBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Limpar logs')!;
    await act(async () => {
      clearBtn.click();
      await flush();
    });
    expect(mock.store[KEYS.diagLog]).toBeUndefined();
  });
});
