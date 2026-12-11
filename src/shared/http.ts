import { sleep } from './utils';

export class LlmError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'LlmError';
    this.status = status;
  }
}

const RETRY_STATUS = new Set([408, 429, 500, 502, 503, 504, 529]);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

async function postOnce(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number, label: string): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === 'AbortError';
    throw new LlmError(aborted ? `Tempo esgotado ao chamar ${label}.` : `Falha de rede ao chamar ${label}.`, 0);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    let detail = '';
    try {
      const errJson: unknown = await response.json();
      if (isRecord(errJson)) {
        const nested = isRecord(errJson.error) ? errJson.error.message : undefined;
        detail = typeof nested === 'string' ? nested : typeof errJson.message === 'string' ? errJson.message : '';
      }
    } catch {
      // corpo sem JSON
    }
    throw new LlmError(`${label} respondeu ${response.status}${detail ? `: ${detail}` : ''}`, response.status);
  }
  const parsed: unknown = await response.json();
  return isRecord(parsed) ? parsed : {};
}

/** POST com JSON; tenta de novo só em sobrecarga/limite/rede (máx. 2 tentativas). */
export async function post(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number, label: string): Promise<Record<string, unknown>> {
  try {
    return await postOnce(url, headers, body, timeoutMs, label);
  } catch (error) {
    const status = error instanceof LlmError ? error.status : undefined;
    const retriable = status === 0 || (status !== undefined && RETRY_STATUS.has(status));
    if (!retriable) throw error;
    await sleep(1200 + Math.random() * 600);
    return postOnce(url, headers, body, timeoutMs, label);
  }
}
