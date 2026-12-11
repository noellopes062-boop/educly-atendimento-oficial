import { describe, expect, it } from 'vitest';
import { CASE_IDS, formatDate, productLabel, renderCase, type CaseId } from '../src/shared/cases';
import { evaluate, evaluateChoice, guessLanguage, overlap, unknownLinks } from '../src/shared/policy';
import type { BotReply, Choice } from '../src/shared/schema';
import { RESPONSE_SKILL } from '../src/shared/skill';
import { FULL_LANGS, isFullLang, LANGS, SIMPLE_CASES, type Lang } from '../src/shared/triage';
import type { ConversationSnapshot } from '../src/shared/types';
import { agent, client, loaded, notFound, NOW, pay, snap } from './helpers';

const OPTS = { allowAccountReplies: true };
const reply = (over: Partial<BotReply> = {}): BotReply => ({ language: 'es', case_id: 'INFO', source: 'ia', summary: '', reason: '', response: '¡Hola! 😊\n\nEl curso dura 28 días, unos 15 minutos por día.', ...over });
const check = (r: BotReply, s: ConversationSnapshot, opts = OPTS) => evaluate(r, s, opts, NOW).reasons.join(' | ');
const lead = (text = '¿Cuánto dura el curso?', lang: Lang = 'es') => snap(text, { t: { language: lang, subject: 'Consulta' } });
const template = (id: CaseId, s: ConversationSnapshot): BotReply => ({
  language: s.ticket.language,
  case_id: id,
  source: 'template',
  summary: '',
  reason: '',
  response: renderCase(id, s.ticket.language as Lang, s, NOW) ?? '',
});

