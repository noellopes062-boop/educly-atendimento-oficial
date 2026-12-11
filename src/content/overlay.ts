import { KEYS, setDraft, withDefaults } from '../shared/storage';
import type { BotMode, PendingDraft, Settings } from '../shared/types';

interface OverlayHandlers {
  onApprove(draft: PendingDraft, text: string): Promise<void>;
  onInsert(draft: PendingDraft, text: string): Promise<void>;
  onDiscard(draft: PendingDraft): Promise<void>;
}

const HOST_ID = 'educly-bot-overlay';

const CSS = `
  :host { all: initial; }
  .box { position: fixed; right: 16px; bottom: 16px; width: 380px; max-height: 80vh; overflow: auto;
    z-index: 2147483647; background: #fff; color: #111827; border: 1px solid #c7d2fe; border-radius: 12px;
    box-shadow: 0 10px 30px rgba(0,0,0,.25); font: 13px/1.45 system-ui, sans-serif; padding: 12px; }
  .box[hidden] { display: none; }
  .title { font-weight: 700; color: #3730a3; margin-bottom: 4px; }
  .meta { color: #6b7280; font-size: 12px; margin-bottom: 6px; }
  .warn { background: #fff7ed; border: 1px solid #fdba74; color: #9a3412; border-radius: 8px; padding: 6px 8px; margin: 6px 0; }
  .warn ul { margin: 4px 0 0 16px; padding: 0; }
  p { margin: 6px 0; }
  textarea { width: 100%; box-sizing: border-box; min-height: 110px; resize: vertical; font: inherit;
    border: 1px solid #d1d5db; border-radius: 8px; padding: 6px; }
  .row { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
  button { font: inherit; border: 0; border-radius: 8px; padding: 6px 10px; cursor: pointer; }
  button.primary { background: #4338ca; color: #fff; }
  button.secondary { background: #e0e7ff; color: #3730a3; }
  button.ghost { background: #f3f4f6; color: #374151; }
  button:disabled { opacity: .5; cursor: default; }
  .err { color: #b91c1c; margin-top: 6px; }
`;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // sempre textContent: nada da IA vira HTML
  return node;
}

export function mountOverlay(handlers: OverlayHandlers): void {
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = CSS;
  shadow.appendChild(style);
  const box = el('div', 'box');
  box.hidden = true;
  shadow.appendChild(box);

  let hideTimer: number | undefined;
  let currentDraft: PendingDraft | null = null;
  let currentMode: BotMode = 'manual_approval';

  const render = (): void => {
    window.clearTimeout(hideTimer);
    box.replaceChildren();
    const draft = currentDraft;
    if (!draft || draft.state === 'discarded' || currentMode !== 'manual_approval') {
      box.hidden = true;
      return;
    }
    box.hidden = false;

    if (draft.state === 'sent') {
      box.append(el('div', 'title', '✓ Resposta enviada'));
      hideTimer = window.setTimeout(() => {
        box.hidden = true;
        void setDraft(null);
      }, 4000);
      return;
    }

    const { reply } = draft;
    box.append(el('div', 'title', draft.blocked ? 'Assistente EDUCLY — fica com você' : 'Assistente EDUCLY — rascunho'));
    box.append(el('div', 'meta', `${reply.case_id} • ${reply.source === 'ia' ? 'texto da IA' : 'texto fixo'} • idioma ${reply.language}`));
    box.append(el('p', undefined, reply.summary));
    if (reply.reason) box.append(el('div', 'meta', reply.reason));

    if (draft.reasons.length > 0) {
      const warn = el('div', 'warn', 'Por que fica com você:');
      const list = el('ul');
      draft.reasons.forEach((reason) => list.append(el('li', undefined, reason)));
      warn.append(list);
      box.append(warn);
    }

    const textarea = el('textarea');
    textarea.value = reply.response;
    box.append(textarea);

    const error = el('div', 'err');
    const row = el('div', 'row');

    const run = (button: HTMLButtonElement, action: () => Promise<void>) => {
      button.addEventListener('click', async () => {
        error.textContent = '';
        button.disabled = true;
        try {
          await action();
        } catch (e) {
          error.textContent = e instanceof Error ? e.message : 'Erro inesperado.';
        } finally {
          button.disabled = false;
        }
      });
    };

    if (!draft.blocked) {
      const approve = el('button', 'primary', 'Aprovar e enviar');
      run(approve, () => handlers.onApprove(draft, textarea.value));
      row.append(approve);
    }
    const insert = el('button', 'secondary', 'Inserir no campo');
    run(insert, () => handlers.onInsert(draft, textarea.value));
    insert.disabled = !reply.response && !draft.reply.response;
    const discard = el('button', 'ghost', 'Descartar');
    run(discard, () => handlers.onDiscard(draft));
    row.append(insert, discard);

    box.append(row, error);
  };

  void (async () => {
    const stored = await chrome.storage.local.get([KEYS.draft, KEYS.settings]);
    currentMode = withDefaults(stored[KEYS.settings] as Partial<Settings> | undefined).mode;
    currentDraft = (stored[KEYS.draft] as PendingDraft | undefined) ?? null;
    render();
  })();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let changed = false;
    if (KEYS.settings in changes) {
      currentMode = withDefaults(changes[KEYS.settings].newValue as Partial<Settings> | undefined).mode;
      changed = true;
    }
    if (KEYS.draft in changes) {
      currentDraft = (changes[KEYS.draft].newValue as PendingDraft | undefined) ?? null;
      changed = true;
    }
    if (changed) render();
  });
}
