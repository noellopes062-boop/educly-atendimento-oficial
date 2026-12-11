import { describe, expect, it } from 'vitest';
import { CASE_IDS, renderCase, START_LINK, type CaseId } from '../src/shared/cases';
import { choiceQuestions, reviewQuestions } from '../src/shared/jev';
import { evaluate, guessLanguage, validateCustomText } from '../src/shared/policy';
import { agentSaid } from '../src/shared/signals';
import { FULL_LANGS, LANGS, triage, type Lang } from '../src/shared/triage';
import { allowedLinksFor, DEFAULT_VARS, isStartLinkFor, normalizeCustomization } from '../src/shared/variables';
import { agent, client, loaded, notFound, NOW, pay, snap } from './helpers';

const OPTS = { allowAccountReplies: true };

describe('Onda 2 — 11 idiomas (incluindo PT sem link), novos casos oficiais e cobertura ampliada', () => {
  it('1. Português (pt) está ativo em LANGS/FULL_LANGS, não tem START_LINK e nunca libera PAY sem link configurado', () => {
    expect(LANGS).toHaveLength(11);
    expect(LANGS).toContain('pt');
    expect(FULL_LANGS).toEqual(LANGS);
    expect(START_LINK.pt).toBe('');
    expect(allowedLinksFor(DEFAULT_VARS)).not.toContain('');
    expect(isStartLinkFor('https://educly.app/auth', DEFAULT_VARS)).toBe(false);
    expect(isStartLinkFor('https://start.educly.app/esp-sm-controle-27-11', DEFAULT_VARS)).toBe(true);

    const leadPt = snap('Quero começar o curso, como faço para pagar?', { t: { language: 'pt', subject: 'Dúvida' } });
    const tri = triage(leadPt, NOW);
    expect(tri.outcome).toBe('ai');
    expect(tri.allowed).not.toContain('PAY');
    expect(tri.allowed).toContain('METHODS');
    expect(renderCase('PAY', 'pt', leadPt, NOW)).toBeNull();
    expect(validateCustomText('PAY', 'pt', 'Olá! 😊\n\nTexto sem link', undefined).join(' ')).toMatch(/não possui link de inscrição/);

    // Se no futuro o gestor configurar um link de inscrição para PT nas Opções, PAY passa a funcionar automaticamente.
    const withPtLink = normalizeCustomization({
      vars: { ...DEFAULT_VARS, startLinks: { ...DEFAULT_VARS.startLinks, pt: 'https://start.educly.app/pt-teste' } },
    });
    expect(triage(leadPt, NOW, withPtLink).allowed).toContain('PAY');
    const ptPay = renderCase('PAY', 'pt', leadPt, NOW, undefined, withPtLink)!;
    expect(ptPay).toContain('https://start.educly.app/pt-teste');
    expect(evaluate({ language: 'pt', case_id: 'PAY', source: 'template', summary: '', reason: '', response: ptPay }, leadPt, { ...OPTS, customization: withPtLink }, NOW).blocked).toBe(false);
  });

  it('2. Fluxo completo em Português (saudação, agradecimento, C3 com data, RBR, O1, RS, EXP, cancel_link)', () => {
    expect(triage(snap('Olá, bom dia!', { t: { language: 'pt', subject: 'Oi' } }), NOW)).toMatchObject({ outcome: 'template', allowed: ['CPA'] });
    expect(triage(snap([client('Como funciona?'), agent('Assim.'), client('Muito obrigado!')], { t: { language: 'pt', subject: 'Info' } }), NOW)).toMatchObject({
      outcome: 'template',
      allowed: ['ENC'],
    });
    expect(triage(snap('Quero cancelar minha assinatura', { panel: loaded(), t: { language: 'pt', subject: 'Cancelamento' } }), NOW)).toMatchObject({
      outcome: 'cancel_link',
    });

    const scheduledPt = loaded({ status: 'scheduled', scheduledCancelUntil: '18/12/2026', nextCharge: '' });
    const c3Snap = snap('Pode confirmar se minha assinatura já foi cancelada?', { panel: scheduledPt, t: { language: 'pt', subject: 'Assinatura' } });
    expect(triage(c3Snap, NOW)).toMatchObject({ outcome: 'ai', allowed: ['C3'] });
    const c3Text = renderCase('C3', 'pt', c3Snap, NOW)!;
    expect(c3Text).toContain('18/12/2026');
    expect(guessLanguage(c3Text)).toBe('pt');
    expect(evaluate({ language: 'pt', case_id: 'C3', source: 'template', summary: '', reason: '', response: c3Text }, c3Snap, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    const recentPt = loaded({ firstPurchase: '18/11/2026', payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90')] });
    const o1Snap = snap('Quero pedir o reembolso da minha compra', { panel: recentPt, t: { language: 'pt', subject: 'Reembolso' } });
    expect(triage(o1Snap, NOW)).toMatchObject({ outcome: 'template', allowed: ['O1'] });
    const o1Text = renderCase('O1', 'pt', o1Snap, NOW)!;
    expect(o1Text).toContain('US$ 420');
    expect(evaluate({ language: 'pt', case_id: 'O1', source: 'template', summary: '', reason: '', response: o1Text }, o1Snap, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    const expSnap = snap('O que foi cobrado na minha conta?', { panel: loaded(), t: { language: 'pt', subject: 'Cobrança' } });
    expect(triage(expSnap, NOW)).toMatchObject({ outcome: 'ai', allowed: ['EXP', 'RENEW'] });
    const expText = renderCase('EXP', 'pt', expSnap, NOW)!;
    expect(expText).toContain('Assinatura EDUCLY');
    expect(expText).toContain('29,90 USD');
    expect(evaluate({ language: 'pt', case_id: 'EXP', source: 'template', summary: '', reason: '', response: expText }, expSnap, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });
  });

  it('3. /PDE (5 dados + país) é oferecido quando não localizamos compra em cobrança, cancelamento ou acesso', () => {
    const claimSnap = snap('Me cobraron en mi tarjeta y no encuentro el acceso', { panel: notFound(), t: { language: 'es', subject: 'Cobro' } });
    expect(triage(claimSnap, NOW).allowed).toContain('PDE');

    const cancelSnap = snap('I want to cancel my subscription please', { panel: notFound(), t: { language: 'en', subject: 'Cancel' } });
    expect(triage(cancelSnap, NOW).allowed).toContain('PDE');

    const accessSnap = snap('Não consigo acessar minha conta nem fazer login', { panel: notFound(), t: { language: 'pt', subject: 'Acesso' } });
    expect(triage(accessSnap, NOW).allowed).toContain('PDE');

    const pdeText = renderCase('PDE', 'pt', accessSnap, NOW)!;
    expect(pdeText).toContain('País da compra');
    expect(pdeText).toContain('Últimos 4 dígitos');
    expect(evaluate({ language: 'pt', case_id: 'PDE', source: 'template', summary: '', reason: '', response: pdeText }, accessSnap, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });
  });

  it('4. /resetcache (RESET_CACHE) e /pt (SCREENSHOT) para erro técnico em conta ativa; não repete RESET_CACHE se já enviou', () => {
    const techSnap = snap('A página está em tela branca e não carrega as aulas', { panel: loaded(), t: { language: 'pt', subject: 'Erro na plataforma' } });
    const tri1 = triage(techSnap, NOW);
    expect(tri1.outcome).toBe('ai');
    expect(tri1.allowed).toEqual(['RESET_CACHE', 'SCREENSHOT', 'ACCESS', 'HELP']);

    const rcText = renderCase('RESET_CACHE', 'pt', techSnap, NOW)!;
    expect(rcText).toContain('https://educly.app/reset-cache');
    expect(rcText).toContain('https://educly.app/auth');
    expect(agentSaid('resetCache', rcText)).toBe(true);
    expect(evaluate({ language: 'pt', case_id: 'RESET_CACHE', source: 'template', summary: '', reason: '', response: rcText }, techSnap, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    // Se já enviamos /resetcache antes (sem pedir print), não oferece RESET_CACHE de novo — passa para SCREENSHOT/HELP.
    const prevRc = agent('Para resolver o acesso, acesse https://educly.app/reset-cache e depois https://educly.app/auth.');
    const techSnap2 = snap([client('Não carrega'), prevRc, client('Continua travado e tela branca')], {
      panel: loaded(),
      t: { language: 'pt', subject: 'Erro na plataforma' },
    });
    const tri2 = triage(techSnap2, NOW);
    expect(tri2.outcome).toBe('ai');
    expect(tri2.allowed).not.toContain('RESET_CACHE');
    expect(tri2.allowed).toContain('SCREENSHOT');
  });

  it('5. Conta cancelada/inativa oferece INACTIVE_ACCOUNT (e continua bloqueando ACCESS/CERT)', () => {
    const cancelled = loaded({ status: 'cancelled', nextCharge: '' });
    const s = snap('Não consigo entrar na plataforma, perdi o acesso', { panel: cancelled, t: { language: 'pt', subject: 'Acesso' } });
    const tri = triage(s, NOW);
    expect(tri.outcome).toBe('ai');
    expect(tri.allowed).toContain('INACTIVE_ACCOUNT');
    expect(tri.allowed).not.toContain('ACCESS');
    expect(tri.allowed).not.toContain('CERT');
    const txt = renderCase('INACTIVE_ACCOUNT', 'pt', s, NOW)!;
    expect(evaluate({ language: 'pt', case_id: 'INACTIVE_ACCOUNT', source: 'template', summary: '', reason: '', response: txt }, s, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });
  });

  it('6. Carrinho abandonado (NO_INTEREST) só sai sem compra; cliente com compra ativa dizendo "não tenho interesse" recebe HELP', () => {
    const leadLong = snap(
      'Hola, recibí varios correos sobre un pedido pendiente pero la verdad ahora mismo no quiero continuar con la inscripción, gracias por la información pero paso por ahora.',
      { panel: notFound(), t: { language: 'es', subject: 'Re: tu pedido sigue trabado' } },
    );
    const triLead = triage(leadLong, NOW);
    expect(triLead.outcome).toBe('ai');
    expect(triLead.allowed).toContain('NO_INTEREST');
    const noIntText = renderCase('NO_INTEREST', 'es', leadLong, NOW)!;
    expect(evaluate({ language: 'es', case_id: 'NO_INTEREST', source: 'template', summary: '', reason: '', response: noIntText }, leadLong, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    // Trava obrigatória (caso real si#4): cliente COM conta ativa nunca recebe NO_INTEREST nem ignore.
    const activeBuyer = snap('Não tenho interesse na assinatura', { panel: loaded(), t: { language: 'pt', subject: 'Assinatura' } });
    expect(triage(activeBuyer, NOW)).toMatchObject({ outcome: 'template', allowed: ['HELP'] });
  });

  it('7. /ofertapremium (O_PREMIUM) dispara só para reembolso de Premium dentro do prazo sem AI Pack/Combo; demais avulsos seguem para equipe', () => {
    const recentWithPremium = loaded({
      firstPurchase: '18/11/2026',
      payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90'), pay('18/11/2026', 'Educly Premium', '29.00')],
    });
    const reqPrem = snap('Quiero el reembolso del Educly Premium por favor', { panel: recentWithPremium, t: { language: 'es', subject: 'Reembolso Premium' } });
    expect(triage(reqPrem, NOW)).toMatchObject({ outcome: 'template', allowed: ['O_PREMIUM'] });
    const premText = renderCase('O_PREMIUM', 'es', reqPrem, NOW)!;
    expect(premText).toContain('AI Pack');
    expect(premText).not.toMatch(/claude/i);
    expect(agentSaid('freeOffer', premText)).toBe(true);
    expect(evaluate({ language: 'es', case_id: 'O_PREMIUM', source: 'template', summary: '', reason: '', response: premText }, reqPrem, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    // Já possui AI Pack -> não oferece O_PREMIUM (vai para equipe).
    const withBoth = loaded({
      firstPurchase: '18/11/2026',
      payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90'), pay('18/11/2026', 'Educly Premium', '29.00'), pay('18/11/2026', 'AI Pack', '29.00')],
    });
    expect(triage(snap('Quiero el reembolso del Educly Premium', { panel: withBoth, t: { language: 'es', subject: 'Reembolso' } }), NOW).outcome).toBe('operator');

    // Fora do prazo -> continua indo para equipe.
    const oldWithPremium = loaded({
      firstPurchase: '01/10/2026',
      payments: [pay('01/10/2026', 'Educly.app Suscripcion', '7.90'), pay('01/10/2026', 'Educly Premium', '29.00')],
    });
    expect(triage(snap('Quiero el reembolso del Educly Premium', { panel: oldWithPremium, t: { language: 'es', subject: 'Reembolso' } }), NOW).outcome).toBe('operator');
  });

  it('8. Todos os novos casos da Onda 2 + ofertas (O1..O4, O_PREMIUM, RS, PDE, RESET_CACHE, SCREENSHOT, INACTIVE_ACCOUNT, NO_INTEREST) passam nas travas nos 11 idiomas', () => {
    const wave2Cases: CaseId[] = ['PDE', 'RESET_CACHE', 'SCREENSHOT', 'INACTIVE_ACCOUNT', 'NO_INTEREST', 'O_PREMIUM', 'O1', 'O2', 'O3', 'O4', 'RS', 'C3', 'LINK_SENT', 'PAST_DUE'];
    const samplePanel = loaded({ status: 'cancelled' });
    for (const lang of LANGS as readonly Lang[]) {
      const s = snap('x', { panel: samplePanel, t: { language: lang } });
      for (const id of wave2Cases) {
        const text = renderCase(id, lang, s, NOW);
        expect(text, `${id}/${lang}`).toBeTruthy();
        const errs = validateCustomText(id, lang, text!);
        expect(errs, `${id}/${lang}: ${errs.join('; ')}`).toEqual([]);
      }
    }
    expect(CASE_IDS).toContain('O4');
    expect(CASE_IDS).toContain('O_PREMIUM');
    expect(CASE_IDS).toContain('PDE');
    expect(CASE_IDS).toContain('RESET_CACHE');
    expect(CASE_IDS).toContain('SCREENSHOT');
    expect(CASE_IDS).toContain('INACTIVE_ACCOUNT');
    expect(CASE_IDS).toContain('NO_INTEREST');
  });

  it('9. Jev alinha critérios de pessoa/revisão para RESET_CACHE, SCREENSHOT, PDE e INACTIVE_ACCOUNT', () => {
    const techQ = choiceQuestions(['RESET_CACHE', 'SCREENSHOT', 'HELP']);
    expect(techQ.person.criteria.yes).toContain('RESET_CACHE or SCREENSHOT is offered');
    expect(reviewQuestions('RESET_CACHE').verdict.instructions).toContain('RESET_CACHE or SCREENSHOT');

    const pdeQ = choiceQuestions(['PDE', 'NOPURCHASE']);
    expect(pdeQ.person.criteria.yes).toContain('PDE is offered');
    expect(reviewQuestions('PDE').verdict.instructions).toContain('For PDE');
    expect(reviewQuestions('INACTIVE_ACCOUNT').verdict.instructions).toContain('INACTIVE_ACCOUNT');
  });
});
