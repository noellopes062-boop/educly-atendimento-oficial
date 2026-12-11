import { ACCOUNT_CASES, CASE_IDS, FREE_TEXT_CASES, isStartLink, OFFER_CASES, type CaseId } from './cases';
import { computeFacts } from './facts';
import type { BotReply, Choice } from './schema';
import { has } from './signals';
import { clientTextOf, normalizeLang, pendingOf, triage, type Lang } from './triage';
import type { ConversationSnapshot } from './types';
import { normalizeText, URL_RE } from './utils';
import { allowedLinksFor, DEFAULT_CUSTOMIZATION, DEFAULT_VARS, type BotCustomization, type BotVariables } from './variables';

/**
 * Travas determinísticas: valem mais que a IA. Um motivo já basta para não enviar.
 */

export const MIN_CONFIDENCE = 60;

/** Frases que resposta nenhuma pode conter. */
const FORBIDDEN_RE = new RegExp(
  [
    // encaminhar / transferir / prometer retorno
    'transferid[oa]|transferred|transf[ée]r[ée]|encaminhad|encaminad|escalad[oa]|escalated|derivad[oa]|otro departamento|another team|autre [ée]quipe',
    'ya (lo )?(pasamos|enviamos|informamos|anotamos)|we (have )?(noted|forwarded|informed)|nous avons (transmis|not[ée])',
    'vamos a (revisar|verificar)|revisaremos tu (solicitud|pedido)|te (avisaremos|contactaremos)|we will (check|review|get back|contact)|nous (allons|reviendrons)',
    // confirmar/prometer reembolso
    'reembolso (total|integral|completo)|full refund|remboursement (total|int[ée]gral)',
    '(hemos|fue|ha sido|ser[aá]) (reembolsad|procesad|devuelt)|(has been|was|will be) (refunded|processed)|a [ée]t[ée] (rembours|trait)',
    'le reembolsaremos|te reembolsaremos|we will refund|nous rembourserons',
    // marcadores e notas
    '\\bobs\\.|nota para|note to|\\[[^\\]]*\\]|\\{\\{|\\}\\}|undefined|\\bnull\\b|\\bNaN\\b',
    // identidade
    'claude|anthropic|chatgpt responde|as an ai|como (una )?ia\\b|jessica|gabriel|arthur|m[aá]rcia',
  ].join('|'),
  'i',
);

/** Ofertas: só os textos aprovados do fluxo de reembolso (O1/O2/O3/O4/O_PREMIUM/RS) podem falar disso. */
const OFFER_RE =
  /gratis por|free for \d|gratuit pendant|meses gr[aá]tis|months free|mois gratuit|mesi gratuiti|monate kostenlos|miesi[eę]cy bezp[lł]atn|か月無料|개월 무료|เดือนฟรี|महीने मु[फ़फ]्त|60 ?%|descuento de|discount of|us\$ ?0\b|ai pack (como (um |un )?benef[ií]cio|as a benefit)/i;

/** Despedida: o PVendas já assina com o atendente logado. */
const SIGN_OFF_RE =
  /\n\s*(cordialmente|atenciosamente|abra[cç]os|best regards|kind regards|regards|cordialement|atentamente|saludos|sincerely|cordiali saluti|distinti saluti|mit freundlichen gr[uü](?:ß|ss)en|viele gr[uü](?:ß|ss)e|pozdrawiam|z powa[zż]aniem)\s*,?\s*(\n|$)/i;

const CANCEL_CONFIRM_RE =
  /(ha sido|fue|est[aá]|figura como|se encuentra) (ya )?cancelad|(foi|est[aá]|consta como) (j[aá] )?cancelad|(has been|was|is) (already )?cancel|a [ée]t[ée] annul|est (d[ée]j[aà] )?annul|risulta gi[aà] annullat|ist bereits gek[uü]ndigt|zosta[lł]a ju[zż] anulowana|キャンセル済み|すでに解約|이미 취소되었|ยกเลิกแล้ว|रद्द हो चुकी/i;

const CARD_RE = /\b(?:\d[ -]*?){13,19}\b/;
const UNRESOLVED_VAR_RE = /\{[A-Za-z0-9_]*\}/;
const MONEY_RE = /(?:US\$|\$|€|£)\s?\d|\d[.,]\d{2}\s?(?:USD|EUR|CAD|MXN|COP|PEN|CLP|BRL|GBP|d[oó]lares|dollars|euros?)/i;
const DATE_RE = /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}\b/i;

export function unknownLinks(text: string, vars: BotVariables = DEFAULT_VARS): string[] {
  const allowed = allowedLinksFor(vars);
  return (text.match(URL_RE) ?? [])
    .map((url) => url.replace(/[.,;:!?]+$/, ''))
    .filter((url) => !allowed.includes(url));
}

