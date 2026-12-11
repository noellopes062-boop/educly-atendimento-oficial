import type { CaseId } from './cases';
import type { Lang } from './triage';

/**
 * Variáveis centralizadas e camada de personalização do bot.
 *
 * Mudar um valor aqui (ou na tela de Opções → Variáveis e Links) atualiza automaticamente
 * todos os textos, links permitidos, cálculo de garantia e validade de link de cancelamento.
 */

export const LANG_LABELS: Record<Lang, string> = {
  es: 'Espanhol (es)',
  en: 'Inglês (en)',
  fr: 'Francês (fr)',
  pt: 'Português (pt)',
  hi: 'Hindi (hi)',
  it: 'Italiano (it)',
  ja: 'Japonês (ja)',
  pl: 'Polonês (pl)',
  th: 'Tailandês (th)',
  ko: 'Coreano (ko)',
  de: 'Alemão (de)',
};

export interface BotVariables {
  /** Nome da marca exibido nas respostas (ex.: EDUCLY). */
  brand: string;
  /** URL de login/acesso à plataforma. */
  authUrl: string;
  /** URL para limpar cache quando a plataforma não carrega. */
  resetCacheUrl: string;
  /** URL dos termos de assinatura. */
  termsSubscriptionUrl: string;
  /** URL dos termos gerais. */
  termsUrl: string;
  /** Links oficiais de inscrição por idioma (usados exclusivamente no caso PAY). */
  startLinks: Record<Lang, string>;
  /** Links extras autorizados pelo gestor para uso em respostas personalizadas. */
  extraAllowedLinks: string[];
  /** Saudação inicial de cada idioma. */
  greetings: Record<Lang, string>;
  /** Duração em dias da trilha principal (padrão: 28). */
  pathDays: number;
  /** Tempo médio diário das aulas em minutos (padrão: 15). */
  dailyMinutes: number;
  /** Ciclo da assinatura mensal em dias (padrão: 30). */
  billingCycleDays: number;
  /** Prazo oficial de garantia em dias (padrão: 14; o cálculo de conta soma +1 dia de folga). */
  guaranteeDays: number;
  /** Validade em dias do link de cancelamento (padrão: 7). */
  cancelLinkDays: number;
  /** Meses grátis nas ofertas de retenção O1/O2/O3 (padrão: 3). */
  offerMonths: number;
  /** Valor de referência dos meses de acesso completo em US$ (padrão: 87). */
  offerAccessPrice: number;
  /** Valor de referência do EDUCLY Premium em US$ para espanhol (padrão: 39, alinhado ao /OS+Premium do PVendas). */
  offerPremiumPriceEs: number;
  /** Valor de referência do EDUCLY Premium em US$ para inglês/francês (padrão: 39). */
  offerPremiumPriceOther: number;
  /** Valor de referência do AI Pack em US$ (padrão: 29). */
  offerAiPackPrice: number;
  /** Quantidade de certificados nas ofertas O1/O2/O3 (padrão: 12). */
  offerCertCount: number;
  /** Valor de referência dos certificados em US$ (padrão: 204). */
  offerCertPrice: number;
  /** Valor de referência do e-book exclusivo em US$ (padrão: 90). */
  offerEbookPrice: number;
  /** Percentual da oferta de reembolso parcial RS (padrão: 60). */
  rsPercent: number;
  /** Prazo mínimo em dias úteis no banco para a oferta RS (padrão: 10). */
  rsBankDaysMin: number;
  /** Prazo máximo em dias úteis no banco para a oferta RS (padrão: 15). */
  rsBankDaysMax: number;
  /** Teto máximo estendido em dias corridos no banco para a oferta RS (padrão: 30). */
  rsBankDaysLimit: number;
}

export type CustomTemplateMap = Partial<Record<CaseId, Partial<Record<Lang, string>>>>;

export interface BotCustomization {
  /** Variáveis globais (links, prazos, valores de ofertas e saudações). */
  vars: BotVariables;
  /** Respostas personalizadas por caso e idioma (corpo sem saudação; parágrafos separados por linha em branco). */
  templates: CustomTemplateMap;
  /** Casos desligados pelo operador (vão direto para a equipe). */
  disabledCases: CaseId[];
  /** Idiomas desligados pelo operador (vão direto para a equipe). */
  disabledLangs: Lang[];
}

