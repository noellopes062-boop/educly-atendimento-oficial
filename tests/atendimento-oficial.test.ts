import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sendCancelLink } from '../src/content/panel';
import { readScreen } from '../src/content/reader';
import { renderCase, type CaseId } from '../src/shared/cases';
import { evaluate, guessLanguage } from '../src/shared/policy';
import type { FullLang } from '../src/shared/triage';
import type { ConversationSnapshot } from '../src/shared/types';
import confirmMain from '../public/confirm-main.js?raw';
import { triage } from '../src/shared/triage';
import { agent, client, loaded, loadScreen, NOW, pay, snap } from './helpers';

/** O que a v5 acrescentou: textos novos, idioma do cliente, link de cancelamento pelo botão. */

type CoreLang = 'es' | 'en' | 'fr';

const OPTS = { allowAccountReplies: true };

describe('textos novos saem limpos nos três idiomas', () => {
  const cases: Array<[CaseId, Record<CoreLang, ConversationSnapshot>]> = [
    [
      'HELP',
      {
        es: snap('Estoy pasando por un momento complicado con todo esto'),
        en: snap('I am going through a hard time with all of this', { t: { language: 'en' } }),
        fr: snap('Je traverse un moment difficile avec tout ça', { t: { language: 'fr' } }),
      },
    ],
    [
      'LINK_SENT',
      {
        es: snap('Quiero cancelar mi suscripción', { panel: loaded(), cancelLinkSent: true, t: { subject: 'Consulta' } }),
        en: snap('I want to cancel my subscription', { panel: loaded(), cancelLinkSent: true, t: { subject: 'Question', language: 'en' } }),
        fr: snap('Je veux annuler mon abonnement', { panel: loaded(), cancelLinkSent: true, t: { subject: 'Question', language: 'fr' } }),
      },
    ],
    [
      'PAST_DUE',
      {
        es: snap('¿Qué pasó con mi cuenta?', { panel: loaded({ status: 'past_due' }), t: { subject: 'Consulta' } }),
        en: snap('What happened with my account?', { panel: loaded({ status: 'past_due' }), t: { subject: 'Question', language: 'en' } }),
        fr: snap('Que se passe-t-il avec mon compte ?', { panel: loaded({ status: 'past_due' }), t: { subject: 'Question', language: 'fr' } }),
      },
    ],
    [
      'LANG_PLATFORM',
      {
        es: snap('La plataforma está en hindi, la quiero en español', { panel: loaded(), t: { subject: 'Idioma' } }),
        en: snap('The platform language is Hindi, I want English', { panel: loaded(), t: { subject: 'Language', language: 'en' } }),
        fr: snap('La langue de la plateforme est en hindi, je veux le français', { panel: loaded(), t: { subject: 'Langue', language: 'fr' } }),
      },
    ],
  ];

  for (const [id, byLang] of cases) {
    for (const lang of ['es', 'en', 'fr'] as const) {
      it(`${id} em ${lang}`, () => {
        const s = byLang[lang];
        const response = renderCase(id, lang, s, NOW)!;
        expect(response).toBeTruthy();
        expect([lang, null]).toContain(guessLanguage(response)); // nunca parece outro idioma
        const decision = evaluate({ language: lang, case_id: id, source: 'template', summary: '', reason: '', response }, s, OPTS, NOW);
        expect(decision).toEqual({ blocked: false, reasons: [] });
      });
    }
  }
});

describe('idioma do cliente vale mais que o rótulo do ticket', () => {
  beforeEach(() => loadScreen('lead-sem-dinheiro'));

  it('ticket marcado PT com texto em espanhol → responde em espanhol', () => {
    document.querySelector('.m-idioma-codigo')!.textContent = 'PT';
    expect(readScreen(document)!.ticket.language).toBe('es');
  });

  it('português de verdade é reconhecido (e fica com a equipe, sem texto aprovado)', () => {
    expect(guessLanguage('Eu não autorizei a cobrança, quero o meu dinheiro de volta, obrigado')).toBe('pt');
    expect(guessLanguage('No autoricé el cobro, quiero que me devuelvan el dinero por favor')).toBe('es');
    expect(guessLanguage('A impulsar mi negocio', 1)).toBe('es');
    expect(guessLanguage('Preciso de ajuda mas não tenho dinheiro', 1)).toBe(null);
  });
});