describe('textos fixos', () => {
  const account = loaded({ status: 'cancelled', payments: [pay('18/11/2026'), pay('18/10/2026', 'EduclyPremium.AddOn', '29.00'), pay('18/10/2026', 'Educly', '7.90')] });
  const pairs = CASE_IDS.filter((id) => id !== 'INFO').flatMap((id) =>
    (SIMPLE_CASES.includes(id) ? LANGS : FULL_LANGS).map((l) => [id, l] as const),
  );
  it.each(pairs)('%s em %s: idioma certo, sem despedida, sem marcador, só links permitidos', (id, l) => {
    const s = snap('x', { panel: account, t: { language: l } });
    if (id === 'PAY' && l === 'pt') {
      expect(renderCase(id, l, s, NOW)).toBeNull();
      return;
    }
    const text = renderCase(id, l, s, NOW) ?? '';
    expect(text.length).toBeGreaterThan(25);
    expect(text).not.toMatch(/\{|\}|undefined|\bnull\b|NaN|\[/);
    expect(text).not.toMatch(/cordialmente|best regards|cordialement|jessica|gabriel|claude/i);
    expect(unknownLinks(text)).toEqual([]);
    const guessed = guessLanguage(text);
    expect(guessed === null || guessed === l).toBe(true);
    if (!isFullLang(l)) expect(SIMPLE_CASES).toContain(id);
  });

  it('só PAY leva link de inscrição', () => {
    for (const id of CASE_IDS) {
      if (id === 'INFO') continue;
      const text = renderCase(id, 'es', snap('x', { panel: account }), NOW) ?? '';
      expect(/start\.educly\.app/.test(text)).toBe(id === 'PAY');
    }
  });

  it('EXP lista cada pagamento com o tipo certo (Educly3Day.AddOn não é renovação)', () => {
    const s = snap('¿qué me cobraron?', { panel: loaded({ payments: [pay('18/11/2026'), pay('18/10/2026', 'Educly3Day.AddOn', '27.90')] }) });
    const text = renderCase('EXP', 'es', s, NOW) ?? '';
    expect(text).toContain('• 18/11/2026 — Suscripción EDUCLY: 29,90 USD (suscripción mensual)');
    expect(text).toContain('• 18/10/2026 — Desafío de 3 Días: 27,90 USD (pago único, no se renueva)');
    expect(text).toContain('La próxima fecha de cobro que figura en tu cuenta es el 18/12/2026.');
  });

  it('RFP só fora do prazo; RBR só com renovação; a última frase segue a conta e o link', () => {
    const mk = (over: object) => snap('reembolso', { panel: loaded(over) });
    expect(renderCase('RFP', 'es', mk({ firstPurchase: '15/11/2026', payments: [pay('15/11/2026')] }), NOW)).toBeNull(); // dentro do prazo
    expect(renderCase('RBR', 'es', mk({ payments: [pay('18/10/2026')] }), NOW)).toBeNull(); // sem renovação
    const sending = renderCase('RBR', 'en', mk({}), NOW, 'send') ?? '';
    expect(sending).toContain('The 28 days refer to the length of the training program');
    expect(sending).toContain('We are sending you the cancellation link in a separate email');
    expect(sending).toContain('https://educly.app/termos-assinatura');
    expect(renderCase('RBR', 'en', mk({}), NOW, 'sent')).toContain('has already been sent to your email');
    expect(renderCase('RBR', 'en', mk({ status: 'cancelled' }), NOW)).toContain('already cancelled, so there will be no new charges');
  });

  it('ACCESS só cita o e-mail do próprio ticket', () => {
    expect(renderCase('ACCESS', 'es', snap('x', { panel: loaded() }), NOW)).toContain('ana.prueba@example.org');
    expect(renderCase('ACCESS', 'es', snap('x', { panel: loaded({ accountEmail: 'otro@example.org' }) }), NOW)).toBeNull();
  });

  it('EXP não sai com valor faltando', () => {
    expect(renderCase('EXP', 'es', snap('x', { panel: loaded({ payments: [pay('18/11/2026', 'Educly', '')] }) }), NOW)).toBeNull();
  });

  it('datas e nomes', () => {
    expect(formatDate('05/01/2026', 'en')).toBe('January 5, 2026');
    expect(productLabel('Educly.Combo.AddOn', 'es')).toBe('EDUCLY Combo');
    expect(productLabel('Combo: Educly Premium + AI Pack', 'es')).toBe('EDUCLY Premium + AI Pack');
  });
});

describe('travas do texto', () => {
  it('aceita um INFO limpo', () => {
    expect(check(reply(), lead())).toBe('');
  });

  it.each([
    ['promessa de reembolso', 'Te reembolsaremos mañana.', /proibida/],
    ['reembolso total', 'Haremos el reembolso total.', /proibida/],
    ['encaminhar', 'Tu caso fue transferido a otro departamento.', /proibida/],
    ['prometer retorno', 'Vamos a revisar y te avisaremos.', /proibida/],
    ['oferta', 'Te damos 3 meses gratis, gratis por 3 meses.', /oferta fora do fluxo/],
    ['marcador', 'Tu pago del [FECHA] está listo.', /proibida/],
    ['nome de pessoa', 'Soy Jessica y te ayudo.', /proibida/],
    ['nome de IA', 'Soy Claude, tu asistente.', /proibida/],
    ['despedida', 'Claro que sí.\n\nCordialmente,\nAna', /despedida/],
    ['link de fora', 'Mira https://otra.example.com/x', /Link fora/],
    ['cartão', 'Tu tarjeta 4111 1111 1111 1111', /cartão/],
    ['valor inventado', 'Cuesta 29,90 USD por mes.', /cita valor/],
    ['data inventada', 'Empieza el 12/12/2026.', /cita data/],
    ['cobrança no texto da IA', 'Ya fue cobrado y habrá reembolso.', /cobrança/],
    ['outro idioma', 'Hello, the course is for you and it is not a job for the money that you want', /parece estar em/],
    ['vazio', '', /vazia/],
  ])('barra %s', (_n, response, motivo) => {
    expect(check(reply({ response }), lead())).toMatch(motivo);
  });

  it('link de inscrição: só em PAY, para quem pediu, sem compra e não vulnerável', () => {
    expect(check(reply({ response: '¡Hola! Entra aquí https://start.educly.app/esp-sm-controle-27-11' }), lead())).toMatch(/fora do caso PAY/);
    const quer = lead('Quiero empezar, ¿cómo pago?');
    expect(check(template('PAY', quer), quer)).toBe('');
    const naoPediu = lead('¿Cuánto cuesta?');
    expect(check(template('PAY', naoPediu), naoPediu)).toMatch(/não pediu/);
    const semDinheiro = lead('Quiero empezar pero no tengo dinero, ¿cómo pago?');
    expect(check(template('PAY', semDinheiro), semDinheiro)).toMatch(/vulnerável/);
  });

  it('não confirma cancelamento que a conta não mostra', () => {
    const s = snap('Quiero saber', { panel: loaded(), t: { subject: 'x' } });
    expect(check(template('C3', s), s)).toMatch(/conta não mostra/);
  });

  it('a triagem é refeita: o que ela barra não passa por outro caminho', () => {
    const s = lead('Voy a hablar con mi abogado, ¿cuánto dura?');
    expect(check(reply(), s)).toMatch(/Triagem/);
    const doBot = snap('¿Cuánto dura?', { t: { botScheduled: true, subject: 'x' } });
    expect(check(reply(), doBot)).toMatch(/Triagem/);
  });

  it('IA não escreve texto de caso de conta', () => {
    const s = snap('¿Qué me cobraron?', { panel: loaded(), t: { subject: 'x' } });
    expect(check(reply({ case_id: 'EXP', source: 'ia' }), s)).toMatch(/texto fixo/);
    expect(check(template('EXP', s), s)).toBe('');
    expect(check(template('EXP', s), s, { allowAccountReplies: false })).toMatch(/desligadas/);
  });

  it('não repete o que o cliente já recebeu', () => {
    const s0 = lead();
    const texto = template('N10', s0).response;
    const s = snap([client('no es gratis?'), agent(texto), client('pero decía gratis')], { t: { subject: 'x' } });
    expect(check({ ...template('N10', s) }, s)).toMatch(/já recebeu/);
    expect(overlap('uno dos tres cuatro cinco', 'nada que ver con eso para nada')).toBe(0);
  });

  it('cliente em outro idioma que o ticket', () => {
    const s = lead('Hello, I want to know if the course is for you and what is the price of this', 'es');
    expect(check(reply(), s)).toMatch(/cliente escreveu em "en"/);
  });

  it('a revisora reprova', () => {
    expect(check(reply({ review: { approve: false, problem: 'não atende' } }), lead())).toMatch(/Revisora: não atende/);
  });
});

describe('escolha da IA', () => {
  const choice = (over: Partial<Choice> = {}): Choice => ({ language: 'es', main_request: 'x', case_id: 'INFO', fully_answers: true, confidence: 90, reason: '', response: '', ...over });
  const s = lead();
  it('aceita caso permitido com confiança', () => {
    expect(evaluateChoice(choice(), ['INFO'], s)).toEqual([]);
  });
  it.each([
    [{ case_id: 'RBR' as const }, /não é permitido/],
    [{ case_id: 'OPERADOR' as const, reason: 'ver' }, /ver/],
    [{ case_id: 'IGNORAR' as const }, /finalizar/],
    [{ confidence: 40 }, /Confiança baixa/],
    [{ fully_answers: false }, /não responde tudo/],
    [{ language: 'en' }, /escreve em/],
  ])('barra %j', (over, motivo) => {
    expect(evaluateChoice(choice(over), ['INFO'], s).join(' ')).toMatch(motivo);
  });
});

describe('skill', () => {
  it('sem cabeçalho, sem links de fora, sem assinatura de IA e sem e-mail de cliente', () => {
    expect(RESPONSE_SKILL.startsWith('# EDUCLY — padrão de resposta de e-mail')).toBe(true);
    expect(unknownLinks(RESPONSE_SKILL)).toEqual([]);
    expect(RESPONSE_SKILL).not.toMatch(/Jessica Miller|Claude/);
    expect(RESPONSE_SKILL).not.toMatch(/[\w.+-]+@[\w-]+\.\w+/);
  });
});

describe('painel ausente', () => {
  it('nunca diz que não encontrou compra se a consulta falhou', () => {
    const s = snap('Cancel', { panel: notFound({ state: 'unavailable' }), t: { subject: 'x' } });
    expect(check(template('NOPURCHASE', s), s)).toMatch(/Triagem/);
  });
});