export const DEFAULT_VARS: BotVariables = {
  brand: 'EDUCLY',
  authUrl: 'https://educly.app/auth',
  resetCacheUrl: 'https://educly.app/reset-cache',
  termsSubscriptionUrl: 'https://educly.app/termos-assinatura',
  termsUrl: 'https://educly.app/termos',
  startLinks: {
    es: 'https://start.educly.app/esp-sm-controle-27-11',
    en: 'https://start.educly.app/ing-sm-controle-27-11',
    fr: 'https://start.educly.app/fra-sm-controle-27-11',
    pt: '',
    hi: 'https://start.educly.app/hin-sm-controle-27-11',
    it: 'https://start.educly.app/ita-sm-controle-27-11',
    ja: 'https://start.educly.app/jap-sm-controle-27-11',
    pl: 'https://start.educly.app/pol-sm-controle-09-12',
    th: 'https://start.educly.app/tha-sm-controle-09-12',
    ko: 'https://start.educly.app/kor-sm-controle-09-12',
    de: 'https://start.educly.app/ale-sm-controle-09-12',
  },
  extraAllowedLinks: [],
  greetings: {
    es: '¡Hola! 😊',
    en: 'Hi! 😊',
    fr: 'Bonjour ! 😊',
    pt: 'Olá! 😊',
    hi: 'नमस्ते! 😊',
    it: 'Ciao! 😊',
    ja: 'こんにちは！😊',
    pl: 'Cześć! 😊',
    th: 'สวัสดีค่ะ! 😊',
    ko: '안녕하세요! 😊',
    de: 'Hallo! 😊',
  },
  pathDays: 28,
  dailyMinutes: 15,
  billingCycleDays: 30,
  guaranteeDays: 14,
  cancelLinkDays: 7,
  offerMonths: 3,
  offerAccessPrice: 87,
  offerPremiumPriceEs: 39,
  offerPremiumPriceOther: 39,
  offerAiPackPrice: 29,
  offerCertCount: 12,
  offerCertPrice: 204,
  offerEbookPrice: 90,
  rsPercent: 60,
  rsBankDaysMin: 10,
  rsBankDaysMax: 15,
  rsBankDaysLimit: 30,
};

export const DEFAULT_CUSTOMIZATION: BotCustomization = {
  vars: DEFAULT_VARS,
  templates: {},
  disabledCases: [],
  disabledLangs: [],
};

export interface PlaceholderInfo {
  token: string;
  label: string;
  example: string;
}

/** Lista de placeholders disponíveis para usar em qualquer resposta cadastrada. */
export const TEMPLATE_PLACEHOLDERS: readonly PlaceholderInfo[] = [
  { token: '{BRAND}', label: 'Nome da marca', example: 'EDUCLY' },
  { token: '{AUTH_URL}', label: 'Link de acesso/login', example: 'https://educly.app/auth' },
  { token: '{RESET_CACHE_URL}', label: 'Link limpar cache', example: 'https://educly.app/reset-cache' },
  { token: '{START_LINK}', label: 'Link de inscrição do idioma (só PAY)', example: 'https://start.educly.app/...' },
  { token: '{TERMS_LINKS}', label: 'Links dos termos (2 linhas)', example: 'termos-assinatura + termos' },
  { token: '{EMAIL}', label: 'E-mail do cliente (em ACCESS)', example: 'cliente@exemplo.com' },
  { token: '{PATH_DAYS}', label: 'Dias da trilha principal', example: '28' },
  { token: '{DAILY_MINUTES}', label: 'Minutos por dia', example: '15' },
  { token: '{BILLING_CYCLE_DAYS}', label: 'Ciclo mensal (dias)', example: '30' },
  { token: '{GUARANTEE_DAYS}', label: 'Prazo de garantia (dias)', example: '14' },
  { token: '{CANCEL_LINK_DAYS}', label: 'Validade do link de cancelamento (dias)', example: '7' },
  { token: '{OFFER_MONTHS}', label: 'Meses grátis (O1/O2/O3)', example: '3' },
  { token: '{OFFER_ACCESS_PRICE}', label: 'Valor acesso completo (US$)', example: '87' },
  { token: '{OFFER_PREMIUM_PRICE}', label: 'Valor Premium do idioma (US$)', example: '39' },
  { token: '{OFFER_AIPACK_PRICE}', label: 'Valor AI Pack (US$)', example: '29' },
  { token: '{OFFER_CERT_COUNT}', label: 'Qtd. certificados', example: '12' },
  { token: '{OFFER_CERT_PRICE}', label: 'Valor certificados (US$)', example: '204' },
  { token: '{OFFER_EBOOK_PRICE}', label: 'Valor e-book (US$)', example: '90' },
  { token: '{OFFER_O1_TOTAL}', label: 'Total automático O1 (US$)', example: '420' },
  { token: '{OFFER_O2_TOTAL}', label: 'Total automático O2 (US$)', example: '410' },
  { token: '{OFFER_O3_TOTAL}', label: 'Total automático O3 (US$)', example: '381' },
  { token: '{OFFER_O4_TOTAL}', label: 'Total automático O4 (US$)', example: '449' },
  { token: '{RS_PERCENT}', label: 'Percentual oferta RS (%)', example: '60' },
  { token: '{RS_BANK_MIN}', label: 'Prazo banco mínimo RS (dias)', example: '10' },
  { token: '{RS_BANK_MAX}', label: 'Prazo banco máximo RS (dias)', example: '15' },
  { token: '{RS_BANK_LIMIT}', label: 'Prazo banco teto estendido RS (dias)', example: '30' },
];

