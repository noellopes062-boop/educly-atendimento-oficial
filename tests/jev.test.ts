import { afterEach, describe, expect, it, vi } from 'vitest';
import { CASE_EN, CASE_IDS } from '../src/shared/cases';
import { choiceQuestions, JEV_MODEL, JEV_URL, jevState, parseJev, REVIEW_QUESTIONS } from '../src/shared/jev';
import { answer, testConnection } from '../src/shared/llm';
import { DEFAULT_SETTINGS, migrateToV5, providerConfig } from '../src/shared/storage';
import type { ConversationSnapshot } from '../src/shared/types';
import { agent, client, loaded, NOW, snap } from './helpers';

const CONFIG = { provider: 'jev', apiKey: 'sk-or-test', model: JEV_MODEL } as const;
const run = (snapshot: ConversationSnapshot) => answer({ config: CONFIG, knowledgeBase: '', snapshot, allowAccountReplies: true, now: NOW });

type Body = { model: string; state: Record<string, unknown>; questions: Record<string, { criteria: Record<string, string> }> };
const pick = (choice: string, p: number, rest: Record<string, number> = {}) => ({ type: 'choice', choice, probabilities: { [choice]: p, ...rest } });
const first = (c: string, p = 0.95, person = 0.05, lang = 'es', lp = 0.98) => ({
  answers: { case: pick(c, p), person: pick(person > 0.5 ? 'yes' : 'no', person > 0.5 ? person : 1 - person, person > 0.5 ? {} : { yes: person }), language: pick(lang, lp) },
});
const second = (v = 'ready', p = 0.93) => ({ answers: { verdict: pick(v, p, v === 'ready' ? {} : { ready: 1 - p }) } });

function mockJev(...outputs: unknown[]) {
  const calls: Array<{ url: string; body: Body }> = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(String(init?.body)) as Body });
    return new Response(JSON.stringify(outputs[Math.min(calls.length - 1, outputs.length - 1)]), { status: 200 });
  });
  return calls;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Jev é o padrão', () => {
  it('na instalação nova; quem atualiza mantém o provedor e as chaves', () => {
    expect(DEFAULT_SETTINGS.provider).toBe('jev');
    expect(migrateToV5({ provider: 'anthropic', apiKeys: { anthropic: 'k' } })).toMatchObject({ provider: 'anthropic', apiKeys: { anthropic: 'k' } });
  });
  it('usa a chave da OpenRouter que já existir', () => {
    const s = { ...DEFAULT_SETTINGS, apiKeys: { openrouter: 'sk-or-1' } };
    expect(providerConfig(s)).toMatchObject({ provider: 'jev', apiKey: 'sk-or-1', model: JEV_MODEL });
    expect(providerConfig({ ...s, apiKeys: { openrouter: 'a', jev: 'b' } }).apiKey).toBe('b');
  });
});