/* ---------- idioma (scripts únicos + palavras muito frequentes) ---------- */

const STOPWORDS: Record<string, RegExp> = {
  es: /\b(el|la|los|las|que|de|en|con|para|por|tu|una|es|no|se|mi|mis|del|al|lo|muy|pero|hola|gracias|quiero|tengo|usted|ustedes)\b/g,
  en: /\b(the|and|you|your|for|with|this|that|is|are|not|to|of)\b/g,
  fr: /\b(le|la|les|des|vous|votre|est|pour|avec|une|pas|ton|nous|et)\b/g,
  // só palavras que não existem em espanhol: português nunca passa por espanhol
  pt: /\b(o|os|as|em|com|voce|voces|nao|sao|um|uma|do|da|dos|das|pelo|pela|pelos|pelas|meu|minha|nosso|nossa|tambem|assinatura|cobranca|cobrancas|pagamento|pagamentos|acesso|obrigad[oa]|ola|pode|estao|fazer|ainda|precisar)\b/g,
  // distintivas do italiano, alemão e polonês (sem sobreposição pesada com es/en/fr)
  it: /\b(il|lo|gli|della|dei|delle|degli|nel|nella|nelle|sul|sulla|su|dal|dalla|che|non|per|senza|gia|come|hai|sono|sei|siamo|puoi|puo|grazie|ciao|buongiorno|vorrei|voglio|questo|questa|anche|tutto|tutti|tuo|tua|nostro|nostra|abbiamo|stato|essere|sempre|ogni|dove|quando|perche|stesso|stessa|pagina|acquisto|abbonamento|pagamento|corso|accedi|trova|direttamente)\b/g,
  de: /\b(der|die|das|den|dem|des|ein|eine|einem|einen|einer|und|oder|nicht|ist|sind|fur|mit|auf|aus|bei|nach|von|zu|zum|zur|ich|sie|du|wir|ihr|ihre|dein|deine|mein|meine|haben|kann|kannst|konnen|mochte|bitte|danke|hallo|guten|wie|was|wann|wo|auch|noch|nur|aber|wenn|uber|wird|werden|sich|kurs|abo|zahlung)\b/g,
  pl: /\b(nie|jest|sa|czy|jak|sie|dla|przez|oraz|ale|lub|jesli|jezeli|mozesz|mozna|masz|mam|chce|prosze|dziekuje|dzieki|dzien|dobry|czesc|witam|twoj|twoja|twoje|nasz|nasza|nasze|tego|tej|tym|ktory|ktora|ktore|bedzie|zostal|zostala|przed|bez|tylko|juz|wszystko|wszystkie|gdzie|kiedy|ile|jakie|moim|moja|twoim|twojej|naszej|kurs|kursu|subskrypcja|subskrypcji|platnosc|platnosci|dostep|platformie|przegladarki)\b/g,
};

/** `min`: quantas palavras típicas bastam (4 = com segurança; 1 = só para desempatar um rótulo inválido). */
export function guessLanguage(text: string, min = 4): string | null {
  const withoutUrls = text.replace(URL_RE, ' ').replace(/\bEDUCLY\b/gi, ' ');
  const threshold = min === 1 ? 2 : 4;
  const kana = (withoutUrls.match(/[\u3040-\u30FF]/g) ?? []).length;
  const ja = kana > 0 ? kana + (withoutUrls.match(/[\u4E00-\u9FFF]/g) ?? []).length : 0;
  const ko = (withoutUrls.match(/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/g) ?? []).length;
  const hi = (withoutUrls.match(/[\u0900-\u097F]/g) ?? []).length;
  const th = (withoutUrls.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const scriptScores: Array<readonly [string, number]> = [
    ['ja', ja],
    ['ko', ko],
    ['hi', hi],
    ['th', th],
  ];
  scriptScores.sort((a, b) => b[1] - a[1]);
  if (scriptScores[0][1] >= threshold) {
    const latinWords = (withoutUrls.match(/[a-zA-Z]{2,}/g) ?? []).length;
    if (scriptScores[0][1] >= latinWords) return scriptScores[0][0];
  }

  const t = normalizeText(withoutUrls);
  const scores = Object.entries(STOPWORDS).map(([l, r]) => [l, (t.match(r) ?? []).length] as const);
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] >= min && scores[0][1] > scores[1][1] * 1.4 ? scores[0][0] : null;
}

/* ---------- repetição ---------- */

