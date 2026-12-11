import { DEFAULT_MODELS, type ProviderConfig } from './providers';
import type { ActivityEntry, BotLiveState, BotMode, DiagnosticEntry, PendingDraft, QueueLock, QueueStats, Settings } from './types';
import { DEFAULT_CUSTOMIZATION, DEFAULT_VARS, normalizeCustomization } from './variables';

export const KEYS = {
  settings: 'settings',
  /** Mensagens já respondidas (preservadas ao "Reavaliar"). */
  processed: 'processedMessageKeys',
  /** Mensagens deixadas para o operador (limpas ao "Reavaliar"). */
  leftMessages: 'leftMessageKeys',
  handledRows: 'handledRowKeys',
  draft: 'pendingDraft',
  lastError: 'lastError',
  activity: 'activityLog',
  /** Fila dedicada do que ficou para o operador (não é despejada pelo histórico de respostas). */
  leftForHuman: 'leftForHuman',
  queueLock: 'queueLock',
  stats: 'queueStats',
  /** E-mail → quando o robô clicou em "Enviar link de cancelamento". */
  cancelLinks: 'cancelLinksSent',
  /** E-mail → quando o robô clicou em "Enviar link de acesso". */
  accessLinks: 'accessLinksSent',
  /** Etapa atual ao vivo para feedback visual na tela e no Popup. */
  liveState: 'botLiveState',
  /** Trilha detalhada de diagnóstico de cada etapa. */
  diagLog: 'diagnosticLog',
  version: 'settingsVersion',
} as const;

/** Na v5 o padrão é o Atendimento Oficial (envia), começando desligado até o operador ativar. */
export const SETTINGS_VERSION = 5;

export const DEFAULT_SETTINGS: Settings = {
  provider: 'jev',
  apiKeys: {},
  models: {},
  reviewModel: '',
  baseUrl: '',
  mode: 'auto_queue',
  status: 'deactivated',
  knowledgeBase: '',
  allowAccountReplies: true,
  excludeRowPattern: '',
  scanIntervalSec: 10,
  customization: DEFAULT_CUSTOMIZATION,
};

const MAX_PROCESSED = 3000;
const MAX_ACTIVITY = 200;
const MAX_LEFT_FOR_HUMAN = 400;
const MAX_DIAG_LOG = 150;
const MODES: readonly BotMode[] = ['auto_queue', 'manual_approval', 'simulate'];
const DAY_MS = 24 * 3_600_000;
const HOUR_MS = 3_600_000;
/** O link de cancelamento vale 7 dias por padrão: dentro disso, não se manda outro. */
const cancelLinkTtlMs = (days: number = DEFAULT_VARS.cancelLinkDays): number => Math.max(1, days) * DAY_MS;
/** O link de acesso vale 24 horas para evitar reenvio repetido no mesmo dia. */
const accessLinkTtlMs = (hours: number = 24): number => Math.max(1, hours) * HOUR_MS;
/** Campos de versões antigas que não existem mais. */
const LEGACY_FIELDS = ['autoSendUnlocked', 'minSecondsBetweenSends', 'maxSendsPerHour'] as const;

/** Serializa as leituras-seguidas-de-gravação: sem isto, duas chamadas simultâneas perdiam uma gravação. */
let writeQueue: Promise<unknown> = Promise.resolve();

function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

async function read<T>(key: string, fallback: T): Promise<T> {
  const stored = await chrome.storage.local.get(key);
  return (stored[key] as T | undefined) ?? fallback;
}

/** Junta o salvo com os padrões e migra a chave/modelo do Gemini da versão 2. */
export function withDefaults(stored: Partial<Settings> | undefined): Settings {
  const { apiKey: legacyKey, model: legacyModel, ...rest } = stored ?? {};
  const s: Settings = { ...DEFAULT_SETTINGS, ...rest };
  for (const field of LEGACY_FIELDS) delete (s as unknown as Record<string, unknown>)[field];
  s.apiKeys = { ...(stored?.apiKeys ?? {}) };
  s.models = { ...(stored?.models ?? {}) };
  if (!('gemini' in s.apiKeys) && legacyKey) s.apiKeys.gemini = legacyKey;
  if (!('gemini' in s.models) && legacyModel) s.models.gemini = legacyModel;
  if (!MODES.includes(s.mode)) s.mode = 'auto_queue'; // auto_simple / generate_only (v3)
  s.customization = normalizeCustomization(stored?.customization);
  return s;
}