const ALL_LANGS = Object.keys(DEFAULT_VARS.startLinks) as Lang[];

const cleanUrl = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().replace(/\/+$/, '');
  return /^https?:\/\/\S+$/i.test(trimmed) ? trimmed : fallback;
};

const cleanOptionalUrl = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().replace(/\/+$/, '');
  if (!trimmed) return fallback === '' ? '' : fallback;
  return /^https?:\/\/\S+$/i.test(trimmed) ? trimmed : fallback;
};

const cleanString = (value: unknown, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed || fallback;
};

const cleanNumber = (value: unknown, fallback: number, min: number, max: number): number => {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
};

/** Mescla e valida variáveis parciais contra DEFAULT_VARS. */
export function normalizeVars(raw?: Partial<BotVariables> | null): BotVariables {
  const input = raw ?? {};
  const startLinks = { ...DEFAULT_VARS.startLinks };
  if (input.startLinks && typeof input.startLinks === 'object') {
    for (const lang of ALL_LANGS) {
      startLinks[lang] = cleanOptionalUrl(input.startLinks[lang], DEFAULT_VARS.startLinks[lang]);
    }
  }
  const greetings = { ...DEFAULT_VARS.greetings };
  if (input.greetings && typeof input.greetings === 'object') {
    for (const lang of ALL_LANGS) {
      greetings[lang] = cleanString(input.greetings[lang], DEFAULT_VARS.greetings[lang]);
    }
  }
  const extraAllowedLinks = Array.isArray(input.extraAllowedLinks)
    ? Array.from(
        new Set(
          input.extraAllowedLinks
            .map((u) => (typeof u === 'string' ? u.trim().replace(/\/+$/, '') : ''))
            .filter((u) => /^https?:\/\/\S+$/i.test(u)),
        ),
      )
    : [];

  const rsBankDaysMin = cleanNumber(input.rsBankDaysMin, DEFAULT_VARS.rsBankDaysMin, 1, 60);
  const rsBankDaysMax = Math.max(rsBankDaysMin, cleanNumber(input.rsBankDaysMax, DEFAULT_VARS.rsBankDaysMax, 1, 90));
  const rsBankDaysLimit = Math.max(rsBankDaysMax, cleanNumber(input.rsBankDaysLimit, DEFAULT_VARS.rsBankDaysLimit, 1, 120));

  return {
    brand: cleanString(input.brand, DEFAULT_VARS.brand),
    authUrl: cleanUrl(input.authUrl, DEFAULT_VARS.authUrl),
    resetCacheUrl: cleanUrl(input.resetCacheUrl, DEFAULT_VARS.resetCacheUrl),
    termsSubscriptionUrl: cleanUrl(input.termsSubscriptionUrl, DEFAULT_VARS.termsSubscriptionUrl),
    termsUrl: cleanUrl(input.termsUrl, DEFAULT_VARS.termsUrl),
    startLinks,
    extraAllowedLinks,
    greetings,
    pathDays: cleanNumber(input.pathDays, DEFAULT_VARS.pathDays, 1, 365),
    dailyMinutes: cleanNumber(input.dailyMinutes, DEFAULT_VARS.dailyMinutes, 1, 240),
    billingCycleDays: cleanNumber(input.billingCycleDays, DEFAULT_VARS.billingCycleDays, 1, 365),
    guaranteeDays: cleanNumber(input.guaranteeDays, DEFAULT_VARS.guaranteeDays, 1, 180),
    cancelLinkDays: cleanNumber(input.cancelLinkDays, DEFAULT_VARS.cancelLinkDays, 1, 90),
    offerMonths: cleanNumber(input.offerMonths, DEFAULT_VARS.offerMonths, 1, 24),
    offerAccessPrice: cleanNumber(input.offerAccessPrice, DEFAULT_VARS.offerAccessPrice, 0, 10000),
    offerPremiumPriceEs: cleanNumber(input.offerPremiumPriceEs, DEFAULT_VARS.offerPremiumPriceEs, 0, 10000),
    offerPremiumPriceOther: cleanNumber(input.offerPremiumPriceOther, DEFAULT_VARS.offerPremiumPriceOther, 0, 10000),
    offerAiPackPrice: cleanNumber(input.offerAiPackPrice, DEFAULT_VARS.offerAiPackPrice, 0, 10000),
    offerCertCount: cleanNumber(input.offerCertCount, DEFAULT_VARS.offerCertCount, 1, 100),
    offerCertPrice: cleanNumber(input.offerCertPrice, DEFAULT_VARS.offerCertPrice, 0, 10000),
    offerEbookPrice: cleanNumber(input.offerEbookPrice, DEFAULT_VARS.offerEbookPrice, 0, 10000),
    rsPercent: cleanNumber(input.rsPercent, DEFAULT_VARS.rsPercent, 1, 99),
    rsBankDaysMin,
    rsBankDaysMax,
    rsBankDaysLimit,
  };
}

