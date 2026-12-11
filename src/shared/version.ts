/** Versão atual da extensão (fallback quando `chrome.runtime.getManifest` não está disponível). */
export const APP_VERSION = '5.1.1';

/** Retorna a versão real instalada no Chrome (`manifest.json`), com fallback para `APP_VERSION`. */
export function getExtensionVersion(): string {
  try {
    const v = typeof chrome !== 'undefined' ? chrome.runtime?.getManifest?.()?.version : undefined;
    if (v && v.trim()) return v.trim();
  } catch {
    // ambiente sem manifest
  }
  return APP_VERSION;
}
