import { vi } from 'vitest';
import { APP_VERSION } from '../../src/shared/version';

export type StorageListener = (
  changes: Record<string, chrome.storage.StorageChange>,
  areaName: string,
) => void;

export interface ChromeMockHandle {
  store: Record<string, unknown>;
  storageListeners: StorageListener[];
  onInstalledListeners: Array<(details?: { reason?: string }) => unknown>;
  onStartupListeners: Array<() => unknown>;
  onConnectListeners: Array<(port: unknown) => unknown>;
  onMessageListeners: Array<
    (
      message: unknown,
      sender: { id?: string },
      sendResponse: (response?: unknown) => void,
    ) => unknown
  >;
  sendMessageMock: ReturnType<typeof vi.fn>;
  openOptionsPageMock: ReturnType<typeof vi.fn>;
  setBadgeTextMock: ReturnType<typeof vi.fn>;
  setBadgeBackgroundColorMock: ReturnType<typeof vi.fn>;
  permissionsContainsMock: ReturnType<typeof vi.fn>;
  permissionsRequestMock: ReturnType<typeof vi.fn>;
  tabsUpdateMock: ReturnType<typeof vi.fn>;
  tabsQueryMock: ReturnType<typeof vi.fn>;
  emitStorageChange(changes: Record<string, chrome.storage.StorageChange>): void;
}

/** Instala um mock realista de `chrome.*` em memória, disparando `storage.onChanged` a cada escrita/remoção. */
export function installChromeMock(initial: Record<string, unknown> = {}): ChromeMockHandle {
  const store: Record<string, unknown> = structuredClone(initial);
  const storageListeners: StorageListener[] = [];
  const onInstalledListeners: Array<(details?: { reason?: string }) => unknown> = [];
  const onStartupListeners: Array<() => unknown> = [];
  const onConnectListeners: Array<(port: unknown) => unknown> = [];
  const onMessageListeners: ChromeMockHandle['onMessageListeners'] = [];

  const emitStorageChange = (changes: Record<string, chrome.storage.StorageChange>) => {
    for (const fn of [...storageListeners]) fn(changes, 'local');
  };

  const sendMessageMock = vi.fn(async () => ({ ok: true }));
  const openOptionsPageMock = vi.fn();
  const setBadgeTextMock = vi.fn(async () => undefined);
  const setBadgeBackgroundColorMock = vi.fn(async () => undefined);
  const permissionsContainsMock = vi.fn(async () => false);
  const permissionsRequestMock = vi.fn(async () => true);
  const tabsUpdateMock = vi.fn(async () => ({}));
  const tabsQueryMock = vi.fn(async () => [] as Array<{ id?: number }>);

  const chromeObj = {
    storage: {
      local: {
        get: vi.fn(async (keys?: string | string[] | Record<string, unknown> | null) => {
          if (keys == null) return structuredClone(store);
          if (typeof keys === 'string') {
            return keys in store ? { [keys]: structuredClone(store[keys]) } : {};
          }
          if (Array.isArray(keys)) {
            const out: Record<string, unknown> = {};
            for (const k of keys) if (k in store) out[k] = structuredClone(store[k]);
            return out;
          }
          const out: Record<string, unknown> = {};
          for (const [k, def] of Object.entries(keys)) {
            out[k] = k in store ? structuredClone(store[k]) : def;
          }
          return out;
        }),
        set: vi.fn(async (items: Record<string, unknown>) => {
          const changes: Record<string, chrome.storage.StorageChange> = {};
          for (const [k, v] of Object.entries(items)) {
            const oldValue = k in store ? structuredClone(store[k]) : undefined;
            store[k] = structuredClone(v);
            changes[k] = { oldValue, newValue: structuredClone(v) };
          }
          emitStorageChange(changes);
        }),
        remove: vi.fn(async (keys: string | string[]) => {
          const list = Array.isArray(keys) ? keys : [keys];
          const changes: Record<string, chrome.storage.StorageChange> = {};
          for (const k of list) {
            if (k in store) {
              const oldValue = structuredClone(store[k]);
              delete store[k];
              changes[k] = { oldValue, newValue: undefined };
            }
          }
          if (Object.keys(changes).length > 0) emitStorageChange(changes);
        }),
      },
      onChanged: {
        addListener: vi.fn((fn: StorageListener) => {
          storageListeners.push(fn);
        }),
        removeListener: vi.fn((fn: StorageListener) => {
          const idx = storageListeners.indexOf(fn);
          if (idx >= 0) storageListeners.splice(idx, 1);
        }),
      },
    },
    runtime: {
      id: 'ext-test-id',
      getManifest: vi.fn(() => ({ version: APP_VERSION })),
      sendMessage: sendMessageMock,
      openOptionsPage: openOptionsPageMock,
      onInstalled: {
        addListener: vi.fn((fn: (details?: { reason?: string }) => unknown) => {
          onInstalledListeners.push(fn);
        }),
      },
      onConnect: {
        addListener: vi.fn((fn: (port: unknown) => unknown) => {
          onConnectListeners.push(fn);
        }),
      },
      onStartup: {
        addListener: vi.fn((fn: () => unknown) => {
          onStartupListeners.push(fn);
        }),
      },
      onMessage: {
        addListener: vi.fn((fn: ChromeMockHandle['onMessageListeners'][number]) => {
          onMessageListeners.push(fn);
        }),
      },
    },
    action: {
      setBadgeText: setBadgeTextMock,
      setBadgeBackgroundColor: setBadgeBackgroundColorMock,
    },
    permissions: {
      contains: permissionsContainsMock,
      request: permissionsRequestMock,
    },
    tabs: {
      update: tabsUpdateMock,
      query: tabsQueryMock,
    },
  };

  vi.stubGlobal('chrome', chromeObj);

  return {
    store,
    storageListeners,
    onInstalledListeners,
    onStartupListeners,
    onConnectListeners,
    onMessageListeners,
    sendMessageMock,
    openOptionsPageMock,
    setBadgeTextMock,
    setBadgeBackgroundColorMock,
    permissionsContainsMock,
    permissionsRequestMock,
    tabsUpdateMock,
    tabsQueryMock,
    emitStorageChange,
  };
}
