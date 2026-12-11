import { useMemo, useRef, useState } from 'react';
import { CASE_GUIDE, CASE_IDS, getDefaultTemplateBody, isEditableCase, previewCase, type CaseId } from '../shared/cases';
import { validateCustomText } from '../shared/policy';
import { isFullLang, LANGS, type Lang } from '../shared/triage';
import {
  computeOfferTotals,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_VARS,
  exportCustomizationJson,
  LANG_LABELS,
  parseCustomizationJson,
  TEMPLATE_PLACEHOLDERS,
  type BotCustomization,
  type BotVariables,
} from '../shared/variables';

interface TabProps {
  customization: BotCustomization;
  onChange: (next: BotCustomization) => void;
  onFeedback?: (msg: { kind: 'ok' | 'error'; text: string }) => void;
}

const CASE_SHORT_LABEL: Record<CaseId, string> = {
  CPA: 'Saudação / vazio',
  PDE: 'Pedir 5 dados + país (/PDE)',
  PC: 'Pagou e não localizamos (/pc)',
  NOPURCHASE: 'Sem compra neste e-mail',
  NO_INTEREST: 'Sem interesse / carrinho abandonado',
  REM: 'Lembrete automático',
  N10: 'Achava que era grátis',
  PAY: 'Como pagar / inscrever-se',
  VUL: 'Sem dinheiro / vulnerável',
  JOB: 'Emprego / ganhar dinheiro',
  ABOUT: 'O que é a plataforma',
  APP: 'Tem aplicativo?',
  DURATION: 'Duração e horários',
  CERT: 'Certificado',
  LIVE: 'Aulas ao vivo',
  LANGS: 'Idiomas disponíveis',
  PRICE: 'Quanto custa',
  COUNTRY: 'Funciona no meu país',
  INFO: 'Dúvida livre (LLM)',
  ACCESS: 'Como acessar / entrar',
  LA: 'Reenviar link de acesso (/LA · botão do cartão)',
  RESET_CACHE: 'Limpar cache (/resetcache)',
  SCREENSHOT: 'Pedir print do erro (/pt)',
  INACTIVE_ACCOUNT: 'Conta cancelada / inativa',
  EXP: 'Explicação de cobranças',
  RENEW: 'Renovação / próxima cobrança',
  C3: 'Assinatura já cancelada',
  RFP: 'Reembolso fora do prazo',
  RBR: 'Reembolso de renovação',
  O1: 'Oferta grátis O1 (+Premium /OS+Premium)',
  O2: 'Oferta grátis O2 (+AI Pack /OS+AIPack)',
  O3: 'Oferta grátis O3 (Combo /Oferta1)',
  O4: 'Oferta grátis O4 (Completa /OS+Premium+AIPack)',
  O_PREMIUM: 'Manter Premium + AI Pack (/ofertapremium)',
  RS: 'Oferta de 60% (equivale ao /OS do PVendas)',
  ENC: 'Encerramento / agradecimento',
  HOW: 'Como funciona',
  METHODS: 'Formas de pagamento',
  CONTACT: 'WhatsApp / telefone',
  INVOICE: 'Nota fiscal',
  HELP: 'Como podemos ajudar',
  LANG_PLATFORM: 'Trocar idioma da plataforma',
  PAST_DUE: 'Pagamento em atraso',
  LINK_SENT: 'Link de cancelamento já enviado',
};

export function countCustomTemplates(c: BotCustomization): number {
  let count = 0;
  for (const byLang of Object.values(c.templates)) {
    if (!byLang) continue;
    for (const body of Object.values(byLang)) {
      if (body?.trim()) count++;
    }
  }
  return count;
}

/* =====================================================================
 * Aba 2: Variáveis e Links
 * ===================================================================== */

