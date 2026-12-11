import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountOverlay } from '../src/content/overlay';
import { KEYS } from '../src/shared/storage';
import type { PendingDraft } from '../src/shared/types';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

const flush = () => new Promise((r) => setTimeout(r, 20));

const DRAFT: PendingDraft = {
  key: 'k-1',
  conversationId: 'ana.prueba@example.org|Consulta',
  reply: { language: 'es', case_id: 'CPA', source: 'template', summary: 'Só saudação', reason: '', response: '¡Hola! 😊' },
  blocked: false,
  reasons: [],
  state: 'pending',
};

describe('overlay', () => {
  let mock: ChromeMockHandle;
  const handlers = () => ({ onApprove: vi.fn(async () => undefined), onInsert: vi.fn(async () => undefined), onDiscard: vi.fn(async () => undefined) });
  const box = () => document.getElementById('educly-bot-overlay')!.shadowRoot!.querySelector<HTMLElement>('.box')!;
  const labels = () => Array.from(box().querySelectorAll('button')).map((b) => b.textContent);

  beforeEach(() => {
    document.body.innerHTML = '';
  });
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('só aparece na aprovação manual', async () => {
    mock = installChromeMock({ [KEYS.settings]: { mode: 'manual_approval', status: 'activated' }, [KEYS.draft]: DRAFT });
    mountOverlay(handlers());
    await flush();
    expect(box().hidden).toBe(false);
    expect(labels()).toContain('Aprovar e enviar');
    for (const mode of ['simulate', 'auto_queue']) {
      await chrome.storage.local.set({ [KEYS.settings]: { mode, status: 'activated' } });
      await flush();
      expect(box().hidden).toBe(true);
    }
    expect(mock.store[KEYS.draft]).toBeDefined();
  });

  it('bloqueado: mostra os motivos e não oferece "Aprovar e enviar"', async () => {
    installChromeMock({
      [KEYS.settings]: { mode: 'manual_approval', status: 'activated' },
      [KEYS.draft]: { ...DRAFT, blocked: true, reasons: ['Quer cancelar e a assinatura está ATIVA'] },
    });
    mountOverlay(handlers());
    await flush();
    expect(labels()).not.toContain('Aprovar e enviar');
    expect(box().textContent).toContain('assinatura está ATIVA');
  });

  it('inserir e descartar chamam o que devem', async () => {
    installChromeMock({ [KEYS.settings]: { mode: 'manual_approval', status: 'activated' }, [KEYS.draft]: DRAFT });
    const h = handlers();
    mountOverlay(h);
    await flush();
    const button = (t: string) => Array.from(box().querySelectorAll('button')).find((b) => b.textContent === t)!;
    button('Inserir no campo').click();
    button('Descartar').click();
    await flush();
    expect(h.onInsert).toHaveBeenCalledWith(expect.objectContaining({ key: 'k-1' }), '¡Hola! 😊');
    expect(h.onDiscard).toHaveBeenCalledTimes(1);
    expect(h.onApprove).not.toHaveBeenCalled();
  });
});
