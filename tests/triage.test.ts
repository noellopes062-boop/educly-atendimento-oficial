import { describe, expect, it } from 'vitest';
import { computeFacts, paymentKind } from '../src/shared/facts';
import { isGreetingOnly, isThanksOrReaction, stripBoilerplate } from '../src/shared/signals';
import { rowExcluded, triage } from '../src/shared/triage';
import { agent, client, loaded, notFound, NOW, pay, snap } from './helpers';

const go = (...args: Parameters<typeof snap>) => triage(snap(...args), NOW);
const acct = (text: string, panel = loaded(), over = {}) => go(text, { panel, t: { subject: 'Consulta' }, ...over });

describe('não é hora de responder', () => {
  it.each([
    ['a última é nossa', [client('hola'), agent('ok')], {}, 'skip'],
    ['o Bot vai responder', 'hola', { t: { botScheduled: true } }, 'skip'],
    ['ticket fechado com a última mensagem nossa', [client('hola'), agent('ok')], { t: { closed: true } }, 'skip'],
  ] as const)('%s', (_n, msgs, over, outcome) => {
    expect(go(msgs as never, over as never).outcome).toBe(outcome);
  });

  it.each([
    ['Muchas gracias'],
    ['Gracias por la información'],
    ['Ok, thank you very much'],
    ['Merci beaucoup'],
    ['👍'],
    ['Ana reaccionó a tu mensaje'],
  ])('só agradecimento/reação → encerramento: %s', (text) => {
    expect(go([client('¿Cómo pago?'), agent('Así.'), client(text)])).toMatchObject({ outcome: 'template', allowed: ['ENC'] });
  });

  it('ticket fechado: agradecimento recebe o encerramento; pedido novo segue o fluxo; depois do encerramento, finaliza', () => {
    expect(go('Muchas gracias', { t: { closed: true } })).toMatchObject({ outcome: 'template', allowed: ['ENC'] });
    expect(go('¿Cuánto dura el curso?', { t: { closed: true } }).outcome).toBe('ai');
    const despedida = agent('¡Hola! 😊\n\nGracias por contactar con EDUCLY. Si necesitas más ayuda, aquí estamos para ayudarte.');
    expect(go([client('hola'), despedida, client('Gracias')]).outcome).toBe('ignore');
  });

  it('agradecimento com pergunta não é ignorado', () => {
    expect(isThanksOrReaction('Gracias, ¿cuándo empieza?')).toBe(false);
    expect(isThanksOrReaction('gracias pero quiero mi reembolso')).toBe(false);
  });

  it.each([['No quiero ningún plan ahora, no tengo dinero'], ['No me interesa, gracias']])('sem compra, "%s" → ignora', (t) => {
    expect(go(t).outcome).toBe('ignore');
  });

  it.each([['Stop'], ['Please unsubscribe me'], ['No me envíen más correos']])('sem compra, "%s" → explica que não há compra (ou pergunta como ajudar)', (t) => {
    expect(go(t)).toMatchObject({ outcome: 'ai', allowed: ['NOPURCHASE', 'REM', 'HELP'] });
  });

  it('com compra, "no me interesa" → pergunta como podemos ajudar', () => {
    expect(acct('No me interesa, no es para mí')).toMatchObject({ outcome: 'template', allowed: ['HELP'] });
  });

  it('resposta automática e erro de entrega → ignora', () => {
    expect(go('Out of office: I will be back').outcome).toBe('ignore');
    expect(go('x', { t: { email: 'mailer-daemon@googlemail.com' } }).outcome).toBe('ignore');
  });
});

describe('tela incompleta nunca vira "não encontramos sua compra"', () => {
  it.each(['loading', 'unavailable', 'absent'] as const)('painel %s → equipe', (state) => {
    expect(go('Me cobraron y no tengo acceso', { panel: notFound({ state }) }).outcome).toBe('operator');
  });
  it('atualizando, e-mail herdado, pagamentos escondidos, conta de outro e-mail', () => {
    expect(acct('¿Qué me cobraron?', loaded({ updating: true })).reason).toMatch(/carregando/);
    expect(acct('¿Qué me cobraron?', loaded({ inheritedEmail: true })).reason).toMatch(/herdado/);
    expect(acct('¿Qué me cobraron?', loaded({ hiddenPayments: 3 })).reason).toMatch(/escondidos/);
    expect(acct('¿Qué me cobraron?', loaded({ accountEmail: 'otro@example.org' })).reason).toMatch(/outro e-mail/);
    expect(acct('¿Qué me cobraron?', loaded(), { t: { purchaseEmail: 'otro@example.org' } }).reason).toMatch(/outro e-mail/);
  });
  it('conversa carregando', () => {
    expect(go('hola', { loading: true }).outcome).toBe('operator');
  });
});

