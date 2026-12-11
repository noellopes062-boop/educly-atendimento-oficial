import { CASE_EN, FREE_TEXT_CASES, type CaseId } from './cases';
import { computeFacts } from './facts';
import { LlmError, post } from './http';
import type { ProviderConfig } from './providers';
import type { Choice, Review } from './schema';
import { maskCardNumbers } from './security';
import { isOwnSubject } from './signals';
import { pendingOf, type TriageResult } from './triage';
import type { ConversationSnapshot } from './types';

/**
 * Jev (TypeSafe, pela OpenRouter): modelo de DECISÃO. Não escreve texto: recebe um estado e perguntas com opções e
 * devolve a probabilidade de cada opção. É o padrão da extensão (24/11/2026): escolhe o caso e revisa; quem escreve é o
 * código, com os textos aprovados.
 *
 * Mesmo endpoint e modelo do Auxílio por IA do PVendas (supabase/functions/_shared/auxilio/jev.ts). Duas regras do
 * fabricante: instruções em inglês (onde ele é mais forte) e só o contexto necessário (detalhe sobrando piora).
 */

export const JEV_URL = 'https://openrouter.ai/api/alpha/decisions';
/** Id datado: o endpoint é alfa e o alias poderia mudar o comportamento sem aviso. */
export const JEV_MODEL = 'typesafe/jev-1.13-20260917';

/** Probabilidades mínimas/máximas para responder sozinho (medidas em 24/11 com tickets reais). */
export const JEV_LIMITS = {
  /** Casos que falam da conta, pedem dados ou levam link de inscrição. */
  strict: { caseMin: 0.75, personMax: 0.3, readyMin: 0.5 },
  /** Textos só informativos: não falam da conta, não recusam nada, não levam link. */
  info: { caseMin: 0.75, personMax: 0.5, readyMin: 0.25 },
  languageMin: 0.6,
  /** Revisão rápida: barra só se a revisora acha (com esta certeza) que o texto responde outra coisa. */
  quickOffTargetMax: 0.6,
} as const;

/** Na dúvida da revisora, estes textos não prejudicam: só esclarecem. */
const INFO_ONLY: readonly CaseId[] = [
  'CPA',
  'REM',
  'N10',
  'VUL',
  'JOB',
  'ABOUT',
  'NOPURCHASE',
  'NO_INTEREST',
  'APP',
  'DURATION',
  'CERT',
  'LIVE',
  'LANGS',
  'PRICE',
  'COUNTRY',
  'HOW',
  'METHODS',
  'CONTACT',
  'INVOICE',
  'LANG_PLATFORM',
  'RESET_CACHE',
  'SCREENSHOT',
  'INACTIVE_ACCOUNT',
];
const limitsOf = (id: string) => (INFO_ONLY.includes(id as CaseId) ? JEV_LIMITS.info : JEV_LIMITS.strict);

export interface JevQuestion {
  type: 'choice';
  instructions: string;
  /** opção → o que ela quer dizer */
  criteria: Record<string, string>;
}

