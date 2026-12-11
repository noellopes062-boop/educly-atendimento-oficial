import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Options from '../src/options/Options';
import { getDefaultTemplateBody, previewCase, renderCase } from '../src/shared/cases';
import { computeFacts } from '../src/shared/facts';
import { buildProductFacts } from '../src/shared/knowledge';
import { evaluate, validateCustomText } from '../src/shared/policy';
import { KEYS, withDefaults } from '../src/shared/storage';
import { triage } from '../src/shared/triage';
import type { Settings } from '../src/shared/types';
import {
  computeOfferTotals,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_VARS,
  exportCustomizationJson,
  normalizeCustomization,
  parseCustomizationJson,
  type BotCustomization,
} from '../src/shared/variables';
import { loaded, NOW, snap } from './helpers';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const flush = () => new Promise((r) => setTimeout(r, 20));

function setInputValue(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string): void {
  const proto =
    el instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

describe('variáveis centralizadas e personalização', () => {
  it('atualiza links, valores das ofertas e totais automáticos em todas as respostas sem editar textos', () => {
    const custom: BotCustomization = normalizeCustomization({
      vars: {
        ...DEFAULT_VARS,
        brand: 'EDUCLY PRO',
        authUrl: 'https://app.educly.app/login',
        pathDays: 35,
        dailyMinutes: 20,
        guaranteeDays: 21,
        cancelLinkDays: 10,
        offerMonths: 4,
        offerAccessPrice: 100,
        offerPremiumPriceEs: 35,
        offerPremiumPriceOther: 45,
        offerAiPackPrice: 40,
        offerCertCount: 15,
        offerCertPrice: 210,
        offerEbookPrice: 95,
        rsPercent: 50,
        rsBankDaysMin: 7,
        rsBankDaysMax: 12,
        startLinks: { ...DEFAULT_VARS.startLinks, es: 'https://start.educly.app/esp-campanha-nova' },
        greetings: { ...DEFAULT_VARS.greetings, es: '¡Hola, equipo!' },
      },
    });

    expect(computeOfferTotals(custom.vars, 'es')).toEqual({ premium: 35, o1: 440, o2: 445, o3: 405, o4: 480 });
    expect(computeOfferTotals(custom.vars, 'en')).toEqual({ premium: 45, o1: 450, o2: 445, o3: 405, o4: 490 });

    const payEs = renderCase('PAY', 'es', snap('Quiero pagar'), NOW, undefined, custom)!;
    expect(payEs).toContain('¡Hola, equipo!');
    expect(payEs).toContain('EDUCLY PRO');
    expect(payEs).toContain('https://start.educly.app/esp-campanha-nova');
    expect(evaluate({ language: 'es', case_id: 'PAY', source: 'template', summary: '', reason: '', response: payEs }, snap('Quiero pagar y empezar'), { allowAccountReplies: true, customization: custom }, NOW).blocked).toBe(false);

    const o1Es = renderCase('O1', 'es', snap('Quiero reembolso', { panel: loaded() }), NOW, undefined, custom)!;
    expect(o1Es).toContain('4 meses');
    expect(o1Es).toContain('US$ 100');
    expect(o1Es).toContain('US$ 35');
    expect(o1Es).toContain('15 Certificados');
    expect(o1Es).toContain('Valor total: US$ 440');

    const rsEn = renderCase('RS', 'en', snap('No thanks', { t: { language: 'en' }, panel: loaded() }), NOW, undefined, custom)!;
    expect(rsEn).toContain('50% refund');
    expect(rsEn).toContain('7 to 12 business days');

    const durJa = renderCase('DURATION', 'ja', snap('何日間ですか？', { t: { language: 'ja' } }), NOW, undefined, custom)!;
    expect(durJa).toContain('35日間');
    expect(durJa).toContain('20分');

    const accessIt = renderCase('ACCESS', 'it', snap('Come entro?', { t: { language: 'it', email: 'luca@example.org' }, panel: loaded({ accountEmail: 'luca@example.org' }) }), NOW, undefined, custom)!;
    expect(accessIt).toContain('https://app.educly.app/login');
    expect(accessIt).toContain('luca@example.org');

    const purchasePanel = loaded({ firstPurchase: '02/11/2026', payments: [{ product: 'Educly.app Suscripcion', date: '02/11/2026', amount: '29.90', currency: 'USD' }] });
    expect(computeFacts(purchasePanel, NOW, 14).withinGuarantee).toBe(false); // 21 > 14 + 1
    const facts = computeFacts(purchasePanel, NOW, 21);
    expect(facts.daysSinceFirstPurchase).toBe(21);
    expect(facts.withinGuarantee).toBe(true); // 21 <= 21 + 1

    const productFacts = buildProductFacts(custom.vars);
    expect(productFacts).toContain('EDUCLY PRO');
    expect(productFacts).toContain('https://app.educly.app/login');
    expect(productFacts).toContain('35 dias');
  });

  it('permite sobrescrever respostas cadastradas com placeholders e continua protegendo pelas travas', () => {
    const custom: BotCustomization = normalizeCustomization({
      vars: {
        ...DEFAULT_VARS,
        extraAllowedLinks: ['https://educly.app/faq'],
      },
      templates: {
        ABOUT: {
          es: '{BRAND} es nuestra escuela práctica de IA. Más detalles en https://educly.app/faq ({PATH_DAYS} días).',
        },
        DURATION: {
          es: 'El curso dura {VAR_INEXISTENTE} días.',
        },
      },
    });

    const okSnap = snap('¿Qué es esto?');
    const aboutText = renderCase('ABOUT', 'es', okSnap, NOW, undefined, custom)!;
    expect(aboutText).toContain('https://educly.app/faq');
    expect(aboutText).toContain('28 días');
    expect(
      evaluate({ language: 'es', case_id: 'ABOUT', source: 'template', summary: '', reason: '', response: aboutText }, okSnap, { allowAccountReplies: true, customization: custom }, NOW).blocked,
    ).toBe(false);

    // placeholder quebrado é barrado na trava e na validação ao vivo
    const badText = renderCase('DURATION', 'es', okSnap, NOW, undefined, custom)!;
    const dec = evaluate({ language: 'es', case_id: 'DURATION', source: 'template', summary: '', reason: '', response: badText }, okSnap, { allowAccountReplies: true, customization: custom }, NOW);
    expect(dec.blocked).toBe(true);
    expect(dec.reasons.join(' ')).toMatch(/variável não substituída/i);
    expect(validateCustomText('DURATION', 'es', badText, custom).join(' ')).toMatch(/Variável não reconhecida/);

    // link de inscrição usado fora do PAY continua bloqueado
    const wrongStart = previewCase('ABOUT', 'es', normalizeCustomization({ templates: { ABOUT: { es: 'Mira aquí: {START_LINK}' } } }))!;
    expect(validateCustomText('ABOUT', 'es', wrongStart, DEFAULT_CUSTOMIZATION).join(' ')).toMatch(/só é permitido no caso PAY/);

    // link não autorizado continua bloqueado
    expect(validateCustomText('ABOUT', 'es', '¡Hola! Mira https://evil.example/oferta', DEFAULT_CUSTOMIZATION).join(' ')).toMatch(/Link fora da lista/);

    // despedida continua bloqueada
    expect(validateCustomText('ABOUT', 'es', '¡Hola!\n\nTexto normal.\n\nCordialmente,\nEquipe', DEFAULT_CUSTOMIZATION).join(' ')).toMatch(/despedida/);
  });

  it('disabledCases e disabledLangs encaminham direto para a equipe na triagem', () => {
    const disableDe = normalizeCustomization({ disabledLangs: ['de'] });
    expect(triage(snap('Hallo, was ist Educly?', { t: { language: 'de' } }), NOW, disableDe)).toMatchObject({
      outcome: 'operator',
      reason: expect.stringMatching(/Idioma desativado/),
    });

    const disableCpa = normalizeCustomization({ disabledCases: ['CPA'] });
    expect(triage(snap('Hola', { t: { subject: 'Hola' } }), NOW, disableCpa)).toMatchObject({
      outcome: 'operator',
      reason: expect.stringMatching(/desativado/),
    });

    const disablePay = normalizeCustomization({ disabledCases: ['PAY'] });
    const tri = triage(snap('¿Cómo puedo pagar?'), NOW, disablePay);
    expect(tri.outcome).toBe('ai');
    expect(tri.allowed).not.toContain('PAY');
  });

  it('exporta e importa personalização em JSON sem vazar chaves e rejeita JSON corrompido', () => {
    const custom = normalizeCustomization({
      vars: { ...DEFAULT_VARS, brand: 'EDUCLY LAB', pathDays: 21 },
      templates: { CPA: { es: 'Gracias por escribir a {BRAND}.' } },
      disabledCases: ['INVOICE'],
      disabledLangs: ['th'],
    });
    const json = exportCustomizationJson(custom);
    expect(json).toContain('educly-bot-customization-v1');
    expect(json).not.toContain('apiKey');
    const parsed = parseCustomizationJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.customization).toEqual(custom);
    }

    expect(parseCustomizationJson('{invalido').ok).toBe(false);
    expect(parseCustomizationJson('{"foo":"bar"}').ok).toBe(false);
  });

  it('storage withDefaults preenche customization automaticamente em configurações antigas', () => {
    const s = withDefaults({ provider: 'jev', apiKeys: { jev: 'k' } });
    expect(s.customization.vars.brand).toBe('EDUCLY');
    expect(s.customization.vars.startLinks.ja).toBe('https://start.educly.app/jap-sm-controle-27-11');
    expect(getDefaultTemplateBody('PAY', 'ja')).toContain('{START_LINK}');
  });
});