/** Quem vem de versão anterior começa a v5 desligado e no Atendimento Oficial (chaves e provedor ficam). */
export function migrateToV5(stored: Partial<Settings> | undefined): Settings {
  return { ...withDefaults(stored), mode: 'auto_queue', status: 'deactivated' };
}

export function providerConfig(s: Settings): ProviderConfig {
  return {
    provider: s.provider,
    // o Jev roda na OpenRouter: serve a mesma chave
    apiKey: (s.apiKeys[s.provider] || (s.provider === 'jev' ? s.apiKeys.openrouter : '') || '').trim(),
    model: (s.models[s.provider] ?? '').trim() || DEFAULT_MODELS[s.provider],
    baseUrl: s.baseUrl,
  };
}

export async function getSettings(): Promise<Settings> {
  return withDefaults(await read<Partial<Settings> | undefined>(KEYS.settings, undefined));
}

export function patchSettings(patch: Partial<Settings>): Promise<Settings> {
  return serialized(async () => {
    const next = withDefaults({ ...(await getSettings()), ...patch });
    await chrome.storage.local.set({ [KEYS.settings]: next });
    return next;
  });
}

function addToList(key: string, value: string): Promise<void> {
  return serialized(async () => {
    const list = await read<string[]>(key, []);
    if (list.includes(value)) return;
    list.push(value);
    await chrome.storage.local.set({ [key]: list.slice(-MAX_PROCESSED) });
  });
}

/** A mensagem já foi respondida OU deixada para o operador. */
export async function isProcessed(key: string): Promise<boolean> {
  const stored = await chrome.storage.local.get([KEYS.processed, KEYS.leftMessages]);
  const sent = (stored[KEYS.processed] as string[] | undefined) ?? [];
  const left = (stored[KEYS.leftMessages] as string[] | undefined) ?? [];
  return sent.includes(key) || left.includes(key);
}

/** Respondida (nunca é esquecida pelo "Reavaliar"). */
export const markProcessed = (key: string) => addToList(KEYS.processed, key);

/** Deixada para o operador (o "Reavaliar" libera). */
export const markLeft = (key: string) => addToList(KEYS.leftMessages, key);

export function unmarkProcessed(key: string): Promise<void> {
  return serialized(async () => {
    const sent = (await read<string[]>(KEYS.processed, [])).filter((k) => k !== key);
    const left = (await read<string[]>(KEYS.leftMessages, [])).filter((k) => k !== key);
    await chrome.storage.local.set({ [KEYS.processed]: sent, [KEYS.leftMessages]: left });
  });
}

export async function handledRowSet(): Promise<Set<string>> {
  return new Set(await read<string[]>(KEYS.handledRows, []));
}

export const markRowHandled = (key: string) => addToList(KEYS.handledRows, key);

/** Reavaliar: olha de novo o que ficou (e o que foi simulado). O que já foi ENVIADO continua lembrado. */
export function clearHandledRows(): Promise<void> {
  return serialized(() => chrome.storage.local.remove([KEYS.handledRows, KEYS.leftMessages]));
}

export function acquireQueueLock(tabId: string, ttlMs: number): Promise<boolean> {
  return serialized(async () => {
    const lock = await read<QueueLock | undefined>(KEYS.queueLock, undefined);
    if (lock && lock.id !== tabId && Date.now() - lock.at < ttlMs) return false;
    await chrome.storage.local.set({ [KEYS.queueLock]: { id: tabId, at: Date.now() } satisfies QueueLock });
    return true;
  });
}

export function releaseQueueLock(tabId: string): Promise<void> {
  return serialized(async () => {
    const lock = await read<QueueLock | undefined>(KEYS.queueLock, undefined);
    if (lock?.id === tabId) await chrome.storage.local.remove(KEYS.queueLock);
  });
}

/* ---------- link de cancelamento ---------- */

/** O robô já mandou o link de cancelamento a este e-mail dentro da validade configurada (padrão 7 dias). */
export async function cancelLinkSentRecently(email: string, now: number = Date.now(), ttlDays: number = DEFAULT_VARS.cancelLinkDays): Promise<boolean> {
  if (!email) return false;
  const sent = await read<Record<string, number>>(KEYS.cancelLinks, {});
  const at = sent[email.toLowerCase()];
  return typeof at === 'number' && now - at < cancelLinkTtlMs(ttlDays);
}

