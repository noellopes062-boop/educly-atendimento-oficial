import { logDiag } from '../shared/storage';
import { useSleeper } from '../shared/utils';

/**
 * Relógio da fila. Com a aba do PVendas escondida, o Chrome segura os setTimeout da página (chega a um por minuto).
 * Cada espera pede também um "toque" ao background pela porta abaixo: mensagem não é segurada, então a espera
 * termina na hora certa. O setTimeout continua valendo: o que chegar primeiro encerra a espera.
 *
 * Blindagens de background:
 * - Se o Service Worker MV3 reiniciar durante uma espera, a porta reconecta automaticamente e reenvia os timers
 *   pendentes com o tempo restante.
 * - `withBackgroundKeepAlive` envia pings periódicos pelo próprio relógio durante chamadas longas de IA para o
 *   Service Worker não dormir no meio da requisição.
 * - `startClockInterval` permite batimentos periódicos (ex.: renovação da trava) sem sofrer throttling de aba oculta.
 */

export const CLOCK_PORT = 'educly-clock';
const MAX_RECONNECT_ATTEMPTS = 5;
const DEFAULT_KEEP_ALIVE_MS = 20_000;

interface PendingWait {
  deadline: number;
  finish: (completed: boolean) => void;
}

let port: chrome.runtime.Port | null = null;
let seq = 0;
let keepAliveRefs = 0;
let consecutiveDisconnects = 0;
let reconnectScheduled = false;
let contextInvalidated = false;
const waiting = new Map<number, PendingWait>();

function scheduleReconnect(): void {
  if (reconnectScheduled || contextInvalidated || port) return;
  if (waiting.size === 0 && keepAliveRefs === 0) return;
  if (consecutiveDisconnects >= MAX_RECONNECT_ATTEMPTS) return;

  const attempt = consecutiveDisconnects++;
  reconnectScheduled = true;

  const retry = () => {
    reconnectScheduled = false;
    if (!port && !contextInvalidated && (waiting.size > 0 || keepAliveRefs > 0)) {
      ensurePort();
    }
  };

  // Na primeira desconexão (ex.: reinício normal do SW MV3), reconecta na hora sem cair no throttle de aba oculta.
  if (attempt === 0) {
    queueMicrotask(retry);
  } else {
    window.setTimeout(retry, Math.min(2000, 150 * 2 ** (attempt - 1)));
  }
}

function flushPending(activePort: chrome.runtime.Port): boolean {
  const now = Date.now();
  for (const [id, entry] of waiting) {
    const remaining = Math.max(0, entry.deadline - now);
    try {
      activePort.postMessage({ id, ms: remaining });
    } catch {
      return false;
    }
  }
  if (keepAliveRefs > 0) {
    try {
      activePort.postMessage({ ping: true });
    } catch {
      return false;
    }
  }
  return true;
}

function ensurePort(): chrome.runtime.Port | null {
  if (port) return port;
  if (contextInvalidated || typeof chrome === 'undefined' || typeof chrome.runtime?.connect !== 'function') return null;

  try {
    const next = chrome.runtime.connect({ name: CLOCK_PORT });
    next.onMessage.addListener((message: { id?: number; pong?: boolean }) => {
      consecutiveDisconnects = 0;
      if (typeof message?.id === 'number') {
        waiting.get(message.id)?.finish(true);
      }
    });
    next.onDisconnect.addListener(() => {
      // Ler lastError evita aviso "Unchecked runtime.lastError" quando o SW encerra por inatividade.
      const errMsg = chrome.runtime?.lastError?.message ?? '';
      if (port === next) port = null;
      void logDiag({
        source: 'clock',
        step: 'clock',
        level: 'warn',
        message: 'Porta do relógio desconectou do background',
        meta: { waiting: waiting.size, keepAliveRefs, err: errMsg || null },
      });
      scheduleReconnect();
    });
    port = next;
    void logDiag({
      source: 'clock',
      step: 'clock',
      level: 'info',
      message: 'Porta do relógio conectada ao background',
      meta: { pendingTimers: waiting.size },
    });
    if (!flushPending(next)) {
      port = null;
      return null;
    }
    return next;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error ?? '');
    if (/context invalidated/i.test(msg) || !chrome.runtime?.id) {
      contextInvalidated = true;
    }
    void logDiag({
      source: 'clock',
      step: 'clock',
      level: 'error',
      message: contextInvalidated ? 'Contexto da extensão invalidado (recarregue a aba com F5)' : 'Falha ao conectar porta do relógio',
      meta: { err: msg || null },
    });
    port = null;
    return null;
  }
}

function sendPing(): void {
  const existed = Boolean(port);
  const activePort = ensurePort();
  if (existed && activePort) {
    try {
      activePort.postMessage({ ping: true });
    } catch {
      port = null;
      ensurePort();
    }
  }
}

interface CancellableWait {
  promise: Promise<boolean>;
  cancel: () => void;
}

function scheduleWait(ms: number): CancellableWait {
  const safeMs = Math.max(0, ms);
  const id = ++seq;
  const deadline = Date.now() + safeMs;
  let cancelFn: () => void = () => undefined;

  const promise = new Promise<boolean>((resolve) => {
    let timer = 0;
    const finish = (completed: boolean) => {
      if (!waiting.delete(id)) return;
      window.clearTimeout(timer);
      resolve(completed);
    };
    cancelFn = () => finish(false);
    waiting.set(id, { deadline, finish });
    timer = window.setTimeout(() => finish(true), safeMs);

    const existed = Boolean(port);
    const activePort = ensurePort();
    if (existed && activePort) {
      try {
        activePort.postMessage({ id, ms: safeMs });
      } catch {
        port = null;
        ensurePort(); // reconecta e reenvia todos os timers pendentes, incluindo este
      }
    }
  });

  return { promise, cancel: cancelFn };
}

/**
 * Executa `fn` repetidamente a cada `intervalMs` usando o relógio do background (não sofre throttle em aba oculta).
 * Retorna uma função `stop()` que cancela imediatamente o próximo disparo.
 */
export function startClockInterval(fn: () => void, intervalMs: number): () => void {
  let stopped = false;
  let cancelCurrent: (() => void) | null = null;

  const tick = () => {
    if (stopped) return;
    const wait = scheduleWait(intervalMs);
    cancelCurrent = wait.cancel;
    void wait.promise.then((completed) => {
      cancelCurrent = null;
      if (stopped || !completed) return;
      try {
        fn();
      } catch {
        // erro pontual no callback não derruba o intervalo
      }
      tick();
    });
  };

  tick();

  return () => {
    stopped = true;
    cancelCurrent?.();
    cancelCurrent = null;
  };
}

/** Mantém o Service Worker MV3 acordado com pings periódicos enquanto uma chamada longa (ex.: IA) está em andamento. */
export async function withBackgroundKeepAlive<T>(work: () => Promise<T>, intervalMs = DEFAULT_KEEP_ALIVE_MS): Promise<T> {
  keepAliveRefs++;
  consecutiveDisconnects = 0;
  sendPing();
  const stop = startClockInterval(() => {
    sendPing();
  }, intervalMs);
  try {
    return await work();
  } finally {
    stop();
    keepAliveRefs = Math.max(0, keepAliveRefs - 1);
  }
}

export function installClock(): void {
  useSleeper((ms) => scheduleWait(ms).promise.then(() => undefined));
  ensurePort();
}