describe('"Enviar link de cancelamento"', () => {
  let clicks = 0;
  const card = (onClick: (button: HTMLButtonElement) => void) => {
    document.body.innerHTML = `<div class="m-ticket"><div class="m-ticket-email"><span>ana@x.com</span></div></div><aside class="m-cliente"><div class="cartao-cliente">
      <button title="Envia o e-mail com o link"><span>Enviar link de cancelamento</span><span>cancellation-funnel · es</span></button>
      <button aria-label="Copiar link de cancelamento"><span>copiar</span></button>
    </div></aside>`;
    clicks = 0;
    const button = document.querySelector<HTMLButtonElement>('button[title]')!;
    button.addEventListener('click', () => {
      clicks++;
      onClick(button);
    });
  };

  beforeEach(() => {
    clicks = 0;
  });
  afterEach(() => {
    document.body.innerHTML = '';
    delete document.documentElement.dataset.educlyConfirmed;
  });

  it('confirma no diálogo da página (nunca no "Cancelar")', async () => {
    let confirmed = false;
    let cancelled = false;
    card(() => {
      const dialog = document.createElement('div');
      dialog.setAttribute('role', 'dialog');
      dialog.innerHTML = '<p>Enviar o link para ana@x.com?</p><button>Cancelar</button><button>Enviar</button>';
      dialog.querySelectorAll('button')[0].addEventListener('click', () => (cancelled = true));
      dialog.querySelectorAll('button')[1].addEventListener('click', () => (confirmed = true));
      document.body.append(dialog);
    });
    const result = await sendCancelLink({ stillSame: () => true, email: 'ana@x.com' });
    expect(result).toEqual({ ok: true });
    expect([clicks, confirmed, cancelled]).toEqual([1, true, false]);
    expect(document.documentElement.dataset.educlyAutoconfirm).toBeUndefined();
  });

  it('confirm() do navegador: o confirm-main.js aprova só com a marca ligada', async () => {
    window.confirm = () => false;
    // eslint-disable-next-line no-new-func
    new Function(confirmMain)();
    expect(window.confirm('Enviar o link de cancelamento?')).toBe(false); // sem a marca: decide a pessoa

    let answer: boolean | undefined;
    card(() => {
      answer = window.confirm('Enviar o link de cancelamento para ana@x.com?');
    });
    const result = await sendCancelLink({ stillSame: () => true, email: 'ana@x.com' });
    expect(result).toEqual({ ok: true });
    expect(answer).toBe(true);
    expect(window.confirm('Enviar o link de cancelamento?')).toBe(false); // a marca vale uma vez só
  });

  it('sem confirmação, ticket trocado ou botão desabilitado → não clica de novo e avisa', async () => {
    card(() => undefined);
    expect(await sendCancelLink({ stillSame: () => true, email: 'ana@x.com', timeoutMs: 400 })).toMatchObject({ ok: false, error: expect.stringMatching(/não passou/) });
    expect(clicks).toBe(1);

    card(() => undefined);
    expect(await sendCancelLink({ stillSame: () => false, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/ticket mudou/) });
    expect(clicks).toBe(0);

    card(() => undefined);
    document.querySelector<HTMLButtonElement>('button[title]')!.disabled = true;
    expect(await sendCancelLink({ stillSame: () => true, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/desabilitado/) });

    document.body.innerHTML = '';
    expect(await sendCancelLink({ stillSame: () => true, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/não encontrado/) });
  });

  it('o PVendas manda e passa de ticket: conta como enviado; botão "já enviado antes" → não clica', async () => {
    card(() => {
      document.querySelector('.m-ticket-email span')!.textContent = 'outro@x.com'; // a aba passou
    });
    expect(await sendCancelLink({ stillSame: () => true, email: 'ana@x.com' })).toEqual({ ok: true });

    card(() => undefined);
    document.querySelector('button[title] span')!.textContent = 'Enviar link de cancelamento (já enviado antes)';
    expect(await sendCancelLink({ stillSame: () => true, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/já diz/) });
    expect(clicks).toBe(0);
  });
});

