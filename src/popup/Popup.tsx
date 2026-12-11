import { useCallback, useEffect, useState } from 'react';
import { formatDiagnosticsText, formatDiagTime } from '../shared/diagnostics';
import { PROVIDER_LABEL } from '../shared/providers';
import { exportHtml } from '../shared/report';
import { clearDiagLog, clearHandledRows, clearHistory, KEYS, patchSettings, providerConfig, setDraft, setLastError } from '../shared/storage';
import type {
  ActivityEntry,
  BackgroundDiagnostics,
  BotLiveState,
  BotMode,
  BotStatus,
  DiagnosticEntry,
  PendingDraft,
  QueueLock,
  QueueStats,
} from '../shared/types';
import { getExtensionVersion } from '../shared/version';
import { useSettings, useStorage } from '../ui/hooks';

const STATUS_LABEL: Record<BotStatus, string> = {
  activated: 'Ativado',
  paused: 'Pausado',
  deactivated: 'Desativado',
  connection_error: 'Erro de conexão',
};

const MODE_LABEL: Record<BotMode, string> = {
  auto_queue: 'Atendimento Oficial — percorre a fila e responde',
  manual_approval: 'Aprovação manual — só a conversa aberta',
  simulate: 'Teste — percorre a fila e NÃO envia nada',
};

const ACTION_LABEL: Record<ActivityEntry['action'], string> = {
  sent: '✓ Respondido',
  would_send: '◌ Responderia',
  left: '→ Para você',
  ignore: '— Finalizar',
  error: '⚠ Erro',
};

const time = (at: number) => new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const entryKey = (a: ActivityEntry, i: number) => `${a.at}-${a.action}-${a.client}-${a.subject}-${i}`;

