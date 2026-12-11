import { CLOCK_PORT } from '../content/clock';
import { answer, LlmError, PROVIDER_LABEL, testConnection } from '../shared/llm';
import { KEYS, SETTINGS_VERSION, getSettings, migrateToV5, providerConfig } from '../shared/storage';
import type { BackgroundRequest, BotStatus, GenerateResponse, Settings, SimpleResponse } from '../shared/types';

const BADGES: Record<BotStatus, { text: string; color: string }> = {
  activated: { text: 'ON', color: '#16a34a' },
  paused: { text: 'II', color: '#ca8a04' },
  deactivated: { text: '', color: '#6b7280' },
  connection_error: { text: 'ERR', color: '#dc2626' },
};

async function updateBadge(status: BotStatus, mode: Settings['mode']): Promise<void> {
  const badge = BADGES[status] ?? BADGES.deactivated;
  await chrome.action.setBadgeText({ text: status === 'activated' && mode === 'simulate' ? 'TEST' : badge.text });
  await chrome.action.setBadgeBackgroundColor({ color: badge.color });
}

async function syncBadge(): Promise<void> {
  try {
    const s = await getSettings();
    await updateBadge(s.status, s.mode);
  } catch (error) {
    console.error('[EDUCLY] Falha ao atualizar o badge', error);
  }
}

/** Vindo de uma versão anterior, a v5 começa DESLIGADA e no Atendimento Oficial (as chaves ficam). */
chrome.runtime.onInstalled.addListener(async (details) => {
  const stored = await chrome.storage.local.get([KEYS.settings, KEYS.version]);
  if (stored[KEYS.version] !== SETTINGS_VERSION) {
    await chrome.storage.local.set({
      [KEYS.settings]: migrateToV5(stored[KEYS.settings] as Partial<Settings> | undefined),
      [KEYS.version]: SETTINGS_VERSION,
    });
    await chrome.storage.local.remove([KEYS.processed, KEYS.leftMessages, KEYS.handledRows, KEYS.draft, KEYS.stats, KEYS.activity, KEYS.leftForHuman]);
  }
  await syncBadge();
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
  if (next) void updateBadge(next.status, next.mode);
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

/** Relógio da fila (content/clock.ts): o service worker não é segurado quando a aba do PVendas está escondida. */
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== CLOCK_PORT || port.sender?.id !== chrome.runtime.id) return;
  port.onMessage.addListener((message: { id?: unknown; ms?: unknown }) => {
    if (typeof message?.id !== 'number') return;
    const ms = Math.max(0, Math.min(Number(message.ms) || 0, 60_000));
    setTimeout(() => {
      try {
        port.postMessage({ id: message.id });
      } catch {
        // a aba fechou: nada a fazer
      }
    }, ms);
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
      } else {
        sendResponse({ ok: false, error: 'Mensagem desconhecida.' });
      }
    } catch (error) {
      const text = error instanceof LlmError || error instanceof Error ? error.message : 'Erro desconhecido.';
      const status = error instanceof LlmError ? error.status : undefined;
      sendResponse({ ok: false, error: text, ...(status !== undefined ? { status } : {}) });
    }
  })();

  return true; // mantém o canal aberto para a resposta assíncrona
});