/** Mescla e sanitiza o objeto completo de personalização. */
export function normalizeCustomization(raw?: Partial<BotCustomization> | null): BotCustomization {
  const input = raw ?? {};
  const vars = normalizeVars(input.vars);
  const templates: CustomTemplateMap = {};
  if (input.templates && typeof input.templates === 'object') {
    for (const [caseId, byLang] of Object.entries(input.templates)) {
      if (!byLang || typeof byLang !== 'object') continue;
      const cleanByLang: Partial<Record<Lang, string>> = {};
      for (const [lang, body] of Object.entries(byLang)) {
        if (!ALL_LANGS.includes(lang as Lang) || typeof body !== 'string') continue;
        const normalized = body.replace(/\r\n/g, '\n').trim();
        if (normalized) cleanByLang[lang as Lang] = normalized;
      }
      if (Object.keys(cleanByLang).length > 0) templates[caseId as CaseId] = cleanByLang;
    }
  }
  const disabledCases = Array.isArray(input.disabledCases)
    ? (Array.from(new Set(input.disabledCases.filter((c): c is CaseId => typeof c === 'string' && c.trim().length > 0))) as CaseId[])
    : [];
  const disabledLangs = Array.isArray(input.disabledLangs)
    ? (Array.from(new Set(input.disabledLangs.filter((l): l is Lang => ALL_LANGS.includes(l as Lang)))) as Lang[])
    : [];
  return { vars, templates, disabledCases, disabledLangs };
}

/** Calcula os totais das ofertas O1/O2/O3/O4 a partir das variáveis. */
export function computeOfferTotals(vars: BotVariables, lang: Lang): { premium: number; o1: number; o2: number; o3: number; o4: number } {
  const premium = lang === 'es' ? vars.offerPremiumPriceEs : vars.offerPremiumPriceOther;
  const base = vars.offerAccessPrice + vars.offerCertPrice + vars.offerEbookPrice;
  return {
    premium,
    o1: base + premium,
    o2: base + vars.offerAiPackPrice,
    o3: base,
    o4: base + premium + vars.offerAiPackPrice,
  };
}