describe('risco → sempre equipe', () => {
  it.each([
    ['Voy a hablar con mi abogado'],
    ['I will dispute this with my bank'],
    ['Esto es una estafa'],
    ['Quiero hablar con una persona'],
    ['Quiero cambiar mi correo'],
    ['Please delete my account'],
    ['Mi otro correo es otra.ana@example.com'],
    ['Referencia 1234 5678 9012'],
  ])('%s', (text) => {
    expect(go(text).outcome).toBe('operator');
    expect(acct(text).outcome).toBe('operator');
  });

  it('o pedido no assunto conta', () => {
    expect(go('¿Cómo funciona?', { panel: loaded(), t: { subject: 'Reembolso de esta aplicación' } })).toMatchObject({ outcome: 'template', allowed: ['RBR'], cancelLink: 'send' });
  });

  it('"cancelei antes e me cobraram" e "não autorizei"', () => {
    expect(acct('Ya cancelé y me siguen cobrando').reason).toMatch(/cancelado/);
    expect(acct('I already cancelled and you charged me again').reason).toMatch(/cancelado/);
    expect(acct('Yo no autoricé ese cobro')).toMatchObject({ outcome: 'ai', allowed: ['EXP'] });
    expect(acct('No reconozco este cobro')).toMatchObject({ outcome: 'ai', allowed: ['EXP'] });
    expect(go('No reconozco este cobro', { panel: notFound() }).allowed).toContain('PC');
    expect(acct('Necesito la factura').allowed).toContain('INVOICE');
  });

  it('anexo, encaminhado, idioma sem texto, etiqueta especial, outro ticket urgente', () => {
    expect(go([client('mira', { hasAttachment: true })]).reason).toMatch(/anexo/);
    expect(go('hola', { t: { subject: 'Fwd: recibo' } }).reason).toMatch(/encaminhado/i);
    expect(go('Привет, как это работает?', { t: { language: 'ru' } }).reason).toMatch(/Idioma/);
    expect(go('hola', { t: { specialTags: ['Urgência jurídica'] } }).reason).toMatch(/Etiqueta/);
    expect(go('hola', { otherTickets: [{ status: 'fechado', subject: 'x', urgent: true }] }).outcome).toBe('operator');
  });
});

describe('histórico da conversa', () => {
  const human = { by: 'human' as const, author: 'Arthur', at: NOW.getTime() - 3_600_000 };
  it('atendente conduzindo há menos de 48 h', () => {
    expect(go([client('¿cómo pago?'), agent('Así.', human), client('¿y en soles?')]).reason).toMatch(/Atendente conduzindo/);
  });
  it('oferta em aberto, recusa já dada, dados pedidos, promessa, conversa longa', () => {
    expect(go([client('x'), agent('Te ofrecemos 60% de reembolso'), client('no')]).reason).toMatch(/oferta/);
    expect(go([client('reembolso'), agent('El plazo para solicitar el reembolso es de 14 días y ha pasado'), client('pero quiero mi reembolso')], { panel: loaded() }).reason).toMatch(/insiste/);
    expect(go([client('x'), agent('Envíanos el comprobante'), client('es del martes')]).reason).toMatch(/pediu dados/);
    expect(go([client('x'), agent('Estamos verificando, 48 horas'), client('¿y?')]).reason).toMatch(/prometeu/);
    expect(go([client('a'), agent('b'), client('c'), agent('d'), client('e'), agent('f'), client('g')]).reason).toMatch(/Conversa longa/);
  });
  it('cobrança com outro ticket recente', () => {
    expect(acct('¿Qué me cobraron?', loaded(), { otherTickets: [{ at: NOW.getTime() - 5 * 86_400_000, status: 'fechado', subject: 'Reembolso', urgent: false }] }).reason).toMatch(/outro ticket/);
  });
});

