import type { Provider } from './types';

export const PROVIDER_LABEL: Record<Provider, string> = {
  jev: 'Jev (pela OpenRouter) — padrão',
  gemini: 'Google Gemini',
  openai: 'OpenAI (ChatGPT)',
  anthropic: 'Anthropic (Claude)',
  openrouter: 'OpenRouter (vários modelos)',
  compatible: 'Compatível com OpenAI (DeepSeek, Groq...)',
};

export const DEFAULT_MODELS: Record<Provider, string> = {
  jev: 'typesafe/jev-1.13-20260917',
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-haiku-5-5',
  openrouter: 'openai/gpt-4.1-mini',
  compatible: 'deepseek-chat',
};

export const KEY_HINT: Record<Provider, string> = {
  jev: 'sk-or-... (a mesma chave da OpenRouter)',
  gemini: 'AIza...',
  openai: 'sk-...',
  anthropic: 'sk-ant-...',
  openrouter: 'sk-or-...',
  compatible: 'chave do provedor',
};

export interface ProviderConfig {
  provider: Provider;
  apiKey: string;
  model: string;
  /** Só para "compatible": ex. https://api.deepseek.com/v1 */
  baseUrl?: string;
}

export function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
}
