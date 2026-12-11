import { useSleeper } from '../shared/utils';

/**
 * Relógio da fila. Com a aba do PVendas escondida, o Chrome segura os setTimeout da página (chega a um por minuto).
 * Cada espera pede também um "toque" ao background pela porta abaixo: mensagem não é segurada, então a espera
 * termina na hora certa. O setTimeout continua valendo: o que chegar primeiro encerra a espera.
 */

export const CLOCK_PORT = 'educly-clock';

let port: chrome.runtime.Port | null = null;
let seq = 0;
const waiting = new Map<number, () => void>();

function connect(): void {
  try {
    port = chrome.runtime.connect({ name: CLOCK_PORT });
    port.onMessage.addListener((message: { id?: number }) => {
      const done = typeof message?.id === 'number' ? waiting.get(message.id) : undefined;
      done?.();
    });
    port.onDisconnect.addListener(() => {
      port = null;
    });
  } catch {
    port = null; // extensão recarregada ou sem background: fica só o setTimeout
  }
}

export function installClock(): void {
  useSleeper(
    (ms) =>
      new Promise<void>((resolve) => {
        const id = ++seq;
        const finish = () => {
          if (!waiting.delete(id)) return;
          window.clearTimeout(timer);
          resolve();
        };
        waiting.set(id, finish);
        const timer = window.setTimeout(finish, ms);
        if (!port) connect();
        try {
          port?.postMessage({ id, ms });
        } catch {
          port = null;
        }
      }),
  );
}