describe('a conta decide o que pode', () => {
  const ended = { status: 'cancelled', nextCharge: '' };
  it('reembolso dentro dos 14 dias → equipe (oferta)', () => {
    const p = loaded({ firstPurchase: '15/11/2026', payments: [pay('15/11/2026')] });
    expect(acct('Quiero mi reembolso', p).reason).toMatch(/dentro dos 14 dias/);
  });
  it('folga de 1 dia a favor do cliente', () => {
    expect(computeFacts(loaded({ firstPurchase: '08/11/2026', payments: [pay('08/11/2026')] }), NOW).withinGuarantee).toBe(true); // 15 dias
    expect(computeFacts(loaded({ firstPurchase: '07/11/2026', payments: [pay('07/11/2026')] }), NOW).withinGuarantee).toBe(false); // 16 dias
  });
  it('vale a cobrança mais antiga, não a "1ª compra" declarada', () => {
    expect(computeFacts(loaded({ firstPurchase: '15/11/2026' }), NOW).withinGuarantee).toBe(false);
  });
  it('renovação: RBR; ativa → texto + link pelo botão (ou aviso de que já foi); já cancelada → só o texto', () => {
    expect(acct('Quiero mi reembolso')).toMatchObject({ outcome: 'template', allowed: ['RBR'], cancelLink: 'send' });
    expect(acct('Quiero mi reembolso', loaded({ cancelLinkSent: true }))).toMatchObject({ allowed: ['RBR'], cancelLink: 'sent' });
    expect(acct('Quiero mi reembolso', loaded(ended))).toMatchObject({ outcome: 'template', allowed: ['RBR'] });
    expect(acct('Quiero mi reembolso', loaded(ended)).cancelLink).toBeUndefined();
  });
  it('compra inicial fora dos 14 dias: RFP; link só se também pediu para cancelar', () => {
    const one = loaded({ firstPurchase: '01/11/2026', payments: [pay('01/11/2026', 'Educly.app Suscripcion', '7.90')] });
    expect(acct('Quiero mi reembolso', one)).toMatchObject({ outcome: 'template', allowed: ['RFP'] });
    expect(acct('Quiero mi reembolso', one).cancelLink).toBeUndefined();
    expect(acct('Quiero cancelar y mi reembolso', one)).toMatchObject({ allowed: ['RFP'], cancelLink: 'send' });
  });
  it('dentro dos 14 dias: O1/O2/O3 conforme a compra; recusou → RS (IA confirma); depois da RS → equipe', () => {
    const recent = (...extra: ReturnType<typeof pay>[]) => loaded({ firstPurchase: '18/11/2026', payments: [pay('18/11/2026', 'Educly.app Suscripcion', '7.90'), ...extra] });
    expect(acct('Quiero mi reembolso', recent())).toMatchObject({ outcome: 'template', allowed: ['O1'] });
    expect(acct('Quiero mi reembolso', recent(pay('18/11/2026', 'Educly Premium', '29.00')))).toMatchObject({ allowed: ['O2'] });
    expect(acct('Quiero mi reembolso', recent(pay('18/11/2026', 'Educly.Combo.AddOn', '8.90')))).toMatchObject({ allowed: ['O3'] });
    expect(acct('Quiero mi reembolso', recent(pay('18/11/2026', 'AI Pack', '27.00')))).toMatchObject({ allowed: ['O1'] }); // sem Premium: oferece o Premium
    const o1 = agent('We understand your request... 🎓 3 months of full access — US$ 87 ... You pay: US$ 0', { by: 'human', at: NOW.getTime() - 3_600_000 });
    expect(go([client('I want a refund'), o1, client('No thanks, I want my money back')], { panel: recent(), t: { subject: 'Refund', language: 'en' } })).toMatchObject({ outcome: 'ai', allowed: ['RS'] });
    const rs = agent('a 60% refund of the amount paid');
    expect(go([client('I want a refund'), o1, client('No'), rs, client('No')], { panel: recent(), t: { subject: 'Refund', language: 'en' } }).reason).toMatch(/60%/);
  });
  it('reembolso de pacote avulso, avulso recente, ou já reembolsado → equipe', () => {
    expect(acct('Quiero el reembolso del premium', loaded(ended)).reason).toMatch(/avulso/);
    expect(acct('Quiero mi reembolso', loaded({ ...ended, payments: [pay('18/10/2026'), pay('20/11/2026', 'Educly Premium', '29.00')] })).reason).toMatch(/avulso/);
    expect(acct('Quiero mi reembolso', loaded({ ...ended, payments: [pay('18/10/2026', 'Educly', '7.90', { refund: 'total' })] })).reason).toMatch(/reembolso nesta conta/);
    expect(acct('¿Qué pasó?', loaded({ payments: [pay('18/10/2026', 'Educly', '7.90', { refund: 'dispute' })] })).reason).toMatch(/disputa/);
  });
  it('cancelar: ativa → link de cancelamento pelo botão; já cancelada → C3', () => {
    expect(acct('Quiero cancelar')).toMatchObject({ outcome: 'cancel_link' });
    expect(acct('Quiero cancelar', loaded(ended))).toMatchObject({ outcome: 'ai', allowed: ['C3'] });
  });
  it('link de cancelamento já mandado (pelo robô ou na conversa) → avisa que já foi enviado, não manda outro', () => {
    expect(acct('Quiero cancelar', loaded(), { cancelLinkSent: true })).toMatchObject({ outcome: 'template', allowed: ['LINK_SENT'] });
    const enlace = (dias: number) => agent('Te enviamos el enlace para cancelar tu suscripción.', { at: NOW.getTime() - dias * 86_400_000 });
    expect(go([enlace(2), client('Quiero cancelar ya')], { panel: loaded() })).toMatchObject({ outcome: 'template', allowed: ['LINK_SENT'] });
    // o link vale 7 dias: depois disso, manda outro
    expect(go([enlace(10), client('Quiero cancelar ya')], { panel: loaded() }).outcome).toBe('cancel_link');
  });
  it('etiqueta de situação da conta ("Cancelamento agendado") não barra; outras etiquetas sim', () => {
    expect(acct('Quiero mi reembolso', loaded(ended), { t: { specialTags: ['Cancelamento agendado · até 24/12/2026'] } })).toMatchObject({ outcome: 'template', allowed: ['RBR'] });
    expect(acct('Quiero mi reembolso', loaded(ended), { t: { specialTags: ['Chat de acesso'] } }).reason).toMatch(/Etiqueta/);
  });
  it('cancelada e "não autorizei" → segue a conta (RBR); ativa e "já cancelei" → equipe', () => {
    expect(acct('No autoricé este cobro, quiero mi reembolso', loaded(ended))).toMatchObject({ outcome: 'template', allowed: ['RBR'] });
    expect(acct('Ya cancelé y me siguen cobrando, quiero cancelar').outcome).toBe('operator');
  });
  it('duas assinaturas, duplicidade, produto novo → equipe; atraso → texto do atraso', () => {
    expect(acct('¿Qué me cobraron?', loaded({ chargingCount: 2 })).reason).toMatch(/Mais de uma/);
    expect(acct('¿Qué me cobraron?', loaded({ payments: [pay('18/11/2026'), pay('18/11/2026')] })).reason).toMatch(/duplicidade/);
    expect(acct('¿Qué me cobraron?', loaded({ payments: [pay('18/11/2026', 'Produto Novo XPTO')] })).reason).toMatch(/desconhecido/);
    expect(acct('¿Qué me cobraron?', loaded({ status: 'past_due' })).allowed).toContain('PAST_DUE');
    expect(acct('Quiero mi reembolso', loaded({ status: 'past_due' })).reason).toMatch(/atraso/);
  });
  it('cancelada: nada de passo a passo de acesso nem certificado', () => {
    const r = acct('¿Dónde está mi certificado?', loaded(ended));
    expect(r.outcome).toBe('ai');
    expect(r.allowed).not.toContain('CERT');
    expect(r.allowed).not.toContain('ACCESS');
  });
  it('bônus com compra → equipe; "descuento" no extrato e outro ticket recente não barram (casos reais)', () => {
    expect(acct('I was not able to access my bonus items').reason).toMatch(/bônus/);
    expect(acct('¿Cómo entro?', loaded(), { t: { subject: 'Re: Your bonuses are here 🎁' } }).reason).toMatch(/bônus/);
    expect(acct('¿Por qué me aparece un descuento de esta aplicación?').outcome).toBe('ai');
    expect(acct('¿Cómo entro?', loaded(), { otherTickets: [{ at: NOW.getTime() - 6 * 86_400_000, status: 'fechado', subject: 'Acceso', urgent: false }] }).outcome).toBe('ai');
  });
  it('idioma da plataforma, com compra → texto de trocar o idioma', () => {
    expect(acct('Necesito que sea en español').allowed).toContain('LANG_PLATFORM');
    expect(acct('My language is going Hindi. I want english').allowed).toContain('LANG_PLATFORM');
  });
  it('pergunta de cobrança só admite explicação da cobrança', () => {
    expect(acct('Me cobraron y quiero saber cómo funciona').allowed).toEqual(['EXP', 'RENEW']);
  });
  it('sem compra: quem está sem dinheiro só recebe VUL/JOB/N10 (nunca PAY)', () => {
    const r = go('No tengo dinero');
    expect(r).toMatchObject({ outcome: 'ai', vulnerable: true });
    expect(r.allowed).not.toContain('PAY');
  });
  it('"Ola" de conta com problema não recebe resposta automática (caso real de 24/11)', () => {
    expect(go('Ola', { panel: loaded({ chargingCount: 2 }) }).reason).toMatch(/Mais de uma/);
    expect(go('Hola', { panel: loaded({ payments: [pay('14/11/2026', 'Educly', '13.90'), pay('14/11/2026', 'Educly', '13.90')] }) }).reason).toMatch(/duplicidade/);
    expect(go('Hola', { panel: loaded() }).outcome).toBe('template');
  });
  it('possíveis correspondências no cartão → não pede dados da compra', () => {
    expect(go('Me cobraron', { panel: notFound({ candidates: true }) }).outcome).toBe('operator');
  });
  it('vazio ou só saudação → pergunta como ajudar (uma vez)', () => {
    expect(go('(sem conteúdo)')).toMatchObject({ outcome: 'template', allowed: ['CPA'] });
    expect(go('Hola, buenos días')).toMatchObject({ outcome: 'template', allowed: ['CPA'] });
    expect(go('Hola', { t: { subject: 'Quiero mi reembolso' }, panel: loaded() })).toMatchObject({ allowed: ['RBR'], cancelLink: 'send' });
    expect(go([client('hola'), agent('¿En qué podemos ayudarte?'), client('hola')]).outcome).toBe('operator');
  });
});

