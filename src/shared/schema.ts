import { z } from 'zod';
import { CASE_IDS } from './cases';

/** A IA escolhe um caso permitido ou devolve para a equipe. */
export const CHOICES = [...CASE_IDS, 'OPERADOR', 'IGNORAR'] as const;

const ChoiceSchema = z.object({
  language: z.string().min(2).max(20),
  main_request: z.string().max(400),
  case_id: z.enum(CHOICES),
  fully_answers: z.boolean(),
  confidence: z.number().min(0).max(100),
  reason: z.string().max(1200),
  response: z.string().max(3000),
});
export type Choice = z.infer<typeof ChoiceSchema>;

const ReviewSchema = z.object({
  approve: z.boolean(),
  problem: z.string().max(1200),
});
export type Review = z.infer<typeof ReviewSchema>;

/** Resposta pronta para a tela: o texto já montado e de onde veio. */
export interface BotReply {
  language: string;
  case_id: string;
  source: 'template' | 'ia';
  summary: string;
  reason: string;
  response: string;
  review?: Review;
}

/** JSON Schema (Structured Outputs: Anthropic, OpenAI e Gemini; sem limites numéricos, que nem todos aceitam). */
export const CHOICE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['language', 'main_request', 'case_id', 'fully_answers', 'confidence', 'reason', 'response'],
  properties: {
    language: { type: 'string' },
    main_request: { type: 'string' },
    case_id: { type: 'string', enum: [...CHOICES] },
    fully_answers: { type: 'boolean' },
    confidence: { type: 'integer' },
    reason: { type: 'string' },
    response: { type: 'string' },
  },
} as const;

export const REVIEW_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['problem', 'approve'],
  properties: {
    problem: { type: 'string' },
    approve: { type: 'boolean' },
  },
} as const;

/** Tolera cercas ```json e texto antes/depois do objeto. */
function parseJson(raw: string): unknown {
  let cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  if (!cleaned.startsWith('{') || !cleaned.endsWith('}')) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) cleaned = cleaned.slice(start, end + 1);
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error('A resposta da IA não é um JSON válido.');
  }
}

export const parseChoice = (raw: string): Choice => ChoiceSchema.parse(parseJson(raw));
export const parseReview = (raw: string): Review => ReviewSchema.parse(parseJson(raw));