export interface JevAnswer {
  choice: string;
  probabilities: Record<string, number>;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Confere CADA pergunta: sem resposta, de outro tipo ou com opção que não foi oferecida → null (fica com a equipe). */
export function parseJev(raw: unknown, questions: Record<string, JevQuestion>): Record<string, JevAnswer> | null {
  if (!isRecord(raw) || !isRecord(raw.answers)) return null;
  const out: Record<string, JevAnswer> = {};
  for (const [key, q] of Object.entries(questions)) {
    const a = raw.answers[key];
    if (!isRecord(a) || a.type !== 'choice' || typeof a.choice !== 'string') return null;
    if (!Object.prototype.hasOwnProperty.call(q.criteria, a.choice)) return null;
    const probabilities: Record<string, number> = {};
    if (isRecord(a.probabilities)) {
      for (const [k, v] of Object.entries(a.probabilities)) {
        const n = num(v);
        if (n !== null && Object.prototype.hasOwnProperty.call(q.criteria, k)) probabilities[k] = n;
      }
    }
    if (probabilities[a.choice] === undefined) {
      const confidence = num(a.confidence);
      if (confidence === null) return null;
      probabilities[a.choice] = confidence;
    }
    out[key] = { choice: a.choice, probabilities };
  }
  return out;
}

export async function callJev(
  cfg: ProviderConfig,
  state: unknown,
  questions: Record<string, JevQuestion>,
): Promise<Record<string, JevAnswer>> {
  const raw = await post(
    JEV_URL,
    { Authorization: `Bearer ${cfg.apiKey}`, 'X-Title': 'EDUCLY PVendas Assistente' },
    { model: cfg.model || JEV_MODEL, state, questions },
    20_000,
    'o Jev',
  );
  const answers = parseJev(raw, questions);
  if (!answers) throw new LlmError('O Jev devolveu uma resposta fora do formato.');
  return answers;
}

/* ---------- perguntas ---------- */

const WHO =
  'A person wrote this email to the support of EDUCLY, a paid online course (monthly subscription that renews by itself) to learn how to use artificial intelligence. The email may be in any language.';

const LANGUAGES = {
  es: 'Spanish',
  en: 'English',
  fr: 'French',
  hi: 'Hindi',
  it: 'Italian',
  ja: 'Japanese',
  pl: 'Polish',
  th: 'Thai',
  ko: 'Korean',
  de: 'German',
  pt: 'Portuguese',
  other: 'any other language, or impossible to tell',
};

export function choiceQuestions(allowed: readonly CaseId[]): Record<string, JevQuestion> {
  const options = allowed.filter((id) => !FREE_TEXT_CASES.includes(id));
  const allowsExp = options.includes('EXP');
  const allowsTech = options.includes('RESET_CACHE') || options.includes('SCREENSHOT');
  const allowsPde = options.includes('PDE');
  const allowsLa = options.includes('LA');
  const personYesParts: string[] = [
    'it is angry, threatens or accuses',
    'insists on something already asked',
    ...(!allowsExp && !allowsPde ? ['denies having bought, authorized or recognized a charge'] : []),
    'says they cancelled, tried to cancel or asked to cancel before',
    ...(!allowsTech ? ['reports that the platform, a lesson or a payment failed'] : ['reports that a payment failed']),
    'gives an amount, a date, a receipt or another email address',
    'or asks for a change in the account',
  ];
  const notes: string[] = [];
  if (allowsExp) notes.push('merely saying they do not recognize or do not remember a charge does NOT require a person when EXP is offered');
  if (allowsTech) notes.push('reporting a loading, cache, login or lesson screen issue does NOT require a person when RESET_CACHE or SCREENSHOT is offered');
  if (allowsPde) notes.push('saying they bought or were charged under another email without threats or anger does NOT require a person when PDE is offered');
  if (allowsLa) notes.push('saying they did not receive the access email/password or asking to resend login access does NOT require a person when LA is offered');
  const personYes = `${personYesParts.join('; ')}${notes.length ? ` (${notes.join('; ')})` : ''}`;
  const personNo =
    'anything else: short messages, greetings, having no money, finding it expensive, looking for a job, refusing, being surprised that it is not free, not understanding an automatic email, asking what a charge is or saying they do not recognize a charge without threats or anger, a simple question about the product or about how to pay or enter, a platform/loading/lesson issue when RESET_CACHE or SCREENSHOT is offered, or a plain request to cancel, for a refund or for information';
  return {
    case: {
      type: 'choice',
      instructions: `${WHO} Choose what the customer means in customer_message (and in customer_subject, if any). Use previous_message_from_us only to understand what it refers to. Choose TEAM if no option describes everything the customer says or asks, or if it could mean two different things.`,
      criteria: {
        ...Object.fromEntries(options.map((id) => [id, CASE_EN[id]])),
        TEAM: 'none of the other options describes all of it, it asks for something else too, or the meaning is not clear',
        IGNORE: 'it only thanks, reacts, says no or not interested without asking anything, or is advertising or unrelated to EDUCLY',
      },
    },
    person: {
      type: 'choice',
      instructions: `${WHO} Decide whether a person of the team must read it before any standard reply is sent.`,
      criteria: {
        yes: personYes,
        no: personNo,
      },
    },
    language: { type: 'choice', instructions: 'In which language did the customer write customer_message (or customer_subject, if the message is empty)?', criteria: LANGUAGES },
  };
}

export function reviewQuestions(caseId?: CaseId): Record<string, JevQuestion> {
  const isExp = caseId === 'EXP';
  const isTech = caseId === 'RESET_CACHE' || caseId === 'SCREENSHOT';
  const isPde = caseId === 'PDE';
  const isInactive = caseId === 'INACTIVE_ACCOUNT';
  const isLa = caseId === 'LA';
  const extraGuidance = [
    isExp && 'For EXP, explaining the verified account payments and how the monthly subscription works is the approved reply when a customer asks about or does not recognize a charge.',
    isTech && 'For RESET_CACHE or SCREENSHOT, guiding cache reset or asking for a screenshot is the approved first step when a customer reports a technical, loading, login or lesson issue.',
    isPde && 'For PDE, asking for the purchase lookup details is the approved first step when no purchase is found under this email.',
    isInactive && 'For INACTIVE_ACCOUNT, explaining that the subscription is canceled/inactive is the approved reply when an ex-subscriber asks about access.',
    isLa && 'For LA, resending the EDUCLY access email/magic link is the approved action when an active customer says they did not receive their login email/password or asks to resend access.',
  ]
    .filter(Boolean)
    .join(' ');
  const needsPerson = isExp
    ? 'the customer threatens, accuses of fraud, reports a technical problem, or needs an action that only a person can do (merely not recognizing or asking about a charge is already handled by draft_reply)'
    : isTech
      ? 'the customer threatens, accuses of fraud, asks for a refund/cancellation, or needs a manual account action (the technical/loading/lesson issue is already handled by draft_reply)'
      : isPde
        ? 'the customer threatens, accuses of fraud, or already provided receipt/email details that a person must look up'
        : isInactive
          ? 'the customer threatens, accuses of fraud, asks for a refund, or needs a manual account action'
          : isLa
            ? 'the customer threatens, accuses of fraud, asks to change email, reports a payment issue, or asks for a refund/cancellation (resending access is already handled by draft_reply)'
            : 'the customer complains, insists, threatens, denies a purchase or charge, reports a problem, or needs an action that only a person can do';
  return {
    verdict: {
      type: 'choice',
      instructions: `${WHO} draft_reply is the standard reply that would be sent automatically, with nobody checking it. Judge only whether it is the right reply to customer_message (and customer_subject). Facts about the product and about the account in draft_reply are already verified. It is right for draft_reply to add general facts (that EDUCLY is a paid monthly course, that it is not a job or an income, that the email was an automatic reminder, that nothing was bought).${extraGuidance ? ` ${extraGuidance}` : ''} Do not judge tone, length, greeting or signature.`,
      criteria: {
        ready: 'draft_reply responds to what the customer says or asks, leaves no request unanswered and cannot harm them',
        incomplete: 'draft_reply leaves something the customer asked without an answer',
        off_target: 'draft_reply responds to something the customer did not say or ask',
        needs_person: needsPerson,
        no_reply: 'the message needs no reply (it only thanks, reacts, refuses or is advertising)',
      },
    },
  };
}

export const REVIEW_QUESTIONS: Record<string, JevQuestion> = reviewQuestions();

/* ---------- estado ---------- */

function account(s: ConversationSnapshot, now: Date): string {
  const f = computeFacts(s.panel, now);
  if (f.state === 'not_found') return 'no purchase exists under this email';
  const status = { active: 'active subscription', scheduled: 'subscription already cancelled, access until the end of the period', cancelled: 'subscription cancelled', past_due: 'payment overdue', unknown: 'unknown' }[f.status];
  return `customer; ${status}; first purchase ${f.daysSinceFirstPurchase ?? '?'} days ago; ${s.panel.payments.length} payment(s)`;
}

export function jevState(s: ConversationSnapshot, now: Date): Record<string, unknown> {
  const lastAgent = [...s.messages].reverse().find((m) => m.sender === 'agent');
  const own = isOwnSubject(s.ticket.subject);
  return {
    customer_message: maskCardNumbers(pendingOf(s)).slice(0, 3000) || '(empty)',
    ...(s.ticket.subject ? (own ? { customer_subject: s.ticket.subject } : { replying_to_our_email_with_subject: s.ticket.subject }) : {}),
    previous_message_from_us: lastAgent ? maskCardNumbers(lastAgent.text).slice(0, 1500) : null,
    account: account(s, now),
  };
}

/* ---------- decisões ---------- */

const pct = (p: number): string => `${Math.round(p * 100)}%`;

/** Escolhe o caso. Abaixo das probabilidades mínimas, OPERADOR. */
export async function jevChoose(cfg: ProviderConfig, s: ConversationSnapshot, tri: TriageResult, now: Date): Promise<Choice> {
  const a = await callJev(cfg, jevState(s, now), choiceQuestions(tri.allowed));
  const p = a.case.probabilities[a.case.choice];
  const person = a.person.probabilities.yes ?? (a.person.choice === 'yes' ? 1 : 0);
  const limits = limitsOf(a.case.choice);
  // "Info", "Cancel", "No": curto demais para saber o idioma; vale o do ticket (japonês/tailandês contam por caracteres).
  const pending = pendingOf(s);
  const spaceless = pending.match(/[\u3040-\u30FF\u4E00-\u9FFF\u0E00-\u0E7F]/g);
  const tooShort = spaceless ? spaceless.length < 6 : (pending.match(/[\p{L}\p{M}]+/gu) ?? []).length < 4;
  const language = tooShort ? s.ticket.language : a.language.choice;
  const languageP = tooShort ? 1 : a.language.probabilities[a.language.choice];
  const base = { language, main_request: `Jev: ${a.case.choice} ${pct(p)}, precisa de pessoa ${pct(person)}`, fully_answers: true, confidence: Math.round(p * 100), response: '' };
  const team = (reason: string): Choice => ({ ...base, case_id: 'OPERADOR', reason });

  if (a.case.choice === 'IGNORE') return { ...base, case_id: 'IGNORAR', reason: `não precisa de resposta (${pct(p)})` };
  if (a.case.choice === 'TEAM') return team('Nenhum texto pronto atende o que o cliente diz: ler e responder');
  if (p < limits.caseMin) return team(`Em dúvida sobre o que o cliente quer (${a.case.choice} ${pct(p)}): ler e responder`);
  if (person > limits.personMax) return team(`Parece precisar de uma pessoa (${pct(person)}); o mais perto é ${a.case.choice}`);
  if (languageP < JEV_LIMITS.languageMin) return team(`Em dúvida sobre o idioma (${a.language.choice} ${pct(languageP)})`);
  return { ...base, case_id: a.case.choice as CaseId, reason: '' };
}

const VERDICT_PT: Record<string, string> = {
  incomplete: 'deixa algo sem resposta',
  off_target: 'responde outra coisa ou supõe o que o cliente não disse',
  needs_person: 'o caso precisa de uma pessoa',
  no_reply: 'não precisava de resposta',
};

/** Revisa o texto que sairia. `quick`: casos de passo fixo; só barra o texto que responde outra coisa. */
export async function jevReview(cfg: ProviderConfig, s: ConversationSnapshot, caseId: CaseId, response: string, now: Date, quick = false): Promise<Review> {
  const a = await callJev(cfg, { ...jevState(s, now), draft_reply: response.slice(0, 3000) }, reviewQuestions(caseId));
  if (quick) {
    const offTarget = a.verdict.probabilities.off_target ?? (a.verdict.choice === 'off_target' ? 1 : 0);
    const approve = offTarget < JEV_LIMITS.quickOffTargetMax;
    return { approve, problem: approve ? 'ok' : `${VERDICT_PT.off_target} (${pct(offTarget)})` };
  }
  const ready = a.verdict.probabilities.ready ?? (a.verdict.choice === 'ready' ? 1 : 0);
  const person = a.verdict.probabilities.needs_person ?? 0;
  const limits = limitsOf(caseId);
  const approve = ready >= limits.readyMin && person <= 0.3 && a.verdict.choice !== 'needs_person' && (limits === JEV_LIMITS.info || a.verdict.choice === 'ready');
  return { approve, problem: approve ? 'ok' : `${VERDICT_PT[a.verdict.choice] ?? 'em dúvida'} (aprovação ${pct(ready)})` };
}