export function VariablesTab({ customization, onChange, onFeedback }: TabProps) {
  const vars = customization.vars;
  const setVar = <K extends keyof BotVariables>(key: K, value: BotVariables[K]) => {
    onChange({ ...customization, vars: { ...vars, [key]: value } });
  };
  const setStartLink = (lang: Lang, url: string) => {
    setVar('startLinks', { ...vars.startLinks, [lang]: url });
  };
  const setGreeting = (lang: Lang, text: string) => {
    setVar('greetings', { ...vars.greetings, [lang]: text });
  };

  const totalsEs = computeOfferTotals(vars, 'es');
  const totalsEn = computeOfferTotals(vars, 'en');

  return (
    <div className="stack">
      <div className="notice">
        Alterar uma variável aqui atualiza automaticamente <strong>todas</strong> as respostas, os links autorizados e os cálculos de prazo — sem precisar editar cada texto manualmente. Lembre-se de clicar em <strong>Salvar</strong> no fim da página.
      </div>

      <div className="card">
        <h2>Marca e Links Oficiais</h2>
        <div className="grid2">
          <div>
            <label htmlFor="var-brand">Nome da marca {'{BRAND}'}</label>
            <input id="var-brand" value={vars.brand} onChange={(e) => setVar('brand', e.target.value)} />
          </div>
          <div>
            <label htmlFor="var-auth">Link de login {'{AUTH_URL}'}</label>
            <input id="var-auth" value={vars.authUrl} onChange={(e) => setVar('authUrl', e.target.value)} />
          </div>
          <div>
            <label htmlFor="var-reset">Link limpar cache {'{RESET_CACHE_URL}'}</label>
            <input id="var-reset" value={vars.resetCacheUrl} onChange={(e) => setVar('resetCacheUrl', e.target.value)} />
          </div>
          <div>
            <label htmlFor="var-terms-sub">Termos de assinatura {'{TERMS_SUBSCRIPTION_URL}'}</label>
            <input id="var-terms-sub" value={vars.termsSubscriptionUrl} onChange={(e) => setVar('termsSubscriptionUrl', e.target.value)} />
          </div>
          <div>
            <label htmlFor="var-terms">Termos gerais {'{TERMS_URL}'}</label>
            <input id="var-terms" value={vars.termsUrl} onChange={(e) => setVar('termsUrl', e.target.value)} />
          </div>
        </div>
        <label htmlFor="var-extra-links">Links extras autorizados (um por linha, opcional)</label>
        <textarea
          id="var-extra-links"
          className="compact-textarea"
          value={vars.extraAllowedLinks.join('\n')}
          onChange={(e) =>
            setVar(
              'extraAllowedLinks',
              e.target.value
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            )
          }
          placeholder="https://educly.app/outra-pagina"
        />
        <div className="hint">Só links listados acima podem sair em respostas (proteção contra links incorretos).</div>
      </div>

      <div className="card">
        <h2>Links de Inscrição por Idioma ({'{START_LINK}'})</h2>
        <div className="hint">Usados exclusivamente no caso PAY (quando o cliente pede para pagar ou começar). Português não tem link por padrão (deixe vazio para manter PAY desativado em PT).</div>
        <div className="grid2">
          {LANGS.map((lang) => (
            <div key={lang}>
              <label htmlFor={`var-start-${lang}`}>{LANG_LABELS[lang]}</label>
              <input
                id={`var-start-${lang}`}
                value={vars.startLinks[lang]}
                placeholder={lang === 'pt' ? 'Sem link de inscrição (PAY desativado em PT)' : 'https://start.educly.app/...'}
                onChange={(e) => setStartLink(lang, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Prazos e Regras do Produto</h2>
        <div className="grid3">
          <div>
            <label htmlFor="var-path-days">Trilha principal (dias) {'{PATH_DAYS}'}</label>
            <input id="var-path-days" type="number" min={1} value={vars.pathDays} onChange={(e) => setVar('pathDays', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-daily-min">Minutos/dia {'{DAILY_MINUTES}'}</label>
            <input id="var-daily-min" type="number" min={1} value={vars.dailyMinutes} onChange={(e) => setVar('dailyMinutes', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-billing-days">Ciclo mensal (dias) {'{BILLING_CYCLE_DAYS}'}</label>
            <input id="var-billing-days" type="number" min={1} value={vars.billingCycleDays} onChange={(e) => setVar('billingCycleDays', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-guarantee">Garantia (dias) {'{GUARANTEE_DAYS}'}</label>
            <input id="var-guarantee" type="number" min={1} value={vars.guaranteeDays} onChange={(e) => setVar('guaranteeDays', Number(e.target.value))} />
            <div className="hint">O cálculo usa +1 dia de folga ({vars.guaranteeDays + 1} dias).</div>
          </div>
          <div>
            <label htmlFor="var-cancel-days">Validade link cancel. (dias) {'{CANCEL_LINK_DAYS}'}</label>
            <input id="var-cancel-days" type="number" min={1} value={vars.cancelLinkDays} onChange={(e) => setVar('cancelLinkDays', Number(e.target.value))} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Ofertas de Retenção (O1 / O2 / O3 / O4 / O_PREMIUM) e Oferta 60% (RS → /OS)</h2>
        <div className="hint">
          Totais calculados automaticamente → <strong>O1 (ES): US$ {totalsEs.o1}</strong> · <strong>O1 (demais): US$ {totalsEn.o1}</strong> ·{' '}
          <strong>O2: US$ {totalsEs.o2}</strong> · <strong>O3: US$ {totalsEs.o3}</strong> · <strong>O4: US$ {totalsEn.o4}</strong>
        </div>
        <div className="grid3">
          <div>
            <label htmlFor="var-offer-months">Meses grátis {'{OFFER_MONTHS}'}</label>
            <input id="var-offer-months" type="number" min={1} value={vars.offerMonths} onChange={(e) => setVar('offerMonths', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-access">Acesso completo (US$) {'{OFFER_ACCESS_PRICE}'}</label>
            <input id="var-offer-access" type="number" min={0} value={vars.offerAccessPrice} onChange={(e) => setVar('offerAccessPrice', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-prem-es">Premium ES (US$)</label>
            <input id="var-offer-prem-es" type="number" min={0} value={vars.offerPremiumPriceEs} onChange={(e) => setVar('offerPremiumPriceEs', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-prem-other">Premium EN/FR (US$)</label>
            <input id="var-offer-prem-other" type="number" min={0} value={vars.offerPremiumPriceOther} onChange={(e) => setVar('offerPremiumPriceOther', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-aipack">AI Pack (US$) {'{OFFER_AIPACK_PRICE}'}</label>
            <input id="var-offer-aipack" type="number" min={0} value={vars.offerAiPackPrice} onChange={(e) => setVar('offerAiPackPrice', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-cert-count">Qtd. Certificados {'{OFFER_CERT_COUNT}'}</label>
            <input id="var-offer-cert-count" type="number" min={1} value={vars.offerCertCount} onChange={(e) => setVar('offerCertCount', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-cert-price">Certificados (US$) {'{OFFER_CERT_PRICE}'}</label>
            <input id="var-offer-cert-price" type="number" min={0} value={vars.offerCertPrice} onChange={(e) => setVar('offerCertPrice', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-offer-ebook">E-book (US$) {'{OFFER_EBOOK_PRICE}'}</label>
            <input id="var-offer-ebook" type="number" min={0} value={vars.offerEbookPrice} onChange={(e) => setVar('offerEbookPrice', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-rs-pct">Reembolso RS (%) {'{RS_PERCENT}'}</label>
            <input id="var-rs-pct" type="number" min={1} max={99} value={vars.rsPercent} onChange={(e) => setVar('rsPercent', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-rs-min">Prazo banco mín. (dias) {'{RS_BANK_MIN}'}</label>
            <input id="var-rs-min" type="number" min={1} value={vars.rsBankDaysMin} onChange={(e) => setVar('rsBankDaysMin', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-rs-max">Prazo banco máx. (dias) {'{RS_BANK_MAX}'}</label>
            <input id="var-rs-max" type="number" min={1} value={vars.rsBankDaysMax} onChange={(e) => setVar('rsBankDaysMax', Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="var-rs-limit">Prazo banco teto estendido (dias) {'{RS_BANK_LIMIT}'}</label>
            <input id="var-rs-limit" type="number" min={1} value={vars.rsBankDaysLimit} onChange={(e) => setVar('rsBankDaysLimit', Number(e.target.value))} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Saudações por Idioma</h2>
        <div className="grid2">
          {LANGS.map((lang) => (
            <div key={lang}>
              <label htmlFor={`var-greet-${lang}`}>{LANG_LABELS[lang]}</label>
              <input id={`var-greet-${lang}`} value={vars.greetings[lang]} onChange={(e) => setGreeting(lang, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      <div className="row">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            onChange({ ...customization, vars: { ...DEFAULT_VARS, startLinks: { ...DEFAULT_VARS.startLinks }, greetings: { ...DEFAULT_VARS.greetings }, extraAllowedLinks: [] } });
            onFeedback?.({ kind: 'ok', text: 'Variáveis restauradas para o padrão (clique em Salvar para confirmar).' });
          }}
        >
          Restaurar variáveis padrão
        </button>
      </div>
    </div>
  );
}

/* =====================================================================
 * Aba 3: Banco de Respostas
 * ===================================================================== */

export function ResponsesTab({ customization, onChange }: TabProps) {
  const [lang, setLang] = useState<Lang>('es');
  const [caseId, setCaseId] = useState<CaseId>('CPA');
  const [search, setSearch] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const editableCases = useMemo(() => CASE_IDS.filter((id) => isEditableCase(id, lang)), [lang]);
  const activeCase = editableCases.includes(caseId) ? caseId : editableCases[0] ?? 'CPA';

  const filteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return editableCases;
    return editableCases.filter(
      (id) =>
        id.toLowerCase().includes(q) ||
        CASE_SHORT_LABEL[id].toLowerCase().includes(q) ||
        CASE_GUIDE[id].toLowerCase().includes(q),
    );
  }, [editableCases, search]);

  const defaultBody = getDefaultTemplateBody(activeCase, lang) ?? '';
  const customBody = customization.templates[activeCase]?.[lang];
  const isCustomized = Boolean(customBody && customBody.trim() !== '' && customBody.trim() !== defaultBody.trim());
  const editorValue = customBody ?? defaultBody;
  const isDisabled = customization.disabledCases.includes(activeCase);

  const setTemplateBody = (value: string) => {
    const nextTemplates = { ...customization.templates };
    const nextLangMap = { ...(nextTemplates[activeCase] ?? {}) };
    if (value.trim() === '' || value.trim() === defaultBody.trim()) {
      delete nextLangMap[lang];
    } else {
      nextLangMap[lang] = value;
    }
    if (Object.keys(nextLangMap).length === 0) delete nextTemplates[activeCase];
    else nextTemplates[activeCase] = nextLangMap;
    onChange({ ...customization, templates: nextTemplates });
  };

  const toggleCaseDisabled = () => {
    const next = isDisabled
      ? customization.disabledCases.filter((c) => c !== activeCase)
      : [...customization.disabledCases, activeCase];
    onChange({ ...customization, disabledCases: next });
  };

  const insertToken = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      setTemplateBody(`${editorValue}${token}`);
      return;
    }
    const start = el.selectionStart ?? editorValue.length;
    const end = el.selectionEnd ?? editorValue.length;
    const next = `${editorValue.slice(0, start)}${token}${editorValue.slice(end)}`;
    setTemplateBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const previewText = useMemo(() => previewCase(activeCase, lang, customization) ?? '', [activeCase, lang, customization]);
  const validationErrors = useMemo(
    () => (previewText ? validateCustomText(activeCase, lang, previewText, customization) : ['Texto vazio']),
    [activeCase, lang, previewText, customization],
  );

  return (
    <div className="stack">
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 220px' }}>
          <label htmlFor="resp-lang">Idioma</label>
          <select id="resp-lang" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {LANGS.map((l) => {
              const editedCount = CASE_IDS.filter((id) => Boolean(customization.templates[id]?.[l]?.trim())).length;
              return (
                <option key={l} value={l}>
                  {LANG_LABELS[l]}
                  {isFullLang(l) ? ' · completo' : ' · perguntas simples'}
                  {editedCount > 0 ? ` (${editedCount} edit.)` : ''}
                </option>
              );
            })}
          </select>
        </div>
        <div style={{ flex: '2 1 260px' }}>
          <label htmlFor="resp-search">Filtrar resposta (código ou assunto)</label>
          <input
            id="resp-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ex.: PAY, reembolso, certificado, acesso..."
          />
        </div>
      </div>

      <div className="responses-layout">
        <div className="case-list" role="listbox" aria-label="Lista de respostas">
          {filteredCases.map((id) => {
            const edited = Boolean(customization.templates[id]?.[lang]?.trim());
            const off = customization.disabledCases.includes(id);
            return (
              <button
                key={id}
                type="button"
                className={`case-item ${id === activeCase ? 'active' : ''}`}
                onClick={() => setCaseId(id)}
              >
                <div className="case-item-top">
                  <strong>{id}</strong>
                  <span className="case-badges">
                    {edited && <span className="badge edited">Editada</span>}
                    {off && <span className="badge off">Off</span>}
                  </span>
                </div>
                <div className="case-item-sub">{CASE_SHORT_LABEL[id]}</div>
              </button>
            );
          })}
          {filteredCases.length === 0 && <div className="hint" style={{ padding: 10 }}>Nenhuma resposta encontrada.</div>}
        </div>

        <div className="case-editor">
          <div className="editor-header">
            <div>
              <h2 style={{ margin: 0 }}>
                {activeCase} — {CASE_SHORT_LABEL[activeCase]} ({lang.toUpperCase()})
              </h2>
              <div className="hint">{CASE_GUIDE[activeCase]}</div>
            </div>
            <label className="check" style={{ margin: 0 }}>
              <input type="checkbox" checked={!isDisabled} onChange={toggleCaseDisabled} />
              Ativo
            </label>
          </div>

          <div className="chips-box">
            <div className="hint" style={{ marginBottom: 4 }}>Clique para inserir uma variável dinâmica no texto:</div>
            <div className="chips">
              {TEMPLATE_PLACEHOLDERS.map((p) => (
                <button key={p.token} type="button" className="chip" title={`${p.label} (ex.: ${p.example})`} onClick={() => insertToken(p.token)}>
                  {p.token}
                </button>
              ))}
            </div>
          </div>

          <label htmlFor="resp-body">
            Corpo da resposta (sem saudação — o robô adiciona <code>{customization.vars.greetings[lang]}</code> no topo e o PVendas assina no final)
          </label>
          <textarea
            id="resp-body"
            ref={textareaRef}
            value={editorValue}
            onChange={(e) => setTemplateBody(e.target.value)}
          />

          <div className="row">
            <button
              type="button"
              className="secondary"
              disabled={!isCustomized}
              onClick={() => setTemplateBody(defaultBody)}
            >
              Restaurar padrão deste texto
            </button>
          </div>

          <h2 style={{ marginTop: 14 }}>Pré-visualização final (como o cliente vai receber)</h2>
          <pre className="base">{previewText}</pre>

          {validationErrors.length === 0 ? (
            <div className="ok">✓ Passa em todas as travas de segurança (links, idioma, variáveis e regras).</div>
          ) : (
            <div className="error">
              <strong>Atenção — esta resposta seria barrada pelas travas:</strong>
              <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                {validationErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * Aba 4: Ativar / Desativar & Backup JSON
 * ===================================================================== */

export function BackupTab({ customization, onChange, onFeedback }: TabProps) {
  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleLang = (lang: Lang) => {
    const off = customization.disabledLangs.includes(lang);
    const disabledLangs = off ? customization.disabledLangs.filter((l) => l !== lang) : [...customization.disabledLangs, lang];
    onChange({ ...customization, disabledLangs });
  };

  const toggleCase = (id: CaseId) => {
    const off = customization.disabledCases.includes(id);
    const disabledCases = off ? customization.disabledCases.filter((c) => c !== id) : [...customization.disabledCases, id];
    onChange({ ...customization, disabledCases });
  };

  const downloadJson = () => {
    const json = exportCustomizationJson(customization);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `educly-personalizacao-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onFeedback?.({ kind: 'ok', text: 'Arquivo JSON exportado (sem chaves de API).' });
  };

  const applyImport = (raw: string) => {
    const res = parseCustomizationJson(raw);
    if (!res.ok) {
      onFeedback?.({ kind: 'error', text: res.error });
      return;
    }
    onChange(res.customization);
    setImportText('');
    onFeedback?.({ kind: 'ok', text: 'Personalização importada! Clique em "Salvar" para gravar.' });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    applyImport(await file.text());
  };

  return (
    <div className="stack">
      <div className="card">
        <h2>Idiomas Ativos</h2>
        <div className="hint">Desmarcar um idioma faz o robô encaminhar todos os tickets daquele idioma direto para a equipe.</div>
        <div className="grid3">
          {LANGS.map((lang) => (
            <label key={lang} className="check">
              <input type="checkbox" checked={!customization.disabledLangs.includes(lang)} onChange={() => toggleLang(lang)} />
              <span>{LANG_LABELS[lang]}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Casos Ativos</h2>
        <div className="hint">Desmarque qualquer caso que você queira pausar temporariamente (sem apagar o texto cadastrado).</div>
        <div className="grid2">
          {CASE_IDS.filter((id) => id !== 'INFO').map((id) => (
            <label key={id} className="check">
              <input type="checkbox" checked={!customization.disabledCases.includes(id)} onChange={() => toggleCase(id)} />
              <span>
                <strong>{id}</strong> — {CASE_SHORT_LABEL[id]}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Compartilhar com a Equipe (Exportar / Importar JSON)</h2>
        <div className="hint">
          Exporte suas variáveis, links e respostas personalizadas em um arquivo <code>.json</code> para aplicar em outros computadores em 1 clique. Chaves de API nunca são incluídas.
        </div>
        <div className="row">
          <button type="button" className="secondary" onClick={downloadJson}>
            Exportar JSON
          </button>
          <label className="file-btn">
            Importar arquivo .json
            <input type="file" accept="application/json,.json" onChange={(e) => void handleFile(e.target.files?.[0])} />
          </label>
        </div>

        <label htmlFor="import-json-text">Ou cole um JSON exportado aqui</label>
        <textarea
          id="import-json-text"
          className="compact-textarea"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder='{"schema":"educly-bot-customization-v1","customization":{...}}'
        />
        <div className="row">
          <button type="button" className="secondary" disabled={!importText.trim()} onClick={() => applyImport(importText)}>
            Aplicar JSON colado
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Restaurar Padrão de Fábrica</h2>
        <div className="hint">Volta todas as variáveis, links, respostas personalizadas e ativações ao padrão original (mantém suas chaves de API).</div>
        <div className="row">
          {confirmReset ? (
            <>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  onChange(DEFAULT_CUSTOMIZATION);
                  setConfirmReset(false);
                  onFeedback?.({ kind: 'ok', text: 'Tudo restaurado ao padrão (clique em Salvar para confirmar).' });
                }}
              >
                Confirmar restauração
              </button>
              <button type="button" className="secondary" onClick={() => setConfirmReset(false)}>
                Cancelar
              </button>
            </>
          ) : (
            <button type="button" className="danger" onClick={() => setConfirmReset(true)}>
              Restaurar tudo para o padrão
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
