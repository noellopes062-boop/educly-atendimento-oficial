import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_MODELS, KEY_HINT, normalizeBaseUrl, PROVIDER_LABEL } from '../shared/providers';
import { DEFAULT_SETTINGS, patchSettings, setLastError } from '../shared/storage';
import type { BotMode, Provider, Settings, SimpleResponse } from '../shared/types';
import { normalizeCustomization } from '../shared/variables';
import { getExtensionVersion } from '../shared/version';
import { useSettingsState } from '../ui/hooks';
import { BackupTab, countCustomTemplates, ResponsesTab, VariablesTab } from './CustomizationTabs';

const PROVIDERS = Object.keys(PROVIDER_LABEL) as Provider[];

type OptionsTab = 'general' | 'variables' | 'responses' | 'backup';

function validateRegex(pattern: string): string | null {
  const trimmed = pattern.trim();
  if (!trimmed) return null;
  try {
    new RegExp(trimmed, 'i');
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Expressão regular inválida.';
  }
}

export default function Options() {
  const { settings: stored, ready } = useSettingsState();
  const [form, setForm] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [modeDirty, setModeDirty] = useState(false);
  const [tab, setTab] = useState<OptionsTab>('general');
  const [showBase, setShowBase] = useState(false);
  const [baseText, setBaseText] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [testing, setTesting] = useState(false);

  // Carrega a base oficial sob demanda para não inflar o bundle inicial da página de Opções.
  useEffect(() => {
    if (!showBase) return;
    let alive = true;
    void Promise.all([import('../shared/knowledge'), import('../shared/skill')]).then(([{ buildProductFacts }, { RESPONSE_SKILL }]) => {
      if (alive)
        setBaseText(`FATOS OFICIAIS
${buildProductFacts(form.customization.vars)}

${RESPONSE_SKILL}`);
    });
    return () => {
      alive = false;
    };
  }, [showBase, form.customization.vars]);

  // Carrega os valores salvos exatamente uma vez, assim que o storage responde.
  useEffect(() => {
    if (!ready || loaded) return;
    setForm(stored);
    setLoaded(true);
  }, [ready, stored, loaded]);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setForm((f) => ({ ...f, [key]: value }));
  const provider = form.provider;
  const key = form.apiKeys[provider] ?? '';
  const model = form.models[provider] ?? '';
  const regexError = useMemo(() => validateRegex(form.excludeRowPattern), [form.excludeRowPattern]);
  /** O Jev usa a chave da OpenRouter, se ela já existir. */
  const effectiveKey = key.trim() || (provider === 'jev' ? (form.apiKeys.openrouter ?? '').trim() : '');
  const customCount = useMemo(() => countCustomTemplates(form.customization), [form.customization]);
  const disabledCount = form.customization.disabledCases.length + form.customization.disabledLangs.length;

  /** Provedor compatível em domínio novo: verifica antes de pedir permissão de rede só para esse domínio. */
  const ensureHostPermission = async (): Promise<boolean> => {
    if (provider !== 'compatible') return true;
    const base = normalizeBaseUrl(form.baseUrl);
    if (!/^https:\/\//.test(base)) {
      setMessage({ kind: 'error', text: 'Informe a URL base começando com https://' });
      return false;
    }
    let origin: string;
    try {
      origin = `${new URL(base).origin}/*`;
    } catch {
      setMessage({ kind: 'error', text: 'URL base inválida. Use um endereço completo, ex.: https://api.deepseek.com/v1' });
      return false;
    }
    try {
      if (await chrome.permissions.contains({ origins: [origin] })) return true;
      const granted = await chrome.permissions.request({ origins: [origin] });
      if (!granted) setMessage({ kind: 'error', text: `Permissão negada para ${origin}.` });
      return granted;
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : `Falha ao solicitar permissão para ${origin}.` });
      return false;
    }
  };

  const save = async () => {
    setMessage(null);
    if (regexError) {
      setMessage({ kind: 'error', text: `Regex inválida no filtro de linhas: ${regexError}` });
      return;
    }
    if (!(await ensureHostPermission())) return;
    // Só os campos de configuração: nunca o status em andamento (salvar aqui religava um robô pausado).
    const patch: Partial<Settings> = {
      provider: form.provider,
      apiKeys: Object.fromEntries(Object.entries(form.apiKeys).map(([k, v]) => [k, (v ?? '').trim()])),
      models: Object.fromEntries(Object.entries(form.models).map(([k, v]) => [k, (v ?? '').trim()])),
      reviewModel: form.reviewModel.trim(),
      baseUrl: normalizeBaseUrl(form.baseUrl),
      knowledgeBase: form.knowledgeBase,
      allowAccountReplies: form.allowAccountReplies,
      excludeRowPattern: form.excludeRowPattern.trim(),
      scanIntervalSec: Math.max(10, Number(form.scanIntervalSec) || DEFAULT_SETTINGS.scanIntervalSec),
      customization: normalizeCustomization(form.customization),
      // trocar o modo pausa: quem quer, ativa de novo olhando o popup
      ...(modeDirty ? { mode: form.mode, status: 'paused' as const } : {}),
    };
    try {
      const saved = await patchSettings(patch);
      await setLastError('');
      setForm(saved);
      setModeDirty(false);
      setMessage({ kind: 'ok', text: 'Configurações salvas.' });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Falha ao salvar configurações.' });
    }
  };

  const test = async () => {
    setTesting(true);
    setMessage(null);
    try {
      if (!(await ensureHostPermission())) return;
      const response = (await chrome.runtime.sendMessage({
        type: 'TEST_KEY',
        provider,
        apiKey: effectiveKey,
        model: model.trim() || DEFAULT_MODELS[provider],
        baseUrl: normalizeBaseUrl(form.baseUrl),
      })) as SimpleResponse | undefined;
      if (response?.ok) {
        await setLastError('');
        setMessage({ kind: 'ok', text: `Conexão com ${PROVIDER_LABEL[provider]} funcionando.` });
      } else {
        setMessage({ kind: 'error', text: response && !response.ok ? response.error : 'Sem resposta.' });
      }
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Erro ao testar conexão.' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="page page-wide">
      <div className="options-header">
        <h1>EDUCLY • Atendimento Oficial — Opções</h1>
        <span className="version-tag" title="Versão instalada da extensão">
          v{getExtensionVersion()}
        </span>
      </div>

      <nav className="tabs" aria-label="Seções de configuração">
        <button type="button" className={`tab ${tab === 'general' ? 'active' : ''}`} onClick={() => setTab('general')}>
          Geral
        </button>
        <button type="button" className={`tab ${tab === 'variables' ? 'active' : ''}`} onClick={() => setTab('variables')}>
          Variáveis e Links
        </button>
        <button type="button" className={`tab ${tab === 'responses' ? 'active' : ''}`} onClick={() => setTab('responses')}>
          Banco de Respostas{customCount > 0 ? ` (${customCount})` : ''}
        </button>
        <button type="button" className={`tab ${tab === 'backup' ? 'active' : ''}`} onClick={() => setTab('backup')}>
          Ativar / Backup{disabledCount > 0 ? ` (${disabledCount} off)` : ''}
        </button>
      </nav>

      {tab === 'general' && (
        <>
          <h2>Inteligência artificial</h2>
          <label htmlFor="provider">Provedor</label>
          <select id="provider" value={provider} onChange={(e) => set('provider', e.target.value as Provider)}>
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {PROVIDER_LABEL[p]}
                {form.apiKeys[p] ? ' ✓' : ''}
              </option>
            ))}
          </select>
          <div className="hint">Cada provedor guarda a sua própria chave; dá para trocar sem perder as outras.</div>

          <label htmlFor="key">Chave da API — {PROVIDER_LABEL[provider]}</label>
          <input
            id="key"
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => set('apiKeys', { ...form.apiKeys, [provider]: e.target.value })}
            placeholder={KEY_HINT[provider]}
          />
          <div className="hint">Fica salva apenas neste navegador (chrome.storage.local).</div>

          <label htmlFor="model">Modelo</label>
          <input
            id="model"
            value={model}
            onChange={(e) => set('models', { ...form.models, [provider]: e.target.value })}
            placeholder={DEFAULT_MODELS[provider]}
          />
          <div className="hint">Vazio = {DEFAULT_MODELS[provider]}. Troque se o provedor renomear ou aposentar o modelo.</div>

          {provider === 'jev' ? (
            <div className="hint">
              O Jev só decide (classifica e revisa, ~US$ 0,00003 por chamada); quem escreve é o código, com os textos aprovados. Usa a
              chave da OpenRouter.
            </div>
          ) : (
            <>
              <label htmlFor="rev">Modelo da revisora (opcional)</label>
              <input
                id="rev"
                value={form.reviewModel}
                onChange={(e) => set('reviewModel', e.target.value)}
                placeholder={model || DEFAULT_MODELS[provider]}
              />
              <div className="hint">Toda resposta passa por uma segunda leitura antes de ser aprovada.</div>
            </>
          )}

          {provider === 'compatible' && (
            <>
              <label htmlFor="base">URL base da API</label>
              <input
                id="base"
                value={form.baseUrl}
                onChange={(e) => set('baseUrl', e.target.value)}
                placeholder="https://api.deepseek.com/v1"
              />
              <div className="hint">Qualquer API no formato da OpenAI (…/chat/completions). Ex.: DeepSeek, Groq, Mistral, Together.</div>
            </>
          )}

          <h2>Comportamento</h2>
          <label htmlFor="mode">Modo padrão</label>
          <select
            id="mode"
            value={form.mode}
            onChange={(e) => {
              set('mode', e.target.value as BotMode);
              setModeDirty(true);
            }}
          >
            <option value="auto_queue">Atendimento Oficial — percorre a fila e responde (padrão)</option>
            <option value="manual_approval">Aprovação manual — só a conversa aberta</option>
            <option value="simulate">Teste — percorre a fila e não envia nada</option>
          </select>
          <div className="hint">
            A assinatura é a do atendente logado no PVendas. Quando o cliente quer cancelar com a assinatura ativa, o robô clica em
            "Enviar link de cancelamento" no cartão; se o link já foi mandado (nos últimos {form.customization.vars.cancelLinkDays} dias ou na conversa), ele responde
            avisando que o link já foi enviado. O robô não clica em "Enviar link de acesso".
          </div>

          <label className="check">
            <input type="checkbox" checked={form.allowAccountReplies} onChange={(e) => set('allowAccountReplies', e.target.checked)} />
            Responder casos que usam os dados da conta (explicar cobranças, próxima renovação, já cancelada, como entrar,
            reembolso fora do prazo já cancelado)
          </label>

          <label htmlFor="exclude">Não abrir linhas da fila cujo assunto/etiqueta combine com (regex, opcional)</label>
          <input
            id="exclude"
            value={form.excludeRowPattern}
            onChange={(e) => set('excludeRowPattern', e.target.value)}
            placeholder="ex.: chargeback|disputa|BBB|parceria"
          />
          {regexError ? (
            <div className="error">Regex inválida: {regexError}</div>
          ) : (
            <div className="hint">Vazio = o robô abre todas. Chargeback, disputa e temas jurídicos ficam com a equipe depois que ele lê o ticket.</div>
          )}

          <label htmlFor="interval">Intervalo entre varreduras quando a fila está vazia (segundos)</label>
          <input
            id="interval"
            type="number"
            min={10}
            value={form.scanIntervalSec}
            onChange={(e) => set('scanIntervalSec', Number(e.target.value))}
          />

          <label htmlFor="kb">Notas extras (somadas à base oficial)</label>
          <textarea
            id="kb"
            value={form.knowledgeBase}
            onChange={(e) => set('knowledgeBase', e.target.value)}
            placeholder={'Ex.: novas regras, novos links, avisos temporários ("site em manutenção hoje").'}
          />
        </>
      )}

      {tab === 'variables' && (
        <VariablesTab
          customization={form.customization}
          onChange={(customization) => set('customization', customization)}
          onFeedback={setMessage}
        />
      )}

      {tab === 'responses' && (
        <ResponsesTab
          customization={form.customization}
          onChange={(customization) => set('customization', customization)}
          onFeedback={setMessage}
        />
      )}

      {tab === 'backup' && (
        <BackupTab
          customization={form.customization}
          onChange={(customization) => set('customization', customization)}
          onFeedback={setMessage}
        />
      )}

      <div className="row sticky-bar">
        <button disabled={Boolean(regexError)} onClick={save}>
          Salvar
        </button>
        {tab === 'general' && (
          <>
            <button className="secondary" disabled={testing || !effectiveKey} onClick={test}>
              {testing ? 'Testando…' : 'Testar conexão'}
            </button>
            <button className="secondary" onClick={() => setShowBase((v) => !v)}>
              {showBase ? 'Ocultar base oficial' : 'Ver base oficial'}
            </button>
          </>
        )}
      </div>
      {message && <div className={message.kind === 'ok' ? 'ok' : 'error'}>{message.text}</div>}

      {tab === 'general' && showBase && <pre className="base">{baseText || 'Carregando base oficial…'}</pre>}
    </div>
  );
}