describe('fluxo com o Jev', () => {
  it('escolhe, o código escreve, revisa → pode responder', async () => {
    const calls = mockJev(first('VUL'), second());
    const { reply, decision } = await run(snap('No tengo dinero por ahora'));
    expect(decision).toEqual({ blocked: false, reasons: [] });
    expect(reply).toMatchObject({ case_id: 'VUL', source: 'template' });
    expect(calls.map((c) => c.url)).toEqual([JEV_URL, JEV_URL]);
    expect(calls[0].body.model).toBe(JEV_MODEL);
    expect(calls[1].body.state.draft_reply).toContain('no es una fuente de ingresos');
  });

  it('só oferece os casos permitidos e nunca INFO (o Jev não escreve)', () => {
    const q = choiceQuestions(['APP', 'INFO', 'VUL']);
    expect(Object.keys(q.case.criteria)).toEqual(['APP', 'VUL', 'TEAM', 'IGNORE']);
    for (const id of CASE_IDS) expect(CASE_EN[id].length).toBeGreaterThan(20);
    expect(Object.keys(REVIEW_QUESTIONS.verdict.criteria)).toContain('ready');
  });

  it.each([
    ['dúvida no caso', first('VUL', 0.6)],
    ['precisa de pessoa', first('VUL', 0.95, 0.8)],
    ['nada serve', first('TEAM')],
    ['finalizar com pouca certeza', first('IGNORE', 0.5)],
  ])('%s, sem cobrança nem risco → pergunta como podemos ajudar', async (_n, out) => {
    const calls = mockJev(out, second());
    const { reply, decision } = await run(snap('No tengo dinero por ahora'));
    expect(reply.case_id).toBe('HELP');
    expect(decision.blocked).toBe(false);
    expect(calls).toHaveLength(2); // a pergunta passa pela revisão rápida
  });

  it.each([
    ['idioma incerto', first('VUL', 0.95, 0.05, 'es', 0.4), /idioma/],
    ['outro idioma', first('VUL', 0.95, 0.05, 'pt'), /escreve em "pt"/],
    ['não precisa de resposta', first('IGNORE'), /finalizar sem responder/],
  ])('%s → equipe', async (_n, out, motivo) => {
    const calls = mockJev(out, second());
    const { decision } = await run(snap('No tengo dinero por ahora'));
    expect(decision.reasons.join()).toMatch(motivo);
    expect(calls).toHaveLength(1);
  });

  it.each(['incomplete', 'off_target', 'needs_person', 'no_reply'])('revisora diz %s → equipe', async (v) => {
    mockJev(first('VUL'), second(v, 0.9));
    expect((await run(snap('No tengo dinero por ahora'))).decision.reasons.join()).toMatch(/Revisora/);
  });

  it('revisora sem convicção: texto da conta não sai; texto só informativo sai', async () => {
    mockJev(first('ACCESS'), second('ready', 0.45));
    expect((await run(snap('¿Cómo entro al curso?', { panel: loaded(), t: { subject: 'Consulta' } }))).decision.reasons.join()).toMatch(/Revisora/);
    vi.restoreAllMocks();
    mockJev(first('VUL'), second('ready', 0.45));
    expect((await run(snap('No tengo dinero por ahora'))).decision.blocked).toBe(false);
    vi.restoreAllMocks();
    mockJev(first('VUL'), second('ready', 0.2));
    expect((await run(snap('No tengo dinero por ahora'))).decision.blocked).toBe(true);
  });

  it('caso fora dos permitidos, resposta faltando ou fora do formato → erro ou equipe, nunca envio', async () => {
    mockJev(first('R4C'), second());
    await expect(run(snap('No tengo dinero'))).rejects.toThrow(/formato/);
    vi.restoreAllMocks();
    mockJev({ answers: { case: pick('VUL', 0.9) } });
    await expect(run(snap('No tengo dinero'))).rejects.toThrow(/formato/);
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"error":{"message":"sem crédito"}}', { status: 402 }));
    await expect(run(snap('No tengo dinero'))).rejects.toThrow(/402/);
  });

  it('a triagem continua na frente: risco nem chega ao Jev', async () => {
    const calls = mockJev(first('VUL'), second());
    expect((await run(snap('Voy a hablar con mi abogado'))).decision.blocked).toBe(true);
    expect(calls).toHaveLength(0);
  });
});

describe('o que vai para o Jev', () => {
  it('só o necessário, sem cartão, sem e-mail do cliente e sem o nome', () => {
    const s = snap([client('¿Cómo entro?'), agent('Hola, somos EDUCLY'), client('Mi tarjeta es 4111 1111 1111 1111')], { panel: loaded(), t: { subject: 'Acceso' } });
    const state = JSON.stringify(jevState(s, NOW));
    expect(state).not.toContain('4111');
    expect(state).not.toContain('ana.prueba');
    expect(state).not.toContain('Ana Prueba');
    expect(state).toContain('"customer_subject":"Acceso"');
    expect(state).toContain('previous_message_from_us":"Hola, somos EDUCLY');
    expect(state).toContain('active subscription');
  });
  it('assunto de e-mail nosso não vira pedido do cliente', () => {
    const state = jevState(snap('¿Por qué?'), NOW);
    expect(state).not.toHaveProperty('customer_subject');
    expect(state.replying_to_our_email_with_subject).toBe('Re: tu pedido sigue trabado');
  });
});

describe('parseJev', () => {
  const q = choiceQuestions(['VUL']);
  it('sem probabilities usa confidence; sem os dois, rejeita', () => {
    const ok = { answers: { case: { type: 'choice', choice: 'VUL', confidence: 0.8 }, person: pick('no', 0.9), language: pick('es', 0.9) } };
    expect(parseJev(ok, q)?.case.probabilities.VUL).toBe(0.8);
    expect(parseJev({ answers: { ...ok.answers, case: { type: 'choice', choice: 'VUL' } } }, q)).toBeNull();
    expect(parseJev({ answers: { ...ok.answers, case: pick('INVENTADO', 0.9) } }, q)).toBeNull();
    expect(parseJev('oi', q)).toBeNull();
  });
});

it('testar conexão chama o Jev', async () => {
  const calls = mockJev({ answers: { q: pick('yes', 0.99) } });
  await testConnection(CONFIG);
  expect(calls[0].url).toBe(JEV_URL);
});
