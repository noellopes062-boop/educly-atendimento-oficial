import { CLOCK_PORT } from '../content/clock';
import { sanitizeUrl } from '../shared/diagnostics';
import { answer, LlmError, PROVIDER_LABEL, testConnection } from '../shared/llm';
import { KEYS, SETTINGS_VERSION, getSettings, logDiag, migrateToV5, providerConfig } from '../shared/storage';
import type { BackgroundDiagnostics, BackgroundRequest, BotStatus, GenerateResponse, Settings, SimpleResponse } from '../shared/types';
import { getExtensionVersion } from '../shared/version';

const PVENDAS_URL_PATTERN = 'https://*.contraestatisticallc.com/*';
const tabPorts = new Map<number, Set<chrome.runtime.Port>>();
const swStartedAt = Date.now();

const BADGES: Record<BotStatus, { text: string; color: string }> = {
  activated: { text: 'ON', color: '#16a34a' },
  paused: { text: 'II', color: '#ca8a04' },
  deactivated: { text: '', color: '#6b7280' },
  connection_error: { text: 'ERR', color: '#dc2626' },
};

/** Impede que a Economia de Memória do Chrome descarte/congele a aba do PVendas enquanto o robô está ativo. */
async function setTabDiscardProtection(tabId: number, protect: boolean): Promise<void> {
  if (typeof chrome.tabs?.update !== 'function') return;
  try {
    await chrome.tabs.update(tabId, { autoDiscardable: !protect });
  } catch {
    // aba fechada ou ambiente sem suporte
  }
}

async function syncTabsDiscardProtection(status?: BotStatus): Promise<void> {
  if (typeof chrome.tabs?.update !== 'function') return;
  const active = (status ?? (await getSettings()).status) === 'activated';
  const ids = new Set<number>(tabPorts.keys());
  if (typeof chrome.tabs?.query === 'function') {
    try {
      const tabs = await chrome.tabs.query({ url: PVENDAS_URL_PATTERN });
      for (const tab of tabs) {
        if (typeof tab.id === 'number') ids.add(tab.id);
      }
    } catch {
      // sem consulta de abas: usa só as abas conectadas na porta
    }
  }
  await Promise.all(Array.from(ids).map((tabId) => setTabDiscardProtection(tabId, active)));
}

async function updateBadge(status: BotStatus, mode: Settings['mode']): Promise<void> {
  const badge = BADGES[status] ?? BADGES.deactivated;
  await chrome.action.setBadgeText({ text: status === 'activated' && mode === 'simulate' ? 'TEST' : badge.text });
  await chrome.action.setBadgeBackgroundColor({ color: badge.color });
}

async function syncBadge(): Promise<void> {
  try {
    const s = await getSettings();
    await updateBadge(s.status, s.mode);
    await syncTabsDiscardProtection(s.status);
  } catch (error) {
    console.error('[EDUCLY] Falha ao atualizar o badge', error);
  }
}

/** Vindo de uma versão anterior, a v5 começa DESLIGADA e no Atendimento Oficial (as chaves ficam). */
chrome.runtime.onInstalled.addListener(async (details) => {
  const stored = await chrome.storage.local.get([KEYS.settings, KEYS.version]);
  const migrated = stored[KEYS.version] !== SETTINGS_VERSION;
  if (migrated) {
    await chrome.storage.local.set({
      [KEYS.settings]: migrateToV5(stored[KEYS.settings] as Partial<Settings> | undefined),
      [KEYS.version]: SETTINGS_VERSION,
    });
    await chrome.storage.local.remove([KEYS.processed, KEYS.leftMessages, KEYS.handledRows, KEYS.draft, KEYS.stats, KEYS.activity, KEYS.leftForHuman]);
  }
  await syncBadge();
  void logDiag({
    source: 'background',
    step: 'background',
    level: 'info',
    message: `Extensão carregada (${details?.reason ?? 'evento'}) v${getExtensionVersion()}`,
    meta: { migrated },
  });
  // Na primeira instalação (sem chave salva), abre Opções direto para o usuário só colar a chave e salvar.
  if (details?.reason === 'install') {
    const config = providerConfig(await getSettings());
    if (!config.apiKey) {
      try {
        chrome.runtime.openOptionsPage();
      } catch {
        // ambiente sem janela
      }
    }
  }
});

chrome.runtime.onStartup.addListener(() => {
  void syncBadge();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes[KEYS.settings]) return;
  const next = changes[KEYS.settings].newValue as Settings | undefined;
  if (next) {
    void updateBadge(next.status, next.mode);
    void syncTabsDiscardProtection(next.status);
  }
});

