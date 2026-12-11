import { PROVIDER_LABEL } from './providers';
import { providerConfig } from './storage';
import type { BackgroundDiagnostics, BotLiveState, BotStep, DiagnosticEntry, QueueLock, Settings } from './types';
import { getExtensionVersion } from './version';

export const STEP_LABEL: Record<BotStep, string> = {
  boot: 'Inicializando',
  idle: 'Parado',
  waiting_lock: 'Aguardando outra aba',
  scanning: 'Varrendo fila',
  opening_ticket: 'Abrindo ticket',
  waiting_ticket: 'Aguardando ticket carregar',
  reading_screen: 'Lendo conversa e cartão',
  triaging: 'Triagem sem IA',
  calling_ai: 'Consultando IA',
  sending: 'Enviando resposta',
  waiting_scan: 'Aguardando próxima varredura',
  error: 'Erro na etapa',
};

export function formatDiagTime(at: number): string {
  const d = new Date(at);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/** Remove query string e hash de URLs para o diagnóstico não expor tokens/parâmetros. */
export function sanitizeUrl(raw: string | undefined): string {
  if (!raw) return '(sem URL)';
  try {
    const u = new URL(raw);
    return `${u.origin}${u.pathname}`;
  } catch {
    return raw.slice(0, 120);
  }
}

export interface DiagnosticsReportInput {
  settings: Settings;
  liveState: BotLiveState | null;
  diagLog: DiagnosticEntry[];
  bgDiag: BackgroundDiagnostics | null;
  queueLock: QueueLock | null;
  lastError: string;
  now?: number;
}

/** Monta relatório de diagnóstico em texto puro para copiar/enviar. Nunca inclui chaves de API. */
export function formatDiagnosticsText(input: DiagnosticsReportInput): string {
  const now = input.now ?? Date.now();
  const cfg = providerConfig(input.settings);
  const lines: string[] = [];

  lines.push(`=== DIAGNÓSTICO EDUCLY • Atendimento Oficial v${getExtensionVersion()} ===`);
  lines.push(`Gerado em: ${new Date(now).toLocaleString('pt-BR')}`);
  lines.push('');

  lines.push('[Configuração]');
  lines.push(`Status: ${input.settings.status}`);
  lines.push(`Modo: ${input.settings.mode}`);
  lines.push(`IA: ${PROVIDER_LABEL[cfg.provider]} (${cfg.provider}) | modelo=${cfg.model} | chave=${cfg.apiKey ? 'configurada' : 'AUSENTE'}`);
  lines.push(`Respostas de conta: ${input.settings.allowAccountReplies ? 'sim' : 'não'} | varredura=${input.settings.scanIntervalSec}s`);
  if (input.settings.excludeRowPattern) lines.push(`Filtro regex: ${input.settings.excludeRowPattern}`);
  const disabledLangs = input.settings.customization.disabledLangs;
  const disabledCases = input.settings.customization.disabledCases;
  if (disabledLangs.length) lines.push(`Idiomas desativados: ${disabledLangs.join(', ')}`);
  if (disabledCases.length) lines.push(`Casos desativados: ${disabledCases.join(', ')}`);
  if (input.lastError) lines.push(`Último erro: ${input.lastError}`);
  lines.push('');

  lines.push('[Conexão / Motor (Background)]');
  if (input.bgDiag) {
    const swAgeSec = Math.max(0, Math.round((now - input.bgDiag.swStartedAt) / 1000));
    lines.push(`Service Worker: ativo há ${swAgeSec}s (v${input.bgDiag.swVersion})`);
    lines.push(`Abas do PVendas abertas: ${input.bgDiag.pvendasTabsOpen} | conectadas ao motor: ${input.bgDiag.connectedTabs}`);
    if (input.bgDiag.pvendasUrls.length) {
      lines.push(`URLs PVendas: ${input.bgDiag.pvendasUrls.join(', ')}`);
    }
  } else {
    lines.push('Service Worker: sem resposta ao diagnóstico');
  }
  if (input.queueLock) {
    const lockAgeSec = Math.max(0, Math.round((now - input.queueLock.at) / 1000));
    lines.push(`Trava da fila (queueLock): ocupada por ${input.queueLock.id} há ${lockAgeSec}s`);
  } else {
    lines.push('Trava da fila (queueLock): livre');
  }
  lines.push('');

  lines.push('[Etapa Atual (Ao Vivo)]');
  if (input.liveState) {
    const ageSec = Math.max(0, Math.round((now - input.liveState.at) / 1000));
    lines.push(`Último sinal: ${formatDiagTime(input.liveState.at)} (há ${ageSec}s) | aba=${input.liveState.tabId} | v${input.liveState.version}`);
    lines.push(`URL: ${input.liveState.url}`);
    lines.push(`Etapa: [${input.liveState.step}] ${input.liveState.stepLabel} (${input.liveState.level})`);
    lines.push(`Detalhe: ${input.liveState.detail}`);
    if (input.liveState.client || input.liveState.subject) {
      lines.push(`Ticket: ${input.liveState.client || '(sem nome)'} — ${input.liveState.subject || '(sem assunto)'}`);
    }
    if (input.liveState.dom) {
      const d = input.liveState.dom;
      lines.push(
        `DOM: linhas=${d.rowsTotal} (pendentes=${d.rowsPending}, bot=${d.rowsBot}, jaVistas=${d.rowsHandled}) | conversa=${d.hasConversation ? 'sim' : 'não'} | cartao=${d.hasPanel ? d.panelState : 'ausente'} | campo=${d.hasComposer ? 'sim' : 'não'} | traduzida=${d.translated ? 'SIM' : 'não'}`,
      );
    }
  } else {
    lines.push('Nenhum sinal recebido de uma aba do PVendas ainda (abra o PVendas ou aperte F5 na aba).');
  }
  lines.push('');

  lines.push(`[Logs de Etapas (${input.diagLog.length})]`);
  if (input.diagLog.length === 0) {
    lines.push('(sem eventos registrados)');
  } else {
    for (const entry of input.diagLog) {
      const metaStr =
        entry.meta && Object.keys(entry.meta).length > 0
          ? ` | ${Object.entries(entry.meta)
              .map(([k, v]) => `${k}=${String(v)}`)
              .join(' ')}`
          : '';
      lines.push(`${formatDiagTime(entry.at)} [${entry.level.toUpperCase()}][${entry.source}/${entry.step}] ${entry.message}${metaStr}`);
    }
  }

  return lines.join('\n');
}
