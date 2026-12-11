type Sleeper = (ms: number) => Promise<void>;
let sleeper: Sleeper = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Espera assíncrona reutilizável. No content script, o relógio do background acorda a espera mesmo com a aba escondida. */
export const sleep = (ms: number): Promise<void> => sleeper(ms);

/** Troca o relógio das esperas (content/clock.ts). */
export function useSleeper(fn: Sleeper): void {
  sleeper = fn;
}

/** Regex única para encontrar URLs HTTP(S) em textos/atributos. */
export const URL_RE = /https?:\/\/[^\s)>\]"'`]+/gi;

/** Retorna a primeira URL HTTP(S) encontrada no texto, sem pontuação final solta. */
export function firstUrl(text: string): string | undefined {
  const match = text.match(/https?:\/\/[^\s)>\]"'`]+/i);
  return match?.[0].replace(/[.,;:!?]+$/, '');
}

/** Normaliza texto removendo acentos latinos, preservando scripts Unicode (NFC), colapsando espaços e convertendo para minúsculas. */
export const normalizeText = (s: string | null | undefined): string =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/[łŁ]/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