function download(entries: ActivityEntry[]): void {
  const url = URL.createObjectURL(new Blob([exportHtml(entries)], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `atendimento-oficial-educly-${new Date().toISOString().slice(0, 10)}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadDiagnostics(text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `diagnostico-educly-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Popup() {
  const settings = useSettings();
  const draft = useStorage<PendingDraft | null>(KEYS.draft, null);
  const lastError = useStorage<string>(KEYS.lastError, '');
  const activity = useStorage<ActivityEntry[]>(KEYS.activity, []);
  const left = useStorage<ActivityEntry[]>(KEYS.leftForHuman, []);
  const stats = useStorage<QueueStats | null>(KEYS.stats, null);
  const liveState = useStorage<BotLiveState | null>(KEYS.liveState, null);
  const diagLog = useStorage<DiagnosticEntry[]>(KEYS.diagLog, []);
  const queueLock = useStorage<QueueLock | null>(KEYS.queueLock, null);
  const [bgDiag, setBgDiag] = useState<BackgroundDiagnostics | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState('');
  const config = providerConfig(settings);
  const hasApiKey = Boolean(config.apiKey);

  const refreshDiagnostics = useCallback(async () => {
    try {
      const res = (await chrome.runtime.sendMessage({ type: 'GET_DIAGNOSTICS' })) as BackgroundDiagnostics | undefined;
      if (res?.ok) setBgDiag(res);
    } catch {
      setBgDiag(null);
    }
  }, []);

  useEffect(() => {
    void refreshDiagnostics();
  }, [refreshDiagnostics]);

  const setStatus = async (status: BotStatus) => {
    if (status === 'activated') {
      if (!hasApiKey) return;
      await setLastError('');
    }
    await patchSettings({ status });
    void refreshDiagnostics();
  };
  /** Trocar de modo pausa: ninguém vira automático sem clicar em Ativar de novo. */
  const setMode = async (mode: BotMode) => {
    await setDraft(null);
    await patchSettings({ mode, ...(settings.status === 'activated' ? { status: 'paused' as const } : {}) });
  };

  const buildDiagText = () =>
    formatDiagnosticsText({
      settings,
      liveState,
      diagLog,
      bgDiag,
      queueLock,
      lastError,
    });

  const copyDiagnostics = async () => {
    const text = buildDiagText();
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Diagnóstico copiado! Pode colar e enviar para análise.');
    } catch {
      downloadDiagnostics(text);
      setFeedback('Não deu para copiar direto; diagnóstico baixado em .txt.');
    }
  };

  const needsResume = settings.status === 'connection_error';
  const hasHistory = activity.length > 0 || left.length > 0 || Boolean(stats);
  const noKeyTitle = hasApiKey ? undefined : 'Configure a chave da API em Opções antes de ativar';
  const version = getExtensionVersion();

  const needsTabReload = Boolean(bgDiag && bgDiag.pvendasTabsOpen > 0 && bgDiag.connectedTabs === 0);
  const liveDotClass =
    needsTabReload || liveState?.level === 'error'
      ? 'err'
      : liveState?.level === 'warn'
        ? 'warn'
        : settings.status === 'activated' && liveState && liveState.step !== 'idle'
          ? 'ok'
          : 'idle';

  return (
    <div className="popup">
      <div className="popup-header">
        <div>
          <h1>EDUCLY • Atendimento Oficial</h1>
          <div className="status-row">
            <span className={`pill ${settings.status}`}>{STATUS_LABEL[settings.status]}</span>
            <span className="version-tag" title="Versão instalada da extensão">
              v{version}
            </span>
          </div>
        </div>
        <button type="button" className="secondary" onClick={() => chrome.runtime.openOptionsPage()}>
          Opções ⚙
        </button>
      </div>

      <div className="hint">
        IA: {PROVIDER_LABEL[config.provider]} · {config.model}
      </div>

      {!hasApiKey && <div className="notice">Falta configurar a chave da API ({PROVIDER_LABEL[config.provider]}) em Opções.</div>}
      {needsTabReload && (
        <div className="error">
          Aba do PVendas aberta sem script ativo (normal após atualizar a extensão). <strong>Aperte F5 na aba do PVendas</strong> para
          reconectar.
        </div>
      )}
      {settings.mode === 'simulate' && (
        <div className="notice">
          Teste: abre os tickets da fila, lê tudo e mostra o que responderia. Não escreve no campo e não clica em Enviar.
        </div>
      )}
      {settings.mode === 'auto_queue' && (
        <div className="notice">
          Atendimento Oficial: responde sozinho, sem pausas, no nome do atendente logado, e manda o link de cancelamento pelo botão
          do cartão quando o caso pede.
        </div>
      )}
      {lastError && <div className="error">{lastError}</div>}
      {feedback && <div className="ok">{feedback}</div>}

      <label htmlFor="mode">Modo</label>
      <select id="mode" value={settings.mode} onChange={(e) => void setMode(e.target.value as BotMode)}>
        {(Object.keys(MODE_LABEL) as BotMode[]).map((mode) => (
          <option key={mode} value={mode}>
            {MODE_LABEL[mode]}
          </option>
        ))}
      </select>

      <div className="row">
        <button
          disabled={(!needsResume && settings.status === 'activated') || !hasApiKey}
          title={noKeyTitle}
          onClick={() => void setStatus('activated')}
        >
          {needsResume ? 'Retomar' : 'Ativar'}
        </button>
        <button className="secondary" disabled={settings.status !== 'activated'} onClick={() => void setStatus('paused')}>
          Pausar
        </button>
        <button className="danger" disabled={settings.status === 'deactivated'} onClick={() => void setStatus('deactivated')}>
          Desativar
        </button>
      </div>

      <div className="live-card">
        <div className="live-card-head">
          <div className="live-step-title">
            <span className={`live-dot ${liveDotClass}`} />
            <strong>{liveState ? liveState.stepLabel : 'Aguardando sinal do PVendas'}</strong>
            {liveState && <span className="hint live-time">{formatDiagTime(liveState.at)}</span>}
          </div>
          <button type="button" className="mini-btn" title="Atualizar diagnóstico" onClick={() => void refreshDiagnostics()}>
            ↻
          </button>
        </div>

        <div className="hint live-conn">
          {bgDiag ? (
            bgDiag.connectedTabs > 0 ? (
              `✓ ${bgDiag.connectedTabs} aba(s) do PVendas conectada(s)`
            ) : bgDiag.pvendasTabsOpen > 0 ? (
              `⚠ ${bgDiag.pvendasTabsOpen} aba(s) aberta(s), 0 conectada(s) — dê F5 no PVendas`
            ) : (
              'Nenhuma aba do PVendas aberta (contraestatisticallc.com)'
            )
          ) : (
            'Verificando conexão com a aba do PVendas…'
          )}
        </div>

        {liveState ? (
          <>
            <div className="live-detail">{liveState.detail}</div>
            {(liveState.client || liveState.subject) && (
              <div className="hint">
                Ticket: <strong>{liveState.client || '(sem nome)'}</strong> — {liveState.subject || '(sem assunto)'}
              </div>
            )}
            {liveState.dom && (
              <div className="dom-pills">
                <span className={`dom-pill ${liveState.dom.rowsTotal === 0 ? 'bad' : ''}`}>Linhas: {liveState.dom.rowsTotal}</span>
                <span className="dom-pill">Pend: {liveState.dom.rowsPending}</span>
                <span className="dom-pill">Vistas: {liveState.dom.rowsHandled}</span>
                <span className={`dom-pill ${!liveState.dom.hasConversation ? 'bad' : ''}`}>
                  Conv: {liveState.dom.hasConversation ? 'sim' : 'não'}
                </span>
                <span
                  className={`dom-pill ${liveState.dom.panelState !== 'loaded' && liveState.dom.panelState !== 'not_found' ? 'bad' : ''}`}
                >
                  Cartão: {liveState.dom.panelState}
                </span>
                <span className={`dom-pill ${!liveState.dom.hasComposer ? 'bad' : ''}`}>
                  Campo: {liveState.dom.hasComposer ? 'sim' : 'não'}
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="hint">Abra a aba do PVendas (ou aperte F5 se já estiver aberta) para ver as etapas ao vivo.</div>
        )}
      </div>

      <details className="diag-details">
        <summary>Logs de diagnóstico ({diagLog.length})</summary>
        <div className="row">
          <button type="button" className="secondary" onClick={() => void copyDiagnostics()}>
            Copiar diagnóstico
          </button>
          <button type="button" className="secondary" onClick={() => downloadDiagnostics(buildDiagText())}>
            Baixar log
          </button>
          {diagLog.length > 0 && (
            <button
              type="button"
              className="secondary"
              onClick={async () => {
                await clearDiagLog();
                setFeedback('Logs de diagnóstico limpos.');
              }}
            >
              Limpar logs
            </button>
          )}
        </div>
        <div className="log diag-log">
          {diagLog.length === 0 ? (
            <div className="log-item hint">Nenhum evento registrado ainda.</div>
          ) : (
            diagLog.slice(0, 60).map((entry, i) => (
              <div key={`${entry.at}-${entry.step}-${i}`} className={`log-item diag-item ${entry.level}`}>
                <span className="diag-meta">
                  {formatDiagTime(entry.at)} · [{entry.source}/{entry.step}]
                </span>{' '}
                {entry.message}
              </div>
            ))
          )}
        </div>
      </details>

      {settings.mode === 'manual_approval' && draft && draft.state === 'pending' && (
        <>
          <h2>Último rascunho</h2>
          <div className="hint">
            {draft.reply.case_id}
            {draft.blocked ? ' • fica com você' : ''}
          </div>
          <p>{draft.reply.summary}</p>
        </>
      )}

      {stats && (
        <div className="hint">
          Desde {new Date(stats.since).toLocaleDateString('pt-BR')}: {stats.wouldSend ?? 0} responderia · {stats.sent} respondidos ·{' '}
          {stats.left} para você · {stats.errors} erros
        </div>
      )}

      {activity.length > 0 && (
        <>
          <h2>Respostas e erros</h2>
          <div className="log">
            {activity.slice(0, 30).map((a, i) => (
              <details key={entryKey(a, i)} className={`log-item ${a.action}`}>
                <summary>
                  <strong>{ACTION_LABEL[a.action]}</strong> · {time(a.at)} · {a.client}
                </summary>
                {a.subject && <div className="hint">{a.subject}</div>}
                <div className="hint">{a.detail}</div>
                {a.clientText && <p>Cliente: {a.clientText}</p>}
                {a.text && <pre className="base">{a.text}</pre>}
              </details>
            ))}
          </div>
        </>
      )}

      {left.length > 0 && (
        <details>
          <summary>Ficaram para você ({left.length})</summary>
          <div className="log">
            {left.slice(0, 60).map((a, i) => (
              <div key={entryKey(a, i)} className="log-item left">
                <div>
                  {ACTION_LABEL[a.action]} · {time(a.at)} · <strong>{a.client}</strong>
                </div>
                {a.subject && <div className="hint">{a.subject}</div>}
                <div className="hint">{a.detail}</div>
              </div>
            ))}
          </div>
        </details>
      )}

      {hasHistory && (
        <div className="row">
          <button className="secondary" onClick={() => download([...activity, ...left].sort((a, b) => b.at - a.at))}>
            Baixar relatório
          </button>
          {confirmClear ? (
            <>
              <button
                className="danger"
                onClick={async () => {
                  await clearHistory();
                  setConfirmClear(false);
                  setFeedback('Histórico limpo.');
                }}
              >
                Confirmar limpeza
              </button>
              <button className="secondary" onClick={() => setConfirmClear(false)}>
                Cancelar
              </button>
            </>
          ) : (
            <button className="secondary" onClick={() => setConfirmClear(true)}>
              Limpar histórico
            </button>
          )}
          <button
            className="secondary"
            title="Faz o robô olhar de novo os tickets que já viu. Os já respondidos continuam lembrados."
            onClick={async () => {
              await clearHandledRows();
              setFeedback('Os tickets que ficaram serão reavaliados.');
            }}
          >
            Reavaliar as que ficaram
          </button>
        </div>
      )}
    </div>
  );
}