function shingles(text: string): Set<string> {
  const cleaned = normalizeText(text).replace(URL_RE, ' ');
  const out = new Set<string>();
  const words = cleaned.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  if (words.length >= 4) {
    for (let i = 0; i + 4 <= words.length; i++) out.add(words.slice(i, i + 4).join(' '));
    return out;
  }
  // Scripts sem espaço entre palavras (japonês, tailandês): n-gramas de caracteres.
  const chars = cleaned.replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  if (chars.length >= 12) {
    for (let i = 0; i + 6 <= chars.length; i++) out.add(chars.slice(i, i + 6));
  }
  return out;
}

/** Quanto da resposta nova já está numa mensagem nossa (0 a 1). */
export function overlap(response: string, previous: string): number {
  const a = shingles(response);
  if (!a.size) return 0;
  const b = shingles(previous);
  let hit = 0;
  a.forEach((x) => {
    if (b.has(x)) hit++;
  });
  return hit / a.size;
}

/* ---------- decisão ---------- */

export interface PolicyOptions {
  allowAccountReplies: boolean;
  customization?: BotCustomization;
}

export interface Decision {
  /** true = não envia; a conversa fica com a equipe, em silêncio. */
  blocked: boolean;
  reasons: string[];
}

/** Confere a escolha da IA antes de montar o texto. */
export function evaluateChoice(choice: Choice, allowed: readonly CaseId[], s: ConversationSnapshot): string[] {
  const reasons: string[] = [];
  if (choice.case_id === 'OPERADOR') reasons.push(choice.reason || 'A IA deixou com a equipe');
  else if (choice.case_id === 'IGNORAR') reasons.push(`Sugestão: finalizar sem responder (${choice.reason})`);
  else if (!allowed.includes(choice.case_id)) reasons.push(`Caso ${choice.case_id} não é permitido para esta conta/mensagem`);
  if (choice.confidence < MIN_CONFIDENCE) reasons.push(`Confiança baixa (${choice.confidence}): ${choice.main_request}`);
  if (!choice.fully_answers) reasons.push(`O caso não responde tudo que o cliente pediu: ${choice.main_request}`);
  const lang = normalizeLang(choice.language);
  const ticketLang = normalizeLang(s.ticket.language);
  if (lang !== ticketLang) reasons.push(`O cliente escreve em "${choice.language}" e o ticket está em "${s.ticket.language}"`);
  return reasons;
}

/** Valida um texto já renderizado (usado no editor das Opções para aviso imediato antes de salvar). */
export function validateCustomText(caseId: CaseId, lang: Lang, renderedText: string, customization?: BotCustomization): string[] {
  const vars = (customization ?? DEFAULT_CUSTOMIZATION).vars;
  const text = renderedText.trim();
  const reasons: string[] = [];
  if (!text) reasons.push('Resposta vazia');
  if (text.length > 2500) reasons.push('Resposta longa demais (máximo 2.500 caracteres)');
  const unresolved = text.match(UNRESOLVED_VAR_RE);
  if (unresolved) reasons.push(`Variável não reconhecida ou incompleta: ${unresolved[0]}`);
  if (FORBIDDEN_RE.test(text)) reasons.push('Contém frase proibida (promessa, transferência, marcador ou nome)');
  if (!OFFER_CASES.includes(caseId) && OFFER_RE.test(text)) reasons.push('Contém termos de oferta fora do fluxo de reembolso (O1/O2/O3/RS)');
  if (SIGN_OFF_RE.test(`${text}\n`)) reasons.push('Traz despedida (o PVendas já assina automaticamente)');
  if (CARD_RE.test(text)) reasons.push('Contém sequência parecida com número de cartão');
  const links = unknownLinks(text, vars);
  if (links.length) reasons.push(`Link fora da lista autorizada: ${links.join(', ')} (adicione em Variáveis → Links extras se for oficial)`);
  const hasStart = (text.match(URL_RE) ?? []).some((u) => isStartLink(u, vars));
  if (hasStart && caseId !== 'PAY') reasons.push('Link de inscrição ({START_LINK}) só é permitido no caso PAY');
  if (caseId === 'PAY' && !vars.startLinks[lang]?.trim()) {
    reasons.push('Este idioma não possui link de inscrição ({START_LINK}) configurado nas Variáveis');
  }
  const detected = guessLanguage(text);
  if (detected && detected !== lang) reasons.push(`O texto parece estar em "${detected}", diferente do idioma selecionado "${lang}"`);
  return reasons;
}

