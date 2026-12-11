import { useState } from 'react';
import { PROVIDER_LABEL } from '../shared/providers';
import { exportHtml } from '../shared/report';
import { clearHandledRows, clearHistory, KEYS, patchSettings, providerConfig, setDraft, setLastError } from '../shared/storage';
import type { ActivityEntry, BotMode, BotStatus, PendingDraft, QueueStats } from '../shared/types';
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

export default function Popup() {
  const settings = useSettings();
  const draft = useStorage<PendingDraft | null>(KEYS.draft, null);
  const lastError = useStorage<string>(KEYS.lastError, '');
  const activity = useStorage<ActivityEntry[]>(KEYS.activity, []);
  const left = useStorage<ActivityEntry[]>(KEYS.leftForHuman, []);
  const stats = useStorage<QueueStats | null>(KEYS.stats, null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState('');
  const config = providerConfig(settings);
  const hasApiKey = Boolean(config.apiKey);

  const setStatus = async (status: BotStatus) => {
    if (status === 'activated') {
      if (!hasApiKey) return;
      await setLastError('');
    }
    await patchSettings({ status });
  };
  /** Trocar de modo pausa: ninguém vira automático sem clicar em Ativar de novo. */
  const setMode = async (mode: BotMode) => {
    await setDraft(null);
    await patchSettings({ mode, ...(settings.status === 'activated' ? { status: 'paused' as const } : {}) });
  };

  const needsResume = settings.status === 'connection_error';
  const hasHistory = activity.length > 0 || left.length > 0 || Boolean(stats);
  const noKeyTitle = hasApiKey ? undefined : 'Configure a chave da API em Opções antes de ativar';
  const version = getExtensionVersion();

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
