import { describe, expect, it } from 'vitest';
import { renderCase } from '../src/shared/cases';
import { computeFacts, paymentKind, subscriptionStatus } from '../src/shared/facts';
import { choiceQuestions, reviewQuestions } from '../src/shared/jev';
import { evaluate } from '../src/shared/policy';
import { agentSaid, has } from '../src/shared/signals';
import { triage } from '../src/shared/triage';
import { agent, client, loaded, notFound, NOW, pay, snap } from './helpers';

const OPTS = { allowAccountReplies: true };
const acct = (text: string, panel = loaded(), over = {}) => triage(snap(text, { panel, t: { subject: 'Consulta' }, ...over }), NOW);

describe('Onda 1 — correções de triagem, segurança e alinhamento com o PVendas', () => {
  it('1. Jev alinhado em EXP: não manda para pessoa apenas por dizer que não reconhece a cobrança', () => {
    const qExp = choiceQuestions(['EXP']);
    expect(qExp.person.criteria.yes).toContain('does NOT require a person when EXP is offered');
    expect(qExp.person.criteria.no).toContain('do not recognize a charge');

    const qOther = choiceQuestions(['VUL']);
    expect(qOther.person.criteria.yes).toContain('denies having bought, authorized or recognized a charge');

    const rExp = reviewQuestions('EXP');
    expect(rExp.verdict.criteria.needs_person).toContain('already handled by draft_reply');
  });

  it('2. WEEKEND_OOO e CPA não envenenam replied em cancelamento/reembolso (sem quebrar proteção de saudação repetida)', () => {
    const weekend = agent(
      '¡Hola, Ana! 😊\n\nComo estamos en fin de semana, el tiempo de respuesta de un agente humano puede tardar hasta 24 horas o más. Nuestro equipo se pondrá en contacto contigo lo antes posible.',
      { by: 'bot', at: NOW.getTime() - 2 * 3_600_000 },
    );
    const outOfHours = agent(
      "Hi Ana,\n\nWe're currently outside our support hours. Our team will get back to you on the next business day.",
      { by: 'bot', at: NOW.getTime() - 2 * 3_600_000 },
    );
    const cpa = agent('¡Hola! 😊\n\n¿En qué podemos ayudarte hoy?', { by: 'bot', at: NOW.getTime() - 3_600_000 });

    expect(triage(snap([client('Quiero cancelar'), weekend, client('Por favor cancelar')], { panel: loaded(), t: { subject: 'Cancelar' } }), NOW)).toMatchObject({
      outcome: 'cancel_link',
    });
    expect(triage(snap([client('I want a refund'), outOfHours, client('Refund please')], { panel: loaded(), t: { subject: 'Refund', language: 'en' } }), NOW)).toMatchObject({
      outcome: 'template',
      allowed: ['RBR'],
    });
    expect(triage(snap([client('Hola'), cpa, client('Quiero cancelar mi suscripción')], { panel: loaded(), t: { subject: 'Consulta' } }), NOW)).toMatchObject({
      outcome: 'cancel_link',
    });
    // Saudação repetida após CPA continua indo para operador (não entra em loop de CPA)
    expect(triage(snap([client('Hola'), cpa, client('Hola')]), NOW).outcome).toBe('operator');
  });

  it('3. C3 destravado em réplicas quando conta já está cancelada/agendada e inclui data de acesso restante', () => {
    const scheduled = loaded({ status: 'active', scheduledCancelUntil: '18/12/2026', nextCharge: '' });
    const prev = agent('Te enviamos el enlace de acceso a la plataforma.', { by: 'bot', at: NOW.getTime() - 2 * 86_400_000 });
    const s = snap([client('¿Cómo entro?'), prev, client('¿Ya está cancelada mi suscripción?')], { panel: scheduled, t: { subject: 'Cancelar' } });
    const tri = triage(s, NOW);
    expect(tri).toMatchObject({ outcome: 'ai', allowed: ['C3'] });

    const textEs = renderCase('C3', 'es', s, NOW)!;
    expect(textEs).toContain('18/12/2026');
    expect(evaluate({ language: 'es', case_id: 'C3', source: 'template', summary: '', reason: '', response: textEs }, s, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    const textEn = renderCase('C3', 'en', snap('Is it cancelled?', { panel: scheduled, t: { language: 'en', subject: 'Cancel' } }), NOW)!;
    expect(textEn).toContain('December 18, 2026');

    const textFr = renderCase('C3', 'fr', snap('Est-ce annulé ?', { panel: scheduled, t: { language: 'fr', subject: 'Annuler' } }), NOW)!;
    expect(textFr).toContain('18/12/2026');
  });

  it('4. O1 ES totaliza US$ 420 (Premium US$ 39) e RS inclui o teto estendido de 30 dias', () => {
    const recent = loaded({ firstPurchase: '18/11/2026', payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90')] });
    const o1Es = renderCase('O1', 'es', snap('Quiero reembolso', { panel: recent }), NOW)!;
    expect(o1Es).toContain('EDUCLY Premium — US$ 39');
    expect(o1Es).toContain('Valor total: US$ 420');

    const rsEs = renderCase('RS', 'es', snap('No gracias', { panel: recent }), NOW)!;
    expect(rsEs).toContain('10 a 15 días hábiles');
    expect(rsEs).toContain('hasta 30 días');

    const rsEn = renderCase('RS', 'en', snap('No thanks', { panel: recent, t: { language: 'en' } }), NOW)!;
    expect(rsEn).toContain('up to 30 days');

    const rsFr = renderCase('RS', 'fr', snap('Non merci', { panel: recent, t: { language: 'fr' } }), NOW)!;
    expect(rsFr).toContain("jusqu'à 30 jours");
  });

  it('5. AGENT.freeOffer detecta FUNIL_REEMBOLSO, Acesso Vitalício e $449 (não repete oferta gratuita)', () => {
    expect(agentSaid('freeOffer', 'Aquí tienes tu enlace: https://educly.app/refund-funnel?t=abc')).toBe(true);
    expect(agentSaid('freeOffer', 'Podemos ofrecerte acceso vitalicio gratuito sin mensualidades.')).toBe(true);
    expect(agentSaid('freeOffer', 'We can grant you free lifetime access to EDUCLY.')).toBe(true);
    expect(agentSaid('freeOffer', 'Valor total: US$ 449 — Tú pagas US$ 0')).toBe(true);
    expect(agentSaid('freeOffer', 'We can activate 6 months of free access for you.')).toBe(true);

    const recent = loaded({ firstPurchase: '18/11/2026', payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90')] });
    const s = snap(
      [
        client('Quiero mi reembolso'),
        agent('Te ofrecemos acceso vitalicio gratuito para que sigas aprendiendo.', { by: 'bot', at: NOW.getTime() - 86_400_000 }),
        client('No gracias, quiero el reembolso'),
      ],
      { panel: recent, t: { subject: 'Reembolso' } },
    );
    expect(triage(s, NOW)).toMatchObject({ outcome: 'ai', allowed: ['RS'] });
  });

  it('6. Não oferece O1/O2/O3 (+3 meses grátis) quando a assinatura já está cancelada ou agendada', () => {
    const recentCancelled = loaded({
      status: 'cancelled',
      nextCharge: '',
      firstPurchase: '18/11/2026',
      payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90')],
    });
    const recentScheduled = loaded({
      status: 'active',
      scheduledCancelUntil: '18/12/2026',
      nextCharge: '',
      firstPurchase: '18/11/2026',
      payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90')],
    });
    expect(acct('Quiero mi reembolso', recentCancelled)).toMatchObject({ outcome: 'operator' });
    expect(acct('Quiero mi reembolso', recentCancelled).reason).toMatch(/cancelada|agendada/i);
    expect(acct('Quiero mi reembolso', recentScheduled)).toMatchObject({ outcome: 'operator' });
  });

  it('7a. Falso upsell: "cobro adicional/extra" em conta sem add-ons segue para RBR; com add-on ou nome explícito continua equipe', () => {
    // Sem add-ons na conta + renovação + termo genérico "cobro adicional" → RBR + cancelLink
    expect(acct('Quiero el reembolso de este cobro adicional')).toMatchObject({ outcome: 'template', allowed: ['RBR'], cancelLink: 'send' });
    // Com add-on real na conta + termo genérico → equipe
    const withAddon = loaded({
      payments: [pay('18/11/2026'), pay('18/10/2026', 'EduclyPremium.AddOn', '29.00'), pay('18/10/2026', 'Educly.app Suscripcion', '7.90')],
    });
    expect(acct('Quiero el reembolso de este cobro adicional', withAddon).outcome).toBe('operator');
    // Nome explícito de produto avulso ("premium") continua equipe mesmo sem add-on na tela
    expect(acct('Quiero el reembolso del premium', loaded({ status: 'cancelled', nextCharge: '' })).reason).toMatch(/avulso/);
  });

  it('7b. Dispute refinado: "banco" solto em dúvida de cartão não dispara disputa; contestação/bloqueio/chargeback continua travando', () => {
    expect(has('dispute', 'Mi banco rechazó la tarjeta al intentar pagar')).toBe(false);
    expect(has('dispute', 'My bank declined my card when trying to pay')).toBe(false);
    expect(has('dispute', '¿En cuántos días refleja el banco?')).toBe(false);

    expect(has('dispute', 'I will dispute this with my bank')).toBe(true);
    expect(has('dispute', 'Voy a llamar a mi banco para desconocer el cobro')).toBe(true);
    expect(has('dispute', 'Voy a hacer un contracargo')).toBe(true);
    expect(has('dispute', 'Je vais faire opposition auprès de ma banque')).toBe(true);
    expect(has('dispute', 'Vou contestar no meu banco')).toBe(true);
  });

  it('7c. Novos produtos reais e status INACTIVE reconhecidos em facts.ts + FAQs puras isoladas de risco financeiro', () => {
    expect(paymentKind({ product: 'Cart recovery 48h - EN 11.90 then 39.90' })).toBe('subscription');
    expect(paymentKind({ product: 'Cart recovery 48h - ES 5.90 then 29.90' })).toBe('subscription');
    expect(paymentKind({ product: 'Intensivo Educly' })).toBe('subscription');
    expect(paymentKind({ product: 'Initial offer' })).toBe('subscription');
    expect(paymentKind({ product: '29,90 Mensal ESP' })).toBe('subscription');
    expect(paymentKind({ product: 'EstudioVentas.ES.Downsell' })).toBe('addon');
    expect(paymentKind({ product: 'Pagamento único Especial' })).toBe('addon');
    expect(paymentKind({ product: 'Produto Totalmente Novo XYZ' })).toBe('unknown');

    expect(subscriptionStatus(loaded({ status: 'INACTIVE' }))).toBe('cancelled');
    expect(computeFacts(loaded({ status: 'INACTIVE' }), NOW).status).toBe('cancelled');

    // Conta com reembolso prévio: pergunta de FAQ pura (sem dinheiro) é liberada só com FAQs puras; pergunta de cobrança continua equipe
    const refundedPanel = loaded({ payments: [pay('18/10/2026', 'Educly', '7.90', { refund: 'total' })] });
    const faqRes = acct('¿Tiene aplicación en la Play Store?', refundedPanel);
    expect(faqRes.outcome).toBe('ai');
    expect(faqRes.allowed).toContain('APP');
    expect(faqRes.allowed).not.toContain('EXP');
    expect(faqRes.allowed).not.toContain('ACCESS');

    expect(acct('¿Por qué me cobraron?', refundedPanel).outcome).toBe('operator');
    // Disputa no cartão continua bloqueando TUDO (hardAccountRisk)
    const disputedPanel = loaded({ payments: [pay('18/10/2026', 'Educly', '7.90', { refund: 'dispute' })] });
    expect(acct('¿Tiene aplicación en la Play Store?', disputedPanel).outcome).toBe('operator');
  });

  it('8. Trava rígida de crise emocional / autoextermínio bloqueia imediatamente antes de qualquer macro', () => {
    const crisisEn = snap('Im homeless no money and about to end my life', { panel: loaded(), t: { language: 'en', subject: 'Charges' } });
    expect(triage(crisisEn, NOW)).toMatchObject({ outcome: 'operator' });
    expect(triage(crisisEn, NOW).reason).toMatch(/Crise emocional|autoextermínio/i);

    const crisisEs = snap('No puedo más, quiero quitarme la vida', { panel: notFound(), t: { language: 'es' } });
    expect(triage(crisisEs, NOW).outcome).toBe('operator');

    // Mesmo com "gracias" no final, crise emocional NUNCA vira ENC
    const crisisThanks = snap('Gracias pero quiero matarme', { panel: notFound(), t: { language: 'es' } });
    expect(triage(crisisThanks, NOW).outcome).toBe('operator');
  });

  it('9. Helpdesks externos e auto-replies (FH-06) são ignorados sem enviar /f nem CPA', () => {
    const petlibro = snap(
      'Thank you for contacting PETLIBRO Customer Support. Your request for assistance has been received. Case #SUP262423 has been created for you.',
      { panel: notFound(), t: { email: 'support@petlibro.com', subject: 'Case # SUP262423 Created: [Auto-Reply] PETLIBRO Have Received Your E-mail', language: 'en' } },
    );
    expect(triage(petlibro, NOW).outcome).toBe('ignore');

    const trustpilot = snap("You've got a new 5-star review on Trustpilot!", {
      panel: notFound(),
      t: { email: 'notifications@trustpilot.com', subject: 'New review', language: 'en' },
    });
    expect(triage(trustpilot, NOW).outcome).toBe('ignore');

    const helpdesk = snap('Please reply above this line.\n\nWe have received your message and a support ticket was created.', {
      panel: notFound(),
      t: { email: 'help@external-vendor.com', subject: 'Request received', language: 'en' },
    });
    expect(triage(helpdesk, NOW).outcome).toBe('ignore');
  });
});
