import { describe, expect, it } from 'vitest';
import { buildChoicePrompt, buildReviewPrompt } from '../src/shared/llm';
import { buildMessageKey, fnv1a, maskCardNumbers } from '../src/shared/security';
import { triage } from '../src/shared/triage';
import { NOW, snap } from './helpers';

describe('maskCardNumbers', () => {
  it('oculta números de cartão com espaços, hífens ou sem separador', () => {
    expect(maskCardNumbers('Meu cartão 4111 1111 1111 1111 foi cobrado')).toBe('Meu cartão [DADO_CARTAO_OCULTADO] foi cobrado');
    expect(maskCardNumbers('5500-0000-0000-0004')).toBe('[DADO_CARTAO_OCULTADO]');
    expect(maskCardNumbers('4111111111111111')).toBe('[DADO_CARTAO_OCULTADO]');
  });

  it('não altera números curtos', () => {
    expect(maskCardNumbers('Pedido 12345 e ramal 9876')).toBe('Pedido 12345 e ramal 9876');
  });
});

describe('prompts', () => {
  it('nunca enviam número de cartão à IA', () => {
    const s = snap('Cartão 4111 1111 1111 1111, ajuda!');
    for (const prompt of [buildChoicePrompt(s, triage(s, NOW), NOW), buildReviewPrompt(s, 'INFO', 'x', NOW)]) {
      expect(prompt).not.toContain('4111');
      expect(prompt).toContain('[DADO_CARTAO_OCULTADO]');
    }
  });
});

describe('fnv1a / buildMessageKey', () => {
  it('é determinístico e tem 8 caracteres hexadecimais', () => {
    expect(fnv1a('educly')).toBe(fnv1a('educly'));
    expect(fnv1a('educly')).toMatch(/^[0-9a-f]{8}$/);
    expect(fnv1a('a')).toBe('e40c292c'); // vetor oficial do FNV-1a
  });

  it('muda quando conversa, id ou texto mudam', () => {
    const base = buildMessageKey('/c/1', 'm1', 'oi');
    expect(buildMessageKey('/c/2', 'm1', 'oi')).not.toBe(base);
    expect(buildMessageKey('/c/1', 'm2', 'oi')).not.toBe(base);
    expect(buildMessageKey('/c/1', 'm1', 'olá')).not.toBe(base);
  });
});