export function recordCancelLink(email: string, at: number = Date.now(), ttlDays: number = DEFAULT_VARS.cancelLinkDays): Promise<void> {
  return serialized(async () => {
    const ttl = cancelLinkTtlMs(ttlDays);
    const sent = await read<Record<string, number>>(KEYS.cancelLinks, {});
    const fresh = Object.fromEntries(Object.entries(sent).filter(([, t]) => at - t < ttl));
    fresh[email.toLowerCase()] = at;
    await chrome.storage.local.set({ [KEYS.cancelLinks]: fresh });
  });
}

/* ---------- link de acesso ---------- */

/** O robô já mandou o link de acesso a este e-mail dentro da janela (padrão 24h). */
export async function accessLinkSentRecently(email: string, now: number = Date.now(), ttlHours: number = 24): Promise<boolean> {
  if (!email) return false;
  const sent = await read<Record<string, number>>(KEYS.accessLinks, {});
  const at = sent[email.toLowerCase()];
  return typeof at === 'number' && now - at < accessLinkTtlMs(ttlHours);
}

export function recordAccessLink(email: string, at: number = Date.now(), ttlHours: number = 24): Promise<void> {
  return serialized(async () => {
    const ttl = accessLinkTtlMs(ttlHours);
    const sent = await read<Record<string, number>>(KEYS.accessLinks, {});
    const fresh = Object.fromEntries(Object.entries(sent).filter(([, t]) => at - t < ttl));
    fresh[email.toLowerCase()] = at;
    await chrome.storage.local.set({ [KEYS.accessLinks]: fresh });
  });
}

/* ---------- rascunho, histórico e contadores ---------- */

export function setDraft(draft: PendingDraft | null): Promise<void> {
  return serialized(() => (draft ? chrome.storage.local.set({ [KEYS.draft]: draft }) : chrome.storage.local.remove(KEYS.draft)));
}

export async function setLastError(message: string): Promise<void> {
  await chrome.storage.local.set({ [KEYS.lastError]: message });
}

export function logActivity(entry: ActivityEntry): Promise<void> {
  const forHuman = entry.action === 'left' || entry.action === 'ignore';
  const key = forHuman ? KEYS.leftForHuman : KEYS.activity;
  return serialized(async () => {
    const list = await read<ActivityEntry[]>(key, []);
    list.unshift(entry);
    await chrome.storage.local.set({ [key]: list.slice(0, forHuman ? MAX_LEFT_FOR_HUMAN : MAX_ACTIVITY) });
  });
}

export function clearHistory(): Promise<void> {
  return serialized(() => chrome.storage.local.remove([KEYS.activity, KEYS.leftForHuman, KEYS.stats]));
}

export function bumpStats(field: 'sent' | 'wouldSend' | 'left' | 'errors'): Promise<void> {
  return serialized(async () => {
    const stored = await read<Partial<QueueStats>>(KEYS.stats, {});
    const stats: QueueStats = { since: Date.now(), sent: 0, wouldSend: 0, left: 0, errors: 0, ...stored };
    stats[field] += 1;
    await chrome.storage.local.set({ [KEYS.stats]: stats });
  });
}

/* ---------- feedback visual ao vivo e logs de diagnóstico ---------- */

export async function setLiveState(state: BotLiveState): Promise<void> {
  try {
    await chrome.storage.local.set({ [KEYS.liveState]: state });
  } catch {
    // contexto invalidado ou ambiente sem storage: diagnóstico nunca pode derrubar o robô
  }
}

export function logDiag(entry: Omit<DiagnosticEntry, 'at'> & { at?: number }): Promise<void> {
  const full: DiagnosticEntry = { ...entry, at: entry.at ?? Date.now() };
  try {
    const prefix = `[EDUCLY][${full.source}/${full.step}]`;
    if (full.level === 'error') console.error(prefix, full.message, full.meta ?? '');
    else if (full.level === 'warn') console.warn(prefix, full.message, full.meta ?? '');
    else console.debug(prefix, full.message, full.meta ?? '');
  } catch {
    // console indisponível
  }
  return serialized(async () => {
    try {
      const list = await read<DiagnosticEntry[]>(KEYS.diagLog, []);
      list.unshift(full);
      await chrome.storage.local.set({ [KEYS.diagLog]: list.slice(0, MAX_DIAG_LOG) });
    } catch {
      // diagnóstico nunca interrompe o fluxo principal
    }
  });
}

export function clearDiagLog(): Promise<void> {
  return serialized(async () => {
    try {
      await chrome.storage.local.remove(KEYS.diagLog);
    } catch {
      // ignora
    }
  });
}