/** Última barreira antes de mostrar/enviar o texto. */
export function evaluate(reply: BotReply, s: ConversationSnapshot, opts: PolicyOptions, now: Date = new Date()): Decision {
  const custom = opts.customization ?? DEFAULT_CUSTOMIZATION;
  const vars = custom.vars;
  const reasons: string[] = [];
  const text = reply.response.trim();
  const caseId = reply.case_id as CaseId;

  // A triagem é refeita aqui: o que ela barrou não pode passar por outro caminho.
  const tri = triage(s, now, custom);
  if (tri.outcome !== 'ai' && tri.outcome !== 'template') reasons.push(`Triagem: ${tri.reason}`);
  else if (!tri.allowed.includes(caseId)) reasons.push(`Caso ${reply.case_id} fora dos permitidos`);

  if (!(CASE_IDS as readonly string[]).includes(caseId)) reasons.push('Caso desconhecido');
  if (ACCOUNT_CASES.includes(caseId) && !opts.allowAccountReplies) reasons.push('Respostas com dados da conta estão desligadas nas Opções');
  if (reply.source === 'ia' && !FREE_TEXT_CASES.includes(caseId)) reasons.push('Este caso só pode usar o texto fixo');

  if (!text) reasons.push('Resposta vazia');
  if (text.length > 2500) reasons.push('Resposta longa demais');
  if (UNRESOLVED_VAR_RE.test(text)) reasons.push('A resposta contém variável não substituída');
  if (FORBIDDEN_RE.test(text)) reasons.push('A resposta contém frase proibida (promessa, transferência, marcador ou nome)');
  if (!OFFER_CASES.includes(caseId) && OFFER_RE.test(text)) reasons.push('A resposta contém oferta fora do fluxo de reembolso');
  if (SIGN_OFF_RE.test(`${text}\n`)) reasons.push('A resposta traz despedida (o PVendas já assina)');
  if (CARD_RE.test(text)) reasons.push('A resposta contém sequência parecida com cartão');

  const links = unknownLinks(text, vars);
  if (links.length) reasons.push(`Link fora da lista: ${links.join(', ')}`);
  const hasStart = (text.match(URL_RE) ?? []).some((u) => isStartLink(u, vars));
  if (hasStart) {
    if (caseId !== 'PAY') reasons.push('Link de inscrição fora do caso PAY');
    if (tri.vulnerable || has('vulnerable', clientTextOf(s))) reasons.push('Link de inscrição para cliente em situação vulnerável');
    if (!has('wantsToStart', pendingOf(s))) reasons.push('Link de inscrição para quem não pediu para começar nem pagar');
    if (s.panel.state !== 'not_found') reasons.push('Link de inscrição para quem já tem compra');
  }

  if (reply.source === 'ia') {
    if (MONEY_RE.test(text)) reasons.push('Texto da IA cita valor');
    if (DATE_RE.test(text)) reasons.push('Texto da IA cita data');
    const semRenova = text.replace(/(hasta (que|ser)|until|jusqu'?[àa])[^.]{0,40}(cancel|annul)[^\s.]*/gi, ' ');
    if (/reembols|refund|rembours|cancel|annul|cobr(amos|ado)\b|charged|pr[ée]lev/i.test(semRenova)) reasons.push('Texto da IA fala de cobrança, cancelamento ou reembolso');
    if (text.length > 1100) reasons.push('Texto da IA longo demais');
  }

  const status = computeFacts(s.panel, now, vars.guaranteeDays).status;
  if (caseId === 'LA') {
    if (s.panel.state !== 'loaded' || s.panel.accountEmail !== s.ticket.email) {
      reasons.push('Link de acesso (/LA) exige conta localizada no mesmo e-mail do ticket');
    }
    if (status !== 'active' && status !== 'scheduled') {
      reasons.push('Link de acesso (/LA) só pode ser enviado para assinatura ativa ou agendada');
    }
    if (!s.panel.hasAccessLinkButton || s.panel.accessLinkSent || s.accessLinkSent) {
      reasons.push('Botão "Enviar link de acesso" indisponível ou já enviado recentemente');
    }
  }
  if (CANCEL_CONFIRM_RE.test(text) && status !== 'cancelled' && status !== 'scheduled') {
    reasons.push('A resposta diz que está cancelada e a conta não mostra isso');
  }

  const ticketLang = normalizeLang(s.ticket.language);
  const lang = guessLanguage(text);
  if (lang && lang !== ticketLang) reasons.push(`A resposta parece estar em "${lang}" e o ticket é "${s.ticket.language}"`);
  const clientLang = guessLanguage(pendingOf(s));
  if (clientLang && clientLang !== ticketLang) reasons.push(`O cliente escreveu em "${clientLang}" e o ticket está em "${s.ticket.language}"`);

  const repeated = s.messages.find((m) => m.sender === 'agent' && overlap(text, m.text) > 0.45);
  if (repeated) reasons.push('O cliente já recebeu esta resposta (ou quase igual) nesta conversa');

  if (reply.review && !reply.review.approve) reasons.push(`Revisora: ${reply.review.problem}`);

  return { blocked: reasons.length > 0, reasons };
}
