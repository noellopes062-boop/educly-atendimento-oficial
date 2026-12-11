import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  KEYS,
  acquireQueueLock,
  bumpStats,
  cancelLinkSentRecently,
  clearHandledRows,
  clearHistory,
  getSettings,
  handledRowSet,
  isProcessed,
  logActivity,
  markLeft,
  markProcessed,
  markRowHandled,
  patchSettings,
  recordCancelLink,
  releaseQueueLock,
  setDraft,
} from '../src/shared/storage';
import type { ActivityEntry, QueueStats } from '../src/shared/types';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

describe('storage', () => {
  let mock: ChromeMockHandle;

  beforeEach(() => {
    mock = installChromeMock();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gravações simultâneas não se perdem', async () => {
    await Promise.all(Array.from({ length: 20 }, (_, i) => Promise.all([bumpStats('sent'), markProcessed(`k-${i}`), recordCancelLink(`c${i}@x.com`, 1_000_000 + i)])));
    expect((mock.store[KEYS.stats] as QueueStats).sent).toBe(20);
    expect(mock.store[KEYS.processed] as string[]).toHaveLength(20);
    expect(Object.keys(mock.store[KEYS.cancelLinks] as Record<string, number>)).toHaveLength(20);
  });

  it('link de cancelamento: lembra por 7 dias, por e-mail', async () => {
    const day = 24 * 3_600_000;
    await recordCancelLink('Ana@X.com', 10 * day);
    expect(await cancelLinkSentRecently('ana@x.com', 16 * day)).toBe(true);
    expect(await cancelLinkSentRecently('ana@x.com', 18 * day)).toBe(false);
    expect(await cancelLinkSentRecently('outra@x.com', 11 * day)).toBe(false);
  });

  it('"Reavaliar" libera o que ficou, mas nunca o que já foi respondido', async () => {
    await markProcessed('sent-1');
    await markLeft('left-1');
    await markRowHandled('row-left-1');
    expect(await isProcessed('sent-1')).toBe(true);
    expect(await isProcessed('left-1')).toBe(true);
    expect((await handledRowSet()).has('row-left-1')).toBe(true);

    await clearHandledRows();
    expect(await isProcessed('sent-1')).toBe(true);
    expect(await isProcessed('left-1')).toBe(false);
    expect((await handledRowSet()).has('row-left-1')).toBe(false);
  });

  it('o que ficou para você não é despejado pelas respostas', async () => {
    await logActivity({ at: 1000, client: 'Maria', subject: 'Reembolso', action: 'left', detail: 'Dentro dos 14 dias' });
    await logActivity({ at: 1001, client: 'João', subject: 'Gracias', action: 'ignore', detail: 'Só agradecimento' });
    for (let i = 0; i < 210; i++) {
      await logActivity({ at: 2000 + i, client: `Cliente ${i}`, subject: `Assunto ${i}`, action: 'would_send', detail: 'CPA' });
    }
    const activity = mock.store[KEYS.activity] as ActivityEntry[];
    const left = mock.store[KEYS.leftForHuman] as ActivityEntry[];
    expect(activity).toHaveLength(200);
    expect(activity.some((a) => a.action === 'left')).toBe(false);
    expect(left.map((a) => a.client)).toEqual(['João', 'Maria']);

    await clearHistory();
    expect(mock.store[KEYS.activity]).toBeUndefined();
    expect(mock.store[KEYS.leftForHuman]).toBeUndefined();
    expect(mock.store[KEYS.stats]).toBeUndefined();
  });

  it('patchSettings limpa campos legados da v2 e preserva o resto', async () => {
    mock.store[KEYS.settings] = { apiKey: 'AIza-old', model: 'gemini-old', status: 'activated' };
    const saved = await patchSettings({ knowledgeBase: 'aviso' });
    expect(saved).toMatchObject({ status: 'activated', knowledgeBase: 'aviso' });
    expect(saved.apiKeys.gemini).toBe('AIza-old');
    expect('apiKey' in (mock.store[KEYS.settings] as object)).toBe(false);
    expect('model' in (mock.store[KEYS.settings] as object)).toBe(false);
    expect((await getSettings()).knowledgeBase).toBe('aviso');
  });

  it('só uma aba trabalha por vez; a trava vencida é assumida', async () => {
    expect(await acquireQueueLock('tab-A', 10_000)).toBe(true);
    expect(await acquireQueueLock('tab-B', 10_000)).toBe(false);
    await releaseQueueLock('tab-B'); // não é a dona
    expect(await acquireQueueLock('tab-B', 10_000)).toBe(false);
    await releaseQueueLock('tab-A');
    expect(await acquireQueueLock('tab-B', 10_000)).toBe(true);
    (mock.store[KEYS.queueLock] as { at: number }).at = Date.now() - 20_000;
    expect(await acquireQueueLock('tab-A', 10_000)).toBe(true);
  });

  it('setDraft(null) limpa o rascunho', async () => {
    await setDraft({ key: 'k', conversationId: 'c1', reply: { language: 'es', case_id: 'CPA', source: 'template', summary: 's', reason: 'r', response: 'oi' }, blocked: false, reasons: [], state: 'pending' });
    expect(mock.store[KEYS.draft]).toBeDefined();
    await setDraft(null);
    expect(mock.store[KEYS.draft]).toBeUndefined();
  });
});