describe('Opções — abas de personalização (UI)', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  let mock: ChromeMockHandle;

  const mount = async () => {
    root = createRoot(container);
    await act(async () => {
      root!.render(<Options />);
      await flush();
    });
  };
  const button = (text: string) => Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.trim().startsWith(text));
  const click = async (text: string) => {
    await act(async () => {
      button(text)!.click();
      await flush();
    });
  };
  const input = async (sel: string, value: string) => {
    await act(async () => {
      setInputValue(container.querySelector<HTMLInputElement>(sel)!, value);
      await flush();
    });
  };

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root!.unmount();
      });
      root = null;
    }
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('edita variável, edita resposta com preview e validação ao vivo, salva e importa JSON', async () => {
    mock = installChromeMock({
      [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'sk-test' }, status: 'deactivated', mode: 'auto_queue' },
    });
    await mount();

    // 1. Aba Variáveis e Links
    await click('Variáveis e Links');
    await input('#var-start-es', 'https://start.educly.app/esp-nova-turma');
    await input('#var-offer-prem-es', '35');
    expect(container.textContent).toContain('O1 (ES): US$ 416');

    // 2. Aba Banco de Respostas
    await click('Banco de Respostas');
    await click('PAY');
    expect(container.textContent).toContain('https://start.educly.app/esp-nova-turma');
    expect(container.textContent).toContain('Passa em todas as travas');

    await input('#resp-body', 'Nuevo texto oficial para {BRAND}:\n\n{START_LINK}');
    expect(container.textContent).toContain('Nuevo texto oficial para EDUCLY:');
    expect(container.textContent).toContain('https://start.educly.app/esp-nova-turma');

    // Salva e confere no storage
    await click('Salvar');
    const saved = mock.store[KEYS.settings] as Settings;
    expect(saved.customization.vars.startLinks.es).toBe('https://start.educly.app/esp-nova-turma');
    expect(saved.customization.vars.offerPremiumPriceEs).toBe(35);
    expect(saved.customization.templates.PAY?.es).toContain('Nuevo texto oficial para {BRAND}');

    // 3. Aba Ativar / Backup (importar JSON colado)
    await click('Ativar / Backup');
    const payload = exportCustomizationJson(
      normalizeCustomization({
        vars: { ...DEFAULT_VARS, brand: 'EDUCLY IMPORT' },
        disabledLangs: ['ko'],
      }),
    );
    await input('#import-json-text', payload);
    await click('Aplicar JSON colado');
    await click('Salvar');

    const imported = mock.store[KEYS.settings] as Settings;
    expect(imported.customization.vars.brand).toBe('EDUCLY IMPORT');
    expect(imported.customization.disabledLangs).toEqual(['ko']);
  });
});