async function handleGenerate(request: Extract<BackgroundRequest, { type: 'GENERATE' }>): Promise<GenerateResponse> {
  const settings = await getSettings();
  const config = providerConfig(settings);
  if (!config.apiKey) {
    return { ok: false, error: `Chave da API (${PROVIDER_LABEL[config.provider]}) não configurada. Abra as Opções da extensão.` };
  }
  const { reply, decision } = await answer({
    config,
    reviewModel: settings.reviewModel,
    knowledgeBase: settings.knowledgeBase,
    snapshot: request.snapshot,
    allowAccountReplies: settings.allowAccountReplies,
    customization: settings.customization,
  });
  return { ok: true, reply, decision };
}

async function handleGetDiagnostics(): Promise<BackgroundDiagnostics> {
  let pvendasTabsOpen = 0;
  let pvendasUrls: string[] = [];
  if (typeof chrome.tabs?.query === 'function') {
    try {
      const tabs = await chrome.tabs.query({ url: PVENDAS_URL_PATTERN });
      pvendasTabsOpen = tabs.length;
      pvendasUrls = tabs.map((t) => sanitizeUrl(t.url));
    } catch {
      // ambiente sem tabs.query
    }
  }
  return {
    ok: true,
    swVersion: getExtensionVersion(),
    swStartedAt,
    connectedTabs: tabPorts.size,
    pvendasTabsOpen,
    pvendasUrls,
  };
}

/** Relógio da fila (content/clock.ts): o service worker não é segurado quando a aba do PVendas está escondida. */
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== CLOCK_PORT || port.sender?.id !== chrome.runtime.id) return;
  const tabId = port.sender?.tab?.id;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  if (typeof tabId === 'number') {
    let ports = tabPorts.get(tabId);
    if (!ports) {
      ports = new Set();
      tabPorts.set(tabId, ports);
    }
    ports.add(port);
    void getSettings().then((s) => {
      if (s.status === 'activated') void setTabDiscardProtection(tabId, true);
    });
    void logDiag({
      source: 'background',
      step: 'background',
      level: 'info',
      message: 'Aba do PVendas conectada ao motor',
      meta: { tabId, connectedTabs: tabPorts.size, url: sanitizeUrl(port.sender?.tab?.url) },
    });
  }

  port.onDisconnect.addListener(() => {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    if (typeof tabId === 'number') {
      const ports = tabPorts.get(tabId);
      ports?.delete(port);
      if (ports && ports.size === 0) tabPorts.delete(tabId);
      void logDiag({
        source: 'background',
        step: 'background',
        level: 'warn',
        message: 'Aba do PVendas desconectada do motor',
        meta: { tabId, connectedTabs: tabPorts.size },
      });
    }
  });

  port.onMessage.addListener((message: { id?: unknown; ms?: unknown; ping?: unknown }) => {
    if (message?.ping) {
      try {
        port.postMessage({ pong: true });
      } catch {
        // porta fechada
      }
      return;
    }
    if (typeof message?.id !== 'number') return;
    const ms = Math.max(0, Math.min(Number(message.ms) || 0, 60_000));
    const t = setTimeout(() => {
      timers.delete(t);
      try {
        port.postMessage({ id: message.id });
      } catch {
        // a aba fechou: nada a fazer
      }
    }, ms);
    timers.add(t);
  });
});

chrome.runtime.onMessage.addListener((message: BackgroundRequest, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;

  (async () => {
    try {
      if (message.type === 'GENERATE') {
        sendResponse(await handleGenerate(message));
      } else if (message.type === 'TEST_KEY') {
        await testConnection({ provider: message.provider, apiKey: message.apiKey, model: message.model, baseUrl: message.baseUrl });
        sendResponse({ ok: true } satisfies SimpleResponse);
      } else if (message.type === 'GET_DIAGNOSTICS') {
        sendResponse(await handleGetDiagnostics());
      } else {
        sendResponse({ ok: false, error: 'Mensagem desconhecida.' });
      }
    } catch (error) {
      const text = error instanceof LlmError || error instanceof Error ? error.message : 'Erro desconhecido.';
      const status = error instanceof LlmError ? error.status : undefined;
      void logDiag({
        source: 'background',
        step: 'background',
        level: 'error',
        message: `Erro em ${message.type}: ${text}`,
        meta: { status: status ?? null },
      });
      sendResponse({ ok: false, error: text, ...(status !== undefined ? { status } : {}) });
    }
  })();

  return true; // mantém o canal aberto para a resposta assíncrona
});