describe('v5.1: fluxo de reembolso, encerramento e dúvidas — textos limpos nos três idiomas', () => {
  const recent = (...extra: ReturnType<typeof pay>[]) => loaded({ firstPurchase: '18/11/2026', payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90'), ...extra] });
  const one = loaded({ firstPurchase: '01/11/2026', payments: [pay('01/11/2026', 'Educly.app Suscripcion', '7.90')] });
  const msg: Record<string, Record<CoreLang, string>> = {
    refund: { es: 'Quiero el reembolso de mi dinero por favor', en: 'I want a refund of my money please', fr: 'Je veux le remboursement de mon argent' },
    thanks: { es: 'Muchas gracias', en: 'Thank you very much', fr: 'Merci beaucoup' },
    how: { es: '¿Cómo funciona el curso?', en: 'How does the course work?', fr: 'Comment fonctionne le cours ?' },
    pay: { es: '¿Qué métodos de pago aceptan? ¿Yape?', en: 'Which payment methods do you accept? PayPal?', fr: 'Quels moyens de paiement acceptez-vous ? PayPal ?' },
    phone: { es: '¿Tienen un número de WhatsApp?', en: 'Do you have a WhatsApp number?', fr: 'Avez-vous un numéro WhatsApp ?' },
    invoice: { es: 'Necesito la factura de mi compra', en: 'I need the invoice for my purchase', fr: "J'ai besoin de la facture de mon achat" },
  };
  const at = (lang: CoreLang, subject = 'Consulta') => ({ subject, language: lang });
  const offer = agent('We understand your request ... 🎓 3 months of full access — US$ 87 ... You pay: US$ 0');
  const cases: Array<[CaseId, (lang: CoreLang) => ConversationSnapshot]> = [
    ['O1', (l) => snap(msg.refund[l], { panel: recent(), t: at(l) })],
    ['O2', (l) => snap(msg.refund[l], { panel: recent(pay('18/11/2026', 'Educly Premium', '29.00')), t: at(l) })],
    ['O3', (l) => snap(msg.refund[l], { panel: recent(pay('18/11/2026', 'Educly.Combo.AddOn', '8.90')), t: at(l) })],
    ['RS', (l) => snap([client(msg.refund[l]), offer, client({ es: 'No, quiero el reembolso', en: 'No, I want the refund', fr: 'Non, je veux le remboursement' }[l])], { panel: recent(), t: at(l) })],
    ['RFP', (l) => snap(msg.refund[l], { panel: one, t: at(l) })],
    ['RBR', (l) => snap(msg.refund[l], { panel: loaded(), t: at(l) })],
    ['ENC', (l) => snap([client(msg.how[l]), agent('...'), client(msg.thanks[l])], { t: at(l), panel: loaded() })],
    ['HOW', (l) => snap(msg.how[l], { panel: loaded(), t: at(l) })],
    ['METHODS', (l) => snap(msg.pay[l], { t: at(l) })],
    ['CONTACT', (l) => snap(msg.phone[l], { t: at(l) })],
    ['INVOICE', (l) => snap(msg.invoice[l], { panel: loaded(), t: at(l) })],
  ];
  for (const [id, make] of cases) {
    for (const lang of ['es', 'en', 'fr'] as const) {
      it(`${id} em ${lang}`, () => {
        const s = make(lang);
        const tri = triage(s, NOW);
        expect(tri.allowed).toContain(id);
        const response = renderCase(id, lang, s, NOW, tri.cancelLink)!;
        expect(response).toBeTruthy();
        expect([lang, null]).toContain(guessLanguage(response));
        const decision = evaluate({ language: lang, case_id: id, source: 'template', summary: '', reason: '', response }, s, OPTS, NOW);
        expect(decision).toEqual({ blocked: false, reasons: [] });
      });
    }
  }

  it('O1: preço do Premium alinhado ao /OS+Premium do PVendas (US$ 39 / total US$ 420 em todos os idiomas)', () => {
    const s = snap(msg.refund.es, { panel: recent(), t: at('es') });
    expect(renderCase('O1', 'es', s, NOW)).toContain('Valor total: US$ 420');
    expect(renderCase('O1', 'en', s, NOW)).toContain('Total value: US$ 420');
    expect(renderCase('O1', 'fr', s, NOW)).toContain('Valeur totale : US$ 420');
  });

  it('oferta fora do fluxo continua barrada', () => {
    const s = snap('¿Cuánto dura?', { t: at('es') });
    const text = renderCase('O1', 'es', s, NOW)!;
    expect(evaluate({ language: 'es', case_id: 'DURATION', source: 'template', summary: '', reason: '', response: text }, s, OPTS, NOW).reasons.join()).toMatch(/oferta fora do fluxo/);
  });
});
