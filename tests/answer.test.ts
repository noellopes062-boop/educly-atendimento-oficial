import { afterEach, describe, expect, it, vi } from 'vitest';
import { answer, stripSignOff } from '../src/shared/llm';
import { RESPONSE_SKILL } from '../src/shared/skill';
import type { ConversationSnapshot } from '../src/shared/types';
import { loaded, NOW, snap } from './helpers';

const CONFIG = { provider: 'anthropic', apiKey: 'sk-ant-test', model: 'claude-haiku-5-5' } as const;
const run = (snapshot: ConversationSnapshot, over = {}) => answer({ config: CONFIG, knowledgeBase: '', snapshot, allowAccountReplies: true, now: NOW, ...over });

type Body = { model: string; system: Array<{ text: string; cache_control?: unknown }>; output_config?: { format: { type: string } }; temperature?: number; messages: Array<{ content: string }> };

/** Responde na ordem: 1ª chamada = escolha, 2ª = revisora. */
function mockAi(...outputs: unknown[]) {
  const bodies: Body[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    bodies.push(JSON.parse(String(init?.body)) as Body);
    const out = outputs[Math.min(bodies.length - 1, outputs.length - 1)];
    return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(out) }] }), { status: 200 });
  });
  return bodies;
}
const choice = (over = {}) => ({ language: 'es', main_request: 'Diz que não tem dinheiro', case_id: 'VUL', fully_answers: true, confidence: 90, reason: '', response: '', ...over });
const OK = { problem: 'ok', approve: true };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('fluxo completo', () => {
  it('escolha + texto fixo + revisora → pode responder', async () => {
    const bodies = mockAi(choice(), OK);
    const { reply, decision } = await run(snap('No tengo dinero por ahora'));
    expect(decision).toEqual({ blocked: false, reasons: [] });
    expect(reply).toMatchObject({ case_id: 'VUL', source: 'template' });
    expect(reply.response).toContain('no es una fuente de ingresos');
    expect(bodies).toHaveLength(2);
  });

  it('Claude: sem temperature (daria 400), com JSON garantido, skill e cache no bloco fixo', async () => {
    const bodies = mockAi(choice(), OK);
    await run(snap('No tengo dinero por ahora'), { knowledgeBase: 'Aviso do dia' });
    expect(bodies[0]).not.toHaveProperty('temperature');
    expect(bodies[0].output_config?.format.type).toBe('json_schema');
    expect(bodies[0].system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(bodies[0].system[0].text).toContain(RESPONSE_SKILL);
    expect(bodies[0].system[0].text).not.toContain('Aviso do dia');
    expect(bodies[0].system[1].text).toContain('Aviso do dia');
  });

  it('a revisora pode usar outro modelo', async () => {
    const bodies = mockAi(choice(), OK);
    await run(snap('No tengo dinero por ahora'), { reviewModel: 'claude-sonnet-5-5' });
    expect(bodies.map((b) => b.model)).toEqual(['claude-haiku-5-5', 'claude-sonnet-5-5']);
  });

  it('a IA vê o assunto, as nossas respostas e a conta', async () => {
    const bodies = mockAi(choice({ case_id: 'OPERADOR', reason: 'x' }));
    const s = snap('¿Qué me cobraron?', { panel: loaded(), t: { subject: 'Cobro' } });
    await run({ ...s, messages: [{ id: 'a', sender: 'agent', by: 'bot', text: 'Hola, somos EDUCLY' }, ...s.messages] });
    const prompt = bodies[0].messages[0].content;
    expect(prompt).toContain('ASSUNTO: "Cobro" (escrito pelo cliente');
    expect(prompt).toContain('EDUCLY (automático');
    expect(prompt).toContain('18/11/2026 — Educly.app Suscripcion — 29.90 USD (assinatura mensal)');
  });

  it('triagem barra antes de gastar IA', async () => {
    const bodies = mockAi(choice());
    const { decision } = await run(snap('Voy a hablar con mi abogado'));
    expect(decision.blocked).toBe(true);
    expect(bodies).toHaveLength(0);
  });

  it('CPA não gasta a escolha: só a revisão rápida', async () => {
    const bodies = mockAi(OK);
    const { reply, decision } = await run(snap('Hola'));
    expect(reply.case_id).toBe('CPA');
    expect(decision.blocked).toBe(false);
    expect(bodies).toHaveLength(1);
  });

  it('caso fora dos permitidos vira "como podemos ajudar"; revisora contra e texto proibido da IA → não sai', async () => {
    mockAi(choice({ case_id: 'RBR' }), OK);
    const fallback = await run(snap('No tengo dinero'));
    expect(fallback.reply.case_id).toBe('HELP');
    expect(fallback.reply.response).toContain('¿Podrías contarnos');
    expect(fallback.decision.blocked).toBe(false);
    vi.restoreAllMocks();
    mockAi(choice(), { problem: 'não atende', approve: false });
    expect((await run(snap('No tengo dinero'))).decision.reasons.join()).toMatch(/Revisora/);
    vi.restoreAllMocks();
    const bodies = mockAi(choice({ case_id: 'INFO', response: '¡Hola! Cuesta 29,90 USD.' }), OK);
    expect((await run(snap('¿Cuánto dura?', { t: { subject: 'x' } }))).decision.reasons.join()).toMatch(/cita valor/);
    expect(bodies).toHaveLength(1); // nem chama a revisora
  });

  it('"no entiendo nada" em resposta a lembrete vira REM (explica o lembrete)', async () => {
    mockAi(choice({ case_id: 'ABOUT' }), OK);
    expect((await run(snap('No entiendo nada'))).reply.case_id).toBe('REM');
  });

  it('recusa e resposta cortada viram erro, nunca envio', async () => {
    for (const stop_reason of ['refusal', 'max_tokens']) {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ stop_reason, content: [] }), { status: 200 }));
      await expect(run(snap('No tengo dinero'))).rejects.toThrow();
      vi.restoreAllMocks();
    }
  });

  it('JSON inválido: tenta uma vez mais e depois erra', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'oi' }] }), { status: 200 }));
    await expect(run(snap('No tengo dinero'))).rejects.toThrow(/JSON/);
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('provedores', () => {
  it.each([
    ['gemini', 'gemini-x', (b: any) => b.generationConfig.responseSchema.type === 'OBJECT' && !JSON.stringify(b.generationConfig.responseSchema).includes('additionalProperties')],
    ['openai', 'gpt-x', (b: any) => b.response_format.type === 'json_schema' && b.temperature === 0],
    ['openrouter', 'openai/gpt-x', (b: any) => b.response_format.type === 'json_object'],
  ] as const)('%s pede JSON', async (provider, model, ok) => {
    let body: unknown;
    let calls = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_u, init) => {
      if (++calls === 1) body = JSON.parse(String(init?.body));
      const text = JSON.stringify(calls === 1 ? choice({ case_id: 'OPERADOR', reason: 'x' }) : OK);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }], choices: [{ message: { content: text } }] }), { status: 200 });
    });
    await run(snap('No tengo dinero'), { config: { provider, apiKey: 'k', model } });
    expect(ok(body)).toBe(true);
  });
});

describe('stripSignOff', () => {
  it('tira a despedida e o nome que a IA insista em pôr', () => {
    expect(stripSignOff('¡Hola!\n\nDura 28 días.\n\nCordialmente,\nGabriel\nEquipo EDUCLY')).toBe('¡Hola!\n\nDura 28 días.');
    expect(stripSignOff('Hi!\n\nIt lasts 28 days.')).toBe('Hi!\n\nIt lasts 28 days.');
  });
});
