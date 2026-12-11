import type { ActivityEntry } from './types';
import { getExtensionVersion } from './version';

const LABEL: Record<ActivityEntry['action'], string> = {
  sent: 'Respondido',
  would_send: 'Responderia',
  left: 'Fica com a equipe',
  ignore: 'Finalizar sem responder',
  error: 'Erro',
};

const esc = (s: string | undefined): string =>
  (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Relatório do Atendimento Oficial (arquivo local: tem dados de cliente, não publicar). */
export function exportHtml(entries: ActivityEntry[]): string {
  const version = getExtensionVersion();
  const count = (a: ActivityEntry['action']) => entries.filter((e) => e.action === a).length;
  const rows = entries
    .map(
      (e) => `<article class="${e.action}">
<h2>${esc(LABEL[e.action])} · ${esc(e.client)} <small>${esc(e.email)} · ${new Date(e.at).toLocaleString('pt-BR')}</small></h2>
<p class="s">Assunto: ${esc(e.subject)}</p>
${e.clientText ? `<h3>Cliente</h3><pre>${esc(e.clientText)}</pre>` : ''}
<h3>Decisão</h3><p>${esc(e.detail)}</p>
${e.text ? `<h3>${e.action === 'left' ? 'Texto descartado' : 'Resposta'}</h3><pre>${esc(e.text)}</pre>` : ''}
</article>`,
    )
    .join('\n');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Atendimento Oficial EDUCLY v${esc(version)}</title><style>
body{font:15px/1.5 system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#111;background:#fafafa}
article{background:#fff;border:1px solid #ddd;border-left:5px solid #999;border-radius:8px;padding:10px 14px;margin:12px 0}
article.would_send,article.sent{border-left-color:#16a34a}article.error{border-left-color:#dc2626}article.ignore{border-left-color:#ca8a04}
h2{font-size:16px;margin:0}h2 small{font-weight:400;color:#666}h3{font-size:12px;text-transform:uppercase;color:#666;margin:10px 0 2px}
pre{white-space:pre-wrap;font:inherit;background:#f5f5f5;border-radius:6px;padding:8px;margin:0}.s{color:#555;margin:2px 0}p{margin:2px 0}
</style></head><body><h1>Atendimento Oficial EDUCLY <small>v${esc(version)}</small></h1>
<p>${entries.length} tickets: ${count('would_send')} responderia, ${count('sent')} respondidos, ${count('left')} com a equipe, ${count('ignore')} para finalizar, ${count('error')} erros.</p>
${rows}</body></html>`;
}
