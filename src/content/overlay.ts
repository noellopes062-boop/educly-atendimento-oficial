import { formatDiagTime } from '../shared/diagnostics';
import { KEYS, setDraft, withDefaults } from '../shared/storage';
import type { BotLiveState, BotMode, BotStatus, DiagnosticEntry, PendingDraft, Settings } from '../shared/types';
import { getExtensionVersion } from '../shared/version';

interface OverlayHandlers {
  onApprove(draft: PendingDraft, text: string): Promise<void>;
  onInsert(draft: PendingDraft, text: string): Promise<void>;
  onDiscard(draft: PendingDraft): Promise<void>;
}

const HOST_ID = 'educly-bot-overlay';

const STATUS_FALLBACK: Record<BotStatus, string> = {
  activated: 'Ativado',
  paused: 'Pausado',
  deactivated: 'Desativado',
  connection_error: 'Erro de conexão',
};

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
  button.ghost { background: #f3f4f6; color: #3730a3; }
  button:disabled { opacity: .5; cursor: default; }
  .err { color: #b91c1c; margin-top: 6px; }

  /* HUD discreto de etapas ao vivo (canto inferior esquerdo) */
  .hud { position: fixed; left: 14px; bottom: 14px; width: 320px; max-width: calc(100vw - 28px);
    z-index: 2147483646; background: rgba(17, 24, 39, 0.94); color: #f9fafb;
    border: 1px solid rgba(129, 140, 248, 0.45); border-radius: 10px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, .28); font: 12px/1.4 system-ui, sans-serif; padding: 8px 10px; }
  .hud.minimized { width: auto; padding: 5px 9px; }
  .hud-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .hud-head { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .hud-title { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hud-time { color: #9ca3af; font-size: 11px; flex-shrink: 0; }
  .hud-actions { display: flex; gap: 4px; flex-shrink: 0; }
  .hud-btn { background: rgba(255, 255, 255, .12); color: #e5e7eb; border-radius: 6px; padding: 2px 7px; font-size: 11px; }
  .hud-btn:hover { background: rgba(255, 255, 255, .22); }
  .dot { width: 8px; height: 8px; border-radius: 999px; flex-shrink: 0; background: #9ca3af; }
  .dot.ok { background: #22c55e; }
  .dot.warn { background: #f59e0b; }
  .dot.err { background: #ef4444; }
  .dot.idle { background: #9ca3af; }
  .hud-detail { margin-top: 5px; color: #e5e7eb; word-break: break-word; }
  .hud-ticket { margin-top: 3px; color: #a5b4fc; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hud-dom { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
  .hud-chip { background: rgba(255, 255, 255, .09); color: #d1d5db; border-radius: 5px; padding: 1px 5px; font-size: 10px; }
  .hud-chip.bad { background: rgba(239, 68, 68, .25); color: #fecaca; }
  .hud-logs { margin-top: 7px; max-height: 180px; overflow: auto; border-top: 1px solid rgba(255,255,255,.12); padding-top: 6px; }
  .hud-log { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; padding: 2px 0;
    border-bottom: 1px solid rgba(255,255,255,.06); color: #d1d5db; word-break: break-word; }
  .hud-log.warn { color: #fde68a; background: transparent; border-radius: 0; margin: 0; padding: 2px 0; }
  .hud-log.error { color: #fca5a5; }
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
  const hud = el('div', 'hud');
  shadow.append(box, hud);

  let hideTimer: number | undefined;
  let currentDraft: PendingDraft | null = null;
  let currentMode: BotMode = 'manual_approval';
  let currentStatus: BotStatus = 'deactivated';
  let currentLive: BotLiveState | null = null;
  let currentLogs: DiagnosticEntry[] = [];
  let hudMinimized = false;
  let hudShowLogs = false;

  const renderDraft = (): void => {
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

    if (reply.case_id === 'LA' && !draft.blocked) {
      box.append(
        el(
          'div',
          'warn',
          'Ação no cartão: ao aprovar, o robô clica em "Enviar link de acesso" no cartão (o PVendas envia o magic link e a resposta oficial).',
        ),
      );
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
      const approve = el('button', 'primary', reply.case_id === 'LA' ? 'Enviar link de acesso' : 'Aprovar e enviar');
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

  const renderHud = (): void => {
    hud.replaceChildren();
    hud.className = hudMinimized ? 'hud minimized' : 'hud';
    const version = currentLive?.version ?? getExtensionVersion();
    const stepText = currentLive ? currentLive.stepLabel : STATUS_FALLBACK[currentStatus];
    const dotKind =
      currentLive?.level === 'error' || currentStatus === 'connection_error'
        ? 'err'
        : currentLive?.level === 'warn' || currentStatus === 'paused'
          ? 'warn'
          : currentStatus === 'activated' && currentLive?.step !== 'idle'
            ? 'ok'
            : 'idle';

    const top = el('div', 'hud-top');
    const head = el('div', 'hud-head');
    head.append(el('span', `dot ${dotKind}`), el('span', 'hud-title', `EDUCLY v${version} · ${stepText}`));
    if (currentLive) head.append(el('span', 'hud-time', formatDiagTime(currentLive.at)));

    const actions = el('div', 'hud-actions');
    if (!hudMinimized) {
      const logBtn = el('button', 'hud-btn', hudShowLogs ? 'Ocultar' : `Logs (${currentLogs.length})`);
      logBtn.type = 'button';
      logBtn.addEventListener('click', () => {
        hudShowLogs = !hudShowLogs;
        renderHud();
      });
      actions.append(logBtn);
    }
    const minBtn = el('button', 'hud-btn', hudMinimized ? '+' : '–');
    minBtn.type = 'button';
    minBtn.title = hudMinimized ? 'Expandir painel de etapas' : 'Minimizar painel de etapas';
    minBtn.addEventListener('click', () => {
      hudMinimized = !hudMinimized;
      renderHud();
    });
    actions.append(minBtn);

    top.append(head, actions);
    hud.append(top);

    if (hudMinimized) return;

    const detail = currentLive?.detail ?? `Status: ${STATUS_FALLBACK[currentStatus]} (modo ${currentMode})`;
    hud.append(el('div', 'hud-detail', detail));

    if (currentLive?.client || currentLive?.subject) {
      hud.append(el('div', 'hud-ticket', `${currentLive.client || '(sem nome)'} — ${currentLive.subject || '(sem assunto)'}`));
    }

    if (currentLive?.dom) {
      const d = currentLive.dom;
      const domRow = el('div', 'hud-dom');
      domRow.append(
        el('span', d.rowsTotal === 0 ? 'hud-chip bad' : 'hud-chip', `Linhas: ${d.rowsTotal}`),
        el('span', 'hud-chip', `Pend: ${d.rowsPending}`),
        el('span', 'hud-chip', `Vistas: ${d.rowsHandled}`),
        el('span', d.hasConversation ? 'hud-chip' : 'hud-chip bad', `Conv: ${d.hasConversation ? 'sim' : 'não'}`),
        el('span', d.panelState === 'loaded' || d.panelState === 'not_found' ? 'hud-chip' : 'hud-chip bad', `Cartão: ${d.panelState}`),
        el('span', d.hasComposer ? 'hud-chip' : 'hud-chip bad', `Campo: ${d.hasComposer ? 'sim' : 'não'}`),
      );
      if (d.translated) domRow.append(el('span', 'hud-chip bad', 'TRADUZIDA'));
      hud.append(domRow);
    }

    if (hudShowLogs) {
      const logsBox = el('div', 'hud-logs');
      if (currentLogs.length === 0) {
        logsBox.append(el('div', 'hud-log', 'Nenhum evento registrado ainda.'));
      } else {
        for (const item of currentLogs.slice(0, 12)) {
          logsBox.append(el('div', `hud-log ${item.level}`, `${formatDiagTime(item.at)} [${item.step}] ${item.message}`));
        }
      }
      hud.append(logsBox);
    }
  };

  void (async () => {
    const stored = await chrome.storage.local.get([KEYS.draft, KEYS.settings, KEYS.liveState, KEYS.diagLog]);
    const settings = withDefaults(stored[KEYS.settings] as Partial<Settings> | undefined);
    currentMode = settings.mode;
    currentStatus = settings.status;
    currentDraft = (stored[KEYS.draft] as PendingDraft | undefined) ?? null;
    currentLive = (stored[KEYS.liveState] as BotLiveState | undefined) ?? null;
    currentLogs = (stored[KEYS.diagLog] as DiagnosticEntry[] | undefined) ?? [];
    renderDraft();
    renderHud();
  })();

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let draftChanged = false;
    let hudChanged = false;
    if (KEYS.settings in changes) {
      const settings = withDefaults(changes[KEYS.settings].newValue as Partial<Settings> | undefined);
      currentMode = settings.mode;
      currentStatus = settings.status;
      draftChanged = true;
      hudChanged = true;
    }
    if (KEYS.draft in changes) {
      currentDraft = (changes[KEYS.draft].newValue as PendingDraft | undefined) ?? null;
      draftChanged = true;
    }
    if (KEYS.liveState in changes) {
      currentLive = (changes[KEYS.liveState].newValue as BotLiveState | undefined) ?? null;
      hudChanged = true;
    }
    if (KEYS.diagLog in changes) {
      currentLogs = (changes[KEYS.diagLog].newValue as DiagnosticEntry[] | undefined) ?? [];
      hudChanged = true;
    }
    if (draftChanged) renderDraft();
    if (hudChanged) renderHud();
  });
}