describe('nomes de produto', () => {
  it.each([
    ['Educly', 'subscription'],
    ['Educly.app Suscripcion', 'subscription'],
    ['Educly.app.Abonnement', 'subscription'],
    ['Educly3Day.AddOn', 'addon'],
    ['Educly.Combo.AddOn', 'addon'],
    ['EduclyPremium.AddOn', 'addon'],
    ['Educly Desafio 3 Dias', 'addon'],
    ['EstudioVentas.ES.OneTime', 'addon'],
    ['Sales with AI Challenge - Educly', 'addon'],
    ['Coisa Nova', 'unknown'],
  ])('%s → %s', (product, kind) => {
    expect(paymentKind({ product })).toBe(kind);
  });
});

describe('pedido escondido na citação (caso real de 24/11)', () => {
  const dentro = [
    'Sent from my iPhone',
    '',
    '> On Nov 18, 2026, at 11:27 AM, Ana Prueba <ana.prueba@example.org> wrote:',
    '>',
    '> I want you to credit my account 58.50, I have no idea what this is',
  ].join('\n');
  it('a citação do próprio cliente não é descartada', () => {
    expect(stripBoilerplate(dentro)).toContain('credit my account');
    expect(go(dentro, { t: { subject: 'Re: Cancel', language: 'en' } }).outcome).not.toBe('template');
  });
  it('"Re: Cancel" conta como pedido', () => {
    expect(go('Hello', { t: { subject: 'Re: Cancel', language: 'en' } }).outcome).not.toBe('template');
    expect(go('Hello', { t: { subject: 'Re: Cancel', language: 'en' }, panel: loaded() }).outcome).toBe('cancel_link');
  });
  it('mensagem só com citação que não é nossa → equipe', () => {
    expect(go([client('', { quotedOnly: true })]).reason).toMatch(/só na citação/);
  });
});

describe('utilidades', () => {
  it('limpa rodapé e citação colada', () => {
    expect(stripBoilerplate('Hola\nEnviado desde mi iPhone')).toBe('Hola');
    expect(stripBoilerplate('No quiero\n\nEl lun, 23 nov 2026 Educly <contact@educly.app> escribió:\nTe ofrecemos 60%')).toBe('No quiero');
    expect(isGreetingOnly('Hola buenas tardes')).toBe(true);
    expect(isGreetingOnly('Info')).toBe(false);
  });
  it('a lista só filtra pela regex das Opções (o resto a triagem decide com o ticket aberto)', () => {
    expect(rowExcluded('Refund', '', '')).toBe(false);
    expect(rowExcluded('Demanda legal', '', '')).toBe(false);
    expect(rowExcluded('Parceria', '', 'parceria')).toBe(true);
    expect(rowExcluded('Hola', 'Ticket aberto', '(')).toBe(false);
  });
});
