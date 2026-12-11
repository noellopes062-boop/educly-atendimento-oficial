import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface FakePort {
  name: string;
  posted: unknown[];
  postMessage: ReturnType<typeof vi.fn>;
  onMessage: { addListener: (fn: (msg: unknown) => void) => void };
  onDisconnect: { addListener: (fn: () => void) => void };
  emitMessage: (msg: unknown) => void;
  emitDisconnect: () => void;
}

function makePort(name: string): FakePort {
  const msgListeners: Array<(msg: unknown) => void> = [];
  const discListeners: Array<() => void> = [];
  const posted: unknown[] = [];
  return {
    name,
    posted,
    postMessage: vi.fn((msg: unknown) => {
      posted.push(msg);
    }),
    onMessage: { addListener: (fn) => msgListeners.push(fn) },
    onDisconnect: { addListener: (fn) => discListeners.push(fn) },
    emitMessage: (msg) => {
      for (const fn of [...msgListeners]) fn(msg);
    },
    emitDisconnect: () => {
      for (const fn of [...discListeners]) fn();
    },
  };
}

describe('relógio de background (clock.ts)', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reconecta automaticamente quando o Service Worker reinicia e reenvia os timers pendentes', async () => {
    const ports: FakePort[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        id: 'ext-test-id',
        lastError: undefined,
        connect: vi.fn(({ name }: { name: string }) => {
          const p = makePort(name);
          ports.push(p);
          return p;
        }),
      },
    });

    const { sleep } = await import('../src/shared/utils');
    const { installClock } = await import('../src/content/clock');
    installClock();
    expect(ports).toHaveLength(1);

    // Espera de 5s: não vai terminar pelo fallback local em 20ms, só pela porta reconectada
    let resolved = false;
    const waitPromise = sleep(5000).then(() => {
      resolved = true;
    });

    expect(ports[0]!.posted).toHaveLength(1);
    const firstMsg = ports[0]!.posted[0] as { id: number; ms: number };
    expect(firstMsg.ms).toBe(5000);

    // Simula queda do Service Worker MV3 no meio da espera
    ports[0]!.emitDisconnect();
    await Promise.resolve();
    await Promise.resolve();

    // Deve ter reconectado na hora e reenviado o mesmo timer pendente
    expect(ports).toHaveLength(2);
    const resent = ports[1]!.posted.find((m) => (m as { id?: number }).id === firstMsg.id) as { id: number; ms: number } | undefined;
    expect(resent).toBeDefined();
    expect(resent!.ms).toBeLessThanOrEqual(5000);
    expect(resolved).toBe(false);

    // Background dispara o timer após reconexão → sleep encerra imediatamente
    ports[1]!.emitMessage({ id: firstMsg.id });
    await waitPromise;
    expect(resolved).toBe(true);
  });

  it('withBackgroundKeepAlive envia ping imediato e periódico pelo relógio e para ao terminar', async () => {
    const ports: FakePort[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        id: 'ext-test-id',
        lastError: undefined,
        connect: vi.fn(({ name }: { name: string }) => {
          const p = makePort(name);
          ports.push(p);
          return p;
        }),
      },
    });

    const { installClock, withBackgroundKeepAlive } = await import('../src/content/clock');
    installClock();
    const port = ports[0]!;

    let finishWork!: (v: string) => void;
    const workPromise = withBackgroundKeepAlive(
      () => new Promise<string>((r) => {
        finishWork = r;
      }),
      5000,
    );

    // Ping inicial + agendamento do primeiro intervalo no relógio
    expect(port.posted.some((m) => (m as { ping?: boolean }).ping === true)).toBe(true);
    const intervalMsg = port.posted.find((m) => typeof (m as { id?: number }).id === 'number') as { id: number; ms: number };
    expect(intervalMsg.ms).toBe(5000);

    // Simula o relógio do background disparando o intervalo de keep-alive
    port.posted.length = 0;
    port.emitMessage({ id: intervalMsg.id });
    await Promise.resolve();
    await Promise.resolve();
    expect(port.posted.some((m) => (m as { ping?: boolean }).ping === true)).toBe(true);

    // Ao encerrar o trabalho, não envia mais pings
    finishWork('ok');
    expect(await workPromise).toBe('ok');
    const nextTimer = port.posted.find((m) => typeof (m as { id?: number }).id === 'number') as { id: number } | undefined;
    port.posted.length = 0;
    if (nextTimer) port.emitMessage({ id: nextTimer.id });
    await Promise.resolve();
    expect(port.posted).toHaveLength(0);
  });

  it('startClockInterval executa pelo relógio do background e cancela imediatamente no stop()', async () => {
    const ports: FakePort[] = [];
    vi.stubGlobal('chrome', {
      runtime: {
        id: 'ext-test-id',
        lastError: undefined,
        connect: vi.fn(({ name }: { name: string }) => {
          const p = makePort(name);
          ports.push(p);
          return p;
        }),
      },
    });

    const { installClock, startClockInterval } = await import('../src/content/clock');
    installClock();
    const port = ports[0]!;

    let ticks = 0;
    const stop = startClockInterval(() => {
      ticks++;
    }, 15_000);

    const first = port.posted.find((m) => typeof (m as { id?: number }).id === 'number') as { id: number; ms: number };
    expect(first.ms).toBe(15_000);

    port.emitMessage({ id: first.id });
    await Promise.resolve();
    await Promise.resolve();
    expect(ticks).toBe(1);

    const second = port.posted.filter((m) => typeof (m as { id?: number }).id === 'number')[1] as { id: number };
    expect(second).toBeDefined();

    stop();
    port.emitMessage({ id: second.id });
    await Promise.resolve();
    expect(ticks).toBe(1);
  });
});
