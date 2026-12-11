import { useEffect, useMemo, useRef, useState } from 'react';
import { KEYS, withDefaults } from '../shared/storage';
import type { Settings } from '../shared/types';

export interface StorageState<T> {
  value: T;
  ready: boolean;
}

export function useStorageState<T>(key: string, fallback: T): StorageState<T> {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  useEffect(() => {
    let alive = true;
    setReady(false);
    void (async () => {
      try {
        const stored = await chrome.storage.local.get(key);
        if (!alive) return;
        setValue(stored[key] !== undefined ? (stored[key] as T) : fallbackRef.current);
      } finally {
        if (alive) setReady(true);
      }
    })();

    const listener = (changes: { [k: string]: chrome.storage.StorageChange }, area: string) => {
      if (area === 'local' && key in changes) {
        setValue((changes[key].newValue as T | undefined) ?? fallbackRef.current);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => {
      alive = false;
      chrome.storage.onChanged.removeListener(listener);
    };
  }, [key]);

  return { value, ready };
}

export function useStorage<T>(key: string, fallback: T): T {
  return useStorageState(key, fallback).value;
}

export function useSettingsState(): { settings: Settings; ready: boolean } {
  const { value, ready } = useStorageState<Partial<Settings>>(KEYS.settings, {});
  const settings = useMemo(() => withDefaults(value), [value]);
  return { settings, ready };
}

export function useSettings(): Settings {
  return useSettingsState().settings;
}