/** Mapa completo de placeholders resolvidos para um idioma específico. */
export function templateVarMap(vars: BotVariables, lang: Lang, extra?: Record<string, string>): Record<string, string> {
  const totals = computeOfferTotals(vars, lang);
  const termsLinks = [vars.termsSubscriptionUrl, vars.termsUrl].filter(Boolean).join('\n');
  return {
    BRAND: vars.brand,
    AUTH_URL: vars.authUrl,
    RESET_CACHE_URL: vars.resetCacheUrl,
    TERMS_SUBSCRIPTION_URL: vars.termsSubscriptionUrl,
    TERMS_URL: vars.termsUrl,
    TERMS_LINKS: termsLinks,
    START_LINK: vars.startLinks[lang] ?? DEFAULT_VARS.startLinks[lang],
    GREETING: vars.greetings[lang] ?? DEFAULT_VARS.greetings[lang],
    PATH_DAYS: String(vars.pathDays),
    DAILY_MINUTES: String(vars.dailyMinutes),
    BILLING_CYCLE_DAYS: String(vars.billingCycleDays),
    GUARANTEE_DAYS: String(vars.guaranteeDays),
    CANCEL_LINK_DAYS: String(vars.cancelLinkDays),
    OFFER_MONTHS: String(vars.offerMonths),
    OFFER_ACCESS_PRICE: String(vars.offerAccessPrice),
    OFFER_PREMIUM_PRICE: String(totals.premium),
    OFFER_AIPACK_PRICE: String(vars.offerAiPackPrice),
    OFFER_CERT_COUNT: String(vars.offerCertCount),
    OFFER_CERT_PRICE: String(vars.offerCertPrice),
    OFFER_EBOOK_PRICE: String(vars.offerEbookPrice),
    OFFER_O1_TOTAL: String(totals.o1),
    OFFER_O2_TOTAL: String(totals.o2),
    OFFER_O3_TOTAL: String(totals.o3),
    OFFER_O4_TOTAL: String(totals.o4),
    RS_PERCENT: String(vars.rsPercent),
    RS_BANK_MIN: String(vars.rsBankDaysMin),
    RS_BANK_MAX: String(vars.rsBankDaysMax),
    RS_BANK_LIMIT: String(vars.rsBankDaysLimit),
    ...extra,
  };
}

/** Substitui todos os placeholders {VAR} reconhecidos em um texto. Placeholders desconhecidos ficam intactos para a trava bloquear. */
export function interpolateTemplate(text: string, vars: BotVariables, lang: Lang, extra?: Record<string, string>): string {
  const map = templateVarMap(vars, lang, extra);
  return text.replace(/\{([A-Z0-9_]+)\}/g, (match, key: string) => (Object.prototype.hasOwnProperty.call(map, key) ? map[key] : match));
}

/** Lista todos os links autorizados para este conjunto de variáveis. */
export function allowedLinksFor(vars: BotVariables = DEFAULT_VARS): string[] {
  return Array.from(
    new Set(
      [
        vars.authUrl,
        vars.resetCacheUrl,
        vars.termsSubscriptionUrl,
        vars.termsUrl,
        ...Object.values(vars.startLinks),
        ...vars.extraAllowedLinks,
      ].filter((u) => Boolean(u && u.trim())),
    ),
  );
}

/** Indica se uma URL é um dos links de inscrição (START_LINK) ativos. */
export function isStartLinkFor(url: string, vars: BotVariables = DEFAULT_VARS): boolean {
  return Object.values(vars.startLinks).some((link) => Boolean(link && link.trim()) && (link.includes(url) || url.includes(link)));
}

/** Exporta apenas variáveis, respostas e chaves de ativação (nunca inclui chaves de API). */
export function exportCustomizationJson(customization: BotCustomization): string {
  const payload = {
    schema: 'educly-bot-customization-v1',
    exportedAt: new Date().toISOString(),
    customization: normalizeCustomization(customization),
  };
  return JSON.stringify(payload, null, 2);
}

/** Lê e valida um JSON exportado pelo botão Exportar (ou um objeto BotCustomization direto). */
export function parseCustomizationJson(raw: string): { ok: true; customization: BotCustomization } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Arquivo JSON inválido (erro de sintaxe).' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'O JSON precisa ser um objeto de configuração válido.' };
  }
  const obj = parsed as Record<string, unknown>;
  const inner =
    obj.customization && typeof obj.customization === 'object' && !Array.isArray(obj.customization)
      ? (obj.customization as Partial<BotCustomization>)
      : 'vars' in obj || 'templates' in obj || 'disabledCases' in obj || 'disabledLangs' in obj
        ? (obj as Partial<BotCustomization>)
        : null;
  if (!inner) {
    return { ok: false, error: 'Formato não reconhecido. Use um arquivo exportado pela aba Backup/Personalização.' };
  }
  return { ok: true, customization: normalizeCustomization(inner) };
}
