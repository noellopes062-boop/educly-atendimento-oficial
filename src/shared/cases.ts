import { EXTRA_ACCESS, EXTRA_HOW, extraFixedText, START_LINK, type ExtraLang } from './cases-multilang';
import { PVENDAS_ALL, PVENDAS_EXTRA } from './cases-pvendas';
import {
  EXTRA_ACCOUNT_FIXED,
  EXTRA_C3_UNTIL,
  EXTRA_CANCEL_STATUS,
  EXTRA_CANCEL_VS_REFUND,
  EXTRA_CHALLENGE_LABEL,
  EXTRA_EXP_INTRO,
  EXTRA_EXP_OUTRO,
  EXTRA_KIND_TEXT,
  EXTRA_RBR_BODY,
  EXTRA_RENEWAL_ACTIVE,
  EXTRA_RENEWAL_CANCELLED,
  EXTRA_RFP_BODY,
  EXTRA_SUB_LABEL,
  EXTRA_TERMS,
  EXTRA_UVP,
  PT_ACCESS,
  PT_HOW,
  PT_SIMPLE_FIXED,
  WAVE2_ALL,
  type SimpleFixedKey,
} from './cases-wave2';
import { computeFacts, paymentKind } from './facts';
import { has } from './signals';
import { type FullLang, type Lang } from './triage';
import type { ConversationSnapshot, PanelPayment } from './types';
import {
  allowedLinksFor,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_VARS,
  interpolateTemplate,
  isStartLinkFor,
  type BotCustomization,
  type BotVariables,
} from './variables';

/**
 * Catálogo de casos. A IA só ESCOLHE o caso; o texto é do código, com base nos comandos aprovados da equipe
 * (cpa, pc, emt, cc) e nos textos das varreduras de novembro/2026. A exceção é INFO (dúvida sobre o produto):
 * a IA redige só com os fatos oficiais e a revisora confere.
 *
 * Nenhum texto leva despedida nem nome: o PVendas assina com o atendente logado.
 */

export const CASE_IDS = [
  'CPA', // vazio / só saudação
  'PDE', // pede os 5 dados + país para localizar a compra (/PDE)
  'PC', // diz que pagou/foi cobrado e não há compra com este e-mail
  'NOPURCHASE', // pede para cancelar (ou pergunta) sem ter comprado
  'NO_INTEREST', // sem interesse / carrinho abandonado sem compra
  'REM', // "que pedido? não pedi nada"
  'N10', // "era grátis"
  'PAY', // quer pagar/começar ou pergunta como pagar
  'VUL', // sem dinheiro / situação difícil
  'JOB', // acha que é emprego, renda, que paga
  'ABOUT', // pede informação em geral, sem compra
  'APP', // tem aplicativo?
  'DURATION', // quanto dura, horário, ritmo
  'CERT', // certificado
  'LIVE', // aulas ao vivo
  'LANGS', // idiomas
  'PRICE', // quanto custa
  'COUNTRY', // funciona no meu país
  'INFO', // outra dúvida sobre o produto (texto da IA, só com fatos; não existe com o Jev)
  'ACCESS', // comprou e não sabe entrar/começar
  'LA', // reenviar link de acesso pelo botão do cartão (/LA)
  'RESET_CACHE', // erro técnico de acesso/carregamento: limpar cache + entrar (/resetcache)
  'SCREENSHOT', // pedir print do problema na plataforma/aula (/pt)
  'INACTIVE_ACCOUNT', // conta cancelada/inativa ao tentar acessar
  'EXP', // quer entender o que foi cobrado
  'RENEW', // pergunta se é mensal / se vai cobrar de novo
  'C3', // pede/pergunta cancelamento e já está cancelada
  'RFP', // reembolso da compra inicial fora dos 14 dias: prazo expirou + política + termos
  'RBR', // reembolso de renovação: não reembolsável, 28 dias = treinamento, renovação mensal + termos
  'O1', // reembolso dentro dos 14 dias, só o básico: oferta grátis com Premium
  'O2', // dentro dos 14 dias, básico + Premium: oferta grátis com AI Pack
  'O3', // dentro dos 14 dias, básico + Premium + AI Pack (Combo): oferta grátis
  'O4', // dentro dos 14 dias, oferta completa grátis com Premium + AI Pack (/OS+Premium+AIPack)
  'O_PREMIUM', // reembolso de Premium dentro do prazo: manter Premium e ganhar AI Pack (/ofertapremium)
  'RS', // recusou a O1/O2/O3: oferta de 60% mantendo o acesso (equivale ao /OS do PVendas)
  'ENC', // ticket finalizado ou só agradecimento: encerramento
  'HOW', // como funciona a EDUCLY
  'METHODS', // formas de pagamento (EMT)
  'CONTACT', // telefone, WhatsApp, falar com alguém: só por e-mail
  'INVOICE', // nota fiscal
  'HELP', // sem pedido claro ou só conta a situação: perguntar como podemos ajudar
  'LANG_PLATFORM', // comprou e quer trocar o idioma da plataforma
  'PAST_DUE', // assinatura em atraso: acesso restrito, quer renovar?
  'LINK_SENT', // pede para cancelar e o link de cancelamento já foi enviado
] as const;
export type CaseId = (typeof CASE_IDS)[number];

export const CASE_GUIDE: Record<CaseId, string> = {
  CPA: 'mensagem vazia ou só saudação.',
  PDE: 'o cliente diz que comprou, foi cobrado, quer cancelar ou acessar sua conta, mas não há compra localizada neste e-mail: pede os 5 dados + país em uma única resposta (/PDE).',
  PC: 'o cliente AFIRMA que pagou ou que foi cobrado (dinheiro saiu) e a conta diz que não há compra com este e-mail. NÃO use se ele só pergunta o preço, diz que não tem dinheiro ou fala de um pagamento que ainda vai fazer.',
  NOPURCHASE: 'não comprou nada com este e-mail e pede para cancelar/parar, ou pergunta se tem cobrança ou pedido em aberto.',
  NO_INTEREST: 'sem compra neste e-mail, responde a um lembrete ou carrinho abandonado dizendo que não tem interesse, que não quer comprar agora ou que desistiu, sem relatar cobrança.',
  REM: 'responde a um lembrete nosso dizendo que não pediu nada, perguntando "que pedido?", "o que é isto?", "por quê?". NÃO use para quem pergunta como seguir, continuar, entrar ou por que não consegue.',
  N10: 'reclama ou se surpreende por não ser grátis, sem perguntar outra coisa.',
  PAY: 'diz que QUER começar/inscrever-se/pagar agora, ou pergunta como ou onde pagar e quais as formas de pagamento. NÃO use para quem diz que não tem dinheiro, que vai pagar depois, ou que teve erro de pagamento.',
  VUL: 'conta (ou dá a entender) que está sem dinheiro, que é caro para ele, sem trabalho, doente, endividado ou sem como pagar, e NÃO pediu para começar agora. NÃO use para quem só recusa ("não posso", "meu marido não quer"), só agradece ou só conta um problema pessoal sem falar de dinheiro, preço ou trabalho (IGNORAR ou OPERADOR).',
  JOB: 'procura emprego, renda, ganhar dinheiro, ou acha que a EDUCLY paga, contrata ou garante renda.',
  ABOUT: 'sem compra, pede informação em geral ("más información", "qué es", "cómo funciona", "de qué se trata", "no entiendo nada"), sem pergunta específica e sem dizer que pagou.',
  APP: 'pergunta se existe aplicativo, como baixar ou instalar, ou se funciona no celular/computador.',
  DURATION: 'pergunta quanto dura o curso, quanto tempo por dia ou se há horário.',
  CERT: 'pergunta se dá certificado ou onde ele fica. NÃO use se o certificado não aparece ou veio com erro.',
  LIVE: 'pergunta se há aulas ao vivo, reunião, professor ou horário fixo.',
  LANGS: 'pergunta em que idioma é o curso ou como trocar o idioma da plataforma.',
  PRICE: 'sem compra, pergunta quanto custa ou o preço. NÃO use para quem diz que já pagou ou que não tem dinheiro.',
  COUNTRY: 'pergunta se funciona no país dele ou de onde é.',
  INFO: 'outra pergunta clara sobre o produto que se responde por completo com os FATOS OFICIAIS (o que é, duração, idiomas, dispositivos, certificado, sem aulas ao vivo, funciona em qual país...).',
  ACCESS: 'comprou e pergunta como entrar/começar/onde estão as aulas, ou avisa que já pagou e espera o acesso. NÃO use se ele relata um erro específico, tela travada, e-mail errado ou conteúdo que não aparece.',
  LA: 'comprou, tem assinatura ativa e diz que não recebeu o e-mail/link de acesso, perdeu o acesso ou pede reenvio de senha/link (aciona o botão "Enviar link de acesso" no cartão).',
  RESET_CACHE: 'comprou (conta ativa) e relata problema técnico de acesso, tela branca, erro ao carregar, login travado ou link que não abre: orienta limpar cache e entrar novamente (/resetcache).',
  SCREENSHOT: 'comprou (conta ativa) e relata bug em aula, botão que não funciona ou problema visual na plataforma sem enviar print: pede captura de tela (/pt).',
  INACTIVE_ACCOUNT: 'a assinatura já está cancelada/inativa e o cliente tenta acessar a plataforma ou pergunta por que perdeu o acesso.',
  EXP: 'comprou e quer saber o que foi cobrado, por que há mais de uma cobrança ou confirmar o pagamento. NÃO use se ele diz um valor ou data que não está na lista de pagamentos.',
  RENEW: 'comprou e pergunta se é mensal, se renova sozinho ou quando é a próxima cobrança.',
  C3: 'pede o cancelamento ou pergunta se já está cancelado, e a conta já está cancelada ou com cancelamento agendado. NÃO use se ele reclama de alguma cobrança.',
  RFP: 'pede reembolso da compra inicial e já passaram os 14 dias: o prazo expirou, a política e os termos.',
  RBR: 'pede reembolso de uma renovação: renovação processada não é reembolsável, os 28 dias são o treinamento, a assinatura renova todo mês.',
  O1: 'pede reembolso dentro dos 14 dias e só tem o básico: oferta grátis (3 meses, Premium, certificados, e-book).',
  O2: 'pede reembolso dentro dos 14 dias e tem básico + Premium: oferta grátis (3 meses, AI Pack, certificados, e-book).',
  O3: 'pede reembolso dentro dos 14 dias e tem básico + Premium + AI Pack: oferta grátis (3 meses, certificados, e-book).',
  O4: 'pede reembolso dentro dos 14 dias: oferta completa grátis (3 meses, Premium, AI Pack, certificados, e-book — /OS+Premium+AIPack).',
  O_PREMIUM: 'pede reembolso do pacote Premium dentro do prazo e ainda não tem AI Pack: oferece manter o Premium e ativar o AI Pack gratuitamente (/ofertapremium).',
  RS: 'recusou a oferta grátis e continua querendo o reembolso: oferta de 60% mantendo o acesso (equivale ao /OS do PVendas). NÃO use se ele aceitou, perguntou algo sobre a oferta ou não ficou claro.',
  ENC: 'ticket finalizado ou mensagem só de agradecimento/reação: encerramento cordial.',
  HOW: 'pergunta como funciona a EDUCLY, o que se aprende ou como é o curso.',
  METHODS: 'pergunta quais formas de pagamento aceitamos (cartão, Pix, Yape, PayPal...).',
  CONTACT: 'pede telefone, WhatsApp, ligação ou outro canal de contato.',
  INVOICE: 'pede nota fiscal ou fatura da compra.',
  HELP: 'a mensagem não tem pedido claro: está confusa, fora de contexto, só conta a situação ou o que sente, ou relata um problema sem detalhes. O texto pergunta como podemos ajudar e pede print se for problema na plataforma.',
  LANG_PLATFORM: 'comprou e pede para trocar o idioma da plataforma, ou diz que a plataforma está num idioma que não entende.',
  PAST_DUE: 'a assinatura está em atraso e ele pergunta da cobrança, do acesso ou da assinatura, sem pedir reembolso.',
  LINK_SENT: 'pede para cancelar e o link de cancelamento já foi enviado.',
};

/** O que cada caso quer dizer, para o Jev (ele decide melhor em inglês). */
export const CASE_EN: Record<CaseId, string> = {
  CPA: 'the message is empty or only a greeting, with no request',
  PDE: 'no purchase is found under this email, and the customer says they paid, were charged, subscribed, want to cancel an existing account, or cannot access a purchase they already made; we ask for their possible emails, full name, country, optional last 4 digits and receipt to locate the purchase',
  PC: 'the customer clearly says that money was already charged or paid (it left their account), and no purchase exists under this email; not when they only ask the price, say they have no money, or plan to pay later',
  NOPURCHASE: 'the customer, who bought nothing under this email, asks to cancel or stop, or asks whether anything is active or will be charged',
  NO_INTEREST: 'the customer, who bought nothing under this email, replies to an abandoned-cart reminder saying they are not interested, changed their mind, or do not want to buy right now, without claiming any charge',
  REM: 'the customer does not understand an automatic reminder we sent: says they ordered nothing, or asks what this message is, which order, or why; not when they ask how to continue, how to enter, or why they cannot continue',
  N10: 'the customer complains or is surprised that it is not free, and asks nothing else',
  PAY: 'the customer says they want to start, enroll or pay now, or asks how or where to pay or which payment methods exist; not when they have no money, will pay later, or had a payment error',
  VUL: 'the customer says or implies they have no money, it is too expensive for them, they have no work or are in debt, and does not ask to start now; not when they only refuse, only thank, or only tell a personal problem without mentioning money, price or work',
  JOB: 'the customer is looking for a job or income, or thinks EDUCLY hires, pays or guarantees money',
  ABOUT: 'the customer, who has not bought, asks for information in general (more information, what it is, how it works, what it is about) without a specific question',
  APP: 'the customer asks whether there is an app, how to download or install it, or whether it works on a phone or computer',
  DURATION: 'the customer asks how long the course lasts, how much time per day, or whether there is a schedule',
  CERT: 'the customer asks whether there is a certificate or where to find it; not when the certificate is missing or wrong',
  LIVE: 'the customer asks whether there are live classes, meetings, a teacher or fixed hours',
  LANGS: 'the customer asks in which language the course is or how to change the language of the platform',
  PRICE: 'the customer, who has not bought, asks how much it costs; not when they say they already paid or have no money',
  COUNTRY: 'the customer asks whether it works in their country',
  INFO: 'another clear question about the product',
  ACCESS: 'the customer bought and asks generally where/how to log in or start using the platform (not asking to resend a missing access email/password when LA is available); not when they report a specific error, a wrong email, or content that does not appear',
  LA: 'the customer has an active purchase and says they did not receive the access email, password or login link, lost their login link, or asks to resend access to enter the platform; not when they report a technical bug/white screen (use RESET_CACHE) or ask general product questions',
  RESET_CACHE: 'the customer has an active account and reports a technical loading/access error (white screen, page will not load, login loop, link will not open); we tell them to reset cache and sign in again',
  SCREENSHOT: 'the customer has an active account and reports a bug in a lesson, missing button, or visual problem inside the platform without sending a screenshot; we ask for a screenshot of the issue',
  INACTIVE_ACCOUNT: 'the customer subscription is already canceled/inactive and they try to log in or ask why they no longer have access to the platform',
  EXP: 'the customer bought and wants to know what they were charged for, why there is more than one charge, or to confirm the payment; not when they mention an amount or date, or ask for money back',
  RENEW: 'the customer bought and asks whether it is monthly, whether it renews, or when the next charge is',
  C3: 'the customer asks to cancel or whether it is already cancelled, and does not complain about any charge',
  RFP: 'the customer asks for a refund of the initial purchase after the 14-day guarantee',
  RBR: 'the customer asks for a refund of a monthly renewal charge',
  O1: 'the customer asks for a refund within 14 days and we answer with the free retention offer',
  O2: 'the customer asks for a refund within 14 days and we answer with the free retention offer',
  O3: 'the customer asks for a refund within 14 days and we answer with the free retention offer',
  O4: 'the customer asks for a refund within 14 days and we answer with the complete free retention offer',
  O_PREMIUM: 'the customer asks for a refund of the Premium add-on within the guarantee period and we offer keeping Premium with AI Pack included',
  RS: 'the customer turns down or refuses the free offer (3 months, certificates, e-book) we proposed, or simply insists on the refund; NOT when they accept it, say yes, ask a question about it, or the answer is unclear',
  ENC: 'the customer only thanks or reacts, and we close kindly saying we are here if they need anything',
  HOW: 'the customer asks how EDUCLY works, what it teaches or what the course is like',
  METHODS: 'the customer asks which payment methods are accepted (card, Pix, Yape, PayPal or similar)',
  CONTACT: 'the customer asks for a phone number, WhatsApp, a call or another contact channel',
  INVOICE: 'the customer asks for an invoice or tax receipt for the purchase',
  HELP: 'the message has no clear request: it is confusing or out of context, only tells about the customer situation or feelings, or reports a problem without details; we ask how we can help',
  LANG_PLATFORM: 'the customer asks to change the language of the platform, or says the platform is in a language they do not understand',
  PAST_DUE: 'the customer, whose payment is overdue, asks about the charge, their access or the subscription, without asking for money back',
  LINK_SENT: 'the customer asks to cancel and the cancellation link was already sent to them',
};

/** Casos que usam dados da conta. */
export const ACCOUNT_CASES: readonly CaseId[] = [
  'ACCESS',
  'LA',
  'RESET_CACHE',
  'SCREENSHOT',
  'INACTIVE_ACCOUNT',
  'EXP',
  'RENEW',
  'C3',
  'PAST_DUE',
  'RFP',
  'RBR',
  'O1',
  'O2',
  'O3',
  'O4',
  'O_PREMIUM',
  'RS',
  'INVOICE',
];
/** Ofertas do fluxo de reembolso: as únicas respostas que podem falar de grátis, meses e 60%. */
export const OFFER_CASES: readonly CaseId[] = ['O1', 'O2', 'O3', 'O4', 'O_PREMIUM', 'RS'];
/** Casos de passo fixo (encerramento, pergunta, aviso, etapa do fluxo): revisão rápida. */
export const QUICK_REVIEW_CASES: readonly CaseId[] = ['CPA', 'HELP', 'ENC', 'LINK_SENT', 'RFP', 'RBR', 'O1', 'O2', 'O3', 'O4', 'O_PREMIUM', 'RS'];
/** Só INFO tem texto escrito pela IA. */
export const FREE_TEXT_CASES: readonly CaseId[] = ['INFO'];

export { START_LINK };

export const ALLOWED_LINKS = allowedLinksFor(DEFAULT_VARS);
export const isStartLink = (url: string, vars: BotVariables = DEFAULT_VARS): boolean => isStartLinkFor(url, vars);

const join = (vars: BotVariables, lang: Lang, extra: Record<string, string> | undefined, ...parts: Array<string | false | undefined>): string => {
  const greeting = vars.greetings[lang] ?? DEFAULT_VARS.greetings[lang];
  const resolved = parts
    .filter((p): p is string => Boolean(p))
    .map((p) => interpolateTemplate(p, vars, lang, extra).trim())
    .filter(Boolean);
  return [greeting, ...resolved].join('\n\n');
};

type CoreLang = 'es' | 'en' | 'fr';
const isCoreLang = (lang: Lang): lang is CoreLang => lang === 'es' || lang === 'en' || lang === 'fr';
type Texts = Record<CoreLang, string[]>;

const FIXED: Partial<Record<CaseId, Texts>> = {
  CPA: {
    es: ['Gracias por contactar con {BRAND}.', '¿En qué podemos ayudarte hoy? Cuéntanos qué necesitas y estaremos encantados de orientarte.'],
    en: ['Thank you for contacting {BRAND}.', "How can we help you today? Tell us what you need, and we'll be happy to assist you."],
    fr: ["Merci d'avoir contacté {BRAND}.", "Comment pouvons-nous t'aider aujourd'hui ? Explique-nous ce dont tu as besoin et nous serons ravis de t'accompagner."],
  },
  PC: {
    es: [
      'No hemos podido localizar una compra asociada al correo electrónico utilizado para contactarnos. Es posible que se haya registrado con otro correo o que haya ocurrido un error al escribirlo.',
      'Para ayudarte a localizar tu pago, necesitamos que nos envíes la imagen del comprobante de pago (captura de pantalla o foto) junto con los siguientes datos:',
      '1- ID de la transacción o recibo.\n2- Fecha y hora del pago.\n3- Importe pagado y moneda.\n4- Últimos cuatro dígitos de la tarjeta utilizada.\n5- Posibles correos electrónicos utilizados en la compra.\n6- Nombre completo del titular.',
      'Por seguridad, nunca envíes el número completo de la tarjeta ni el código CVV. Con la imagen del comprobante y esta información podremos revisar tu caso.',
    ],
    en: [
      "We couldn't locate a purchase associated with the email address used to contact us. It's possible that a different email was used or that there was a typing error during registration.",
      'To help us locate your payment, please send us an image of the payment receipt (screenshot or photo) together with the following information:',
      '1- Transaction or receipt ID.\n2- Payment date and time.\n3- Amount paid and currency.\n4- Last four digits of the card used.\n5- Possible email addresses used for the purchase.\n6- Full name of the account holder.',
      "For your security, never send the full card number or the CVV code. With the receipt image and this information, we'll be able to review your case.",
    ],
    fr: [
      "Nous n'avons pas trouvé d'achat associé à l'adresse e-mail utilisée pour nous contacter. Il est possible qu'une autre adresse ait été utilisée ou qu'une erreur de saisie se soit produite.",
      "Pour retrouver ton paiement, merci de nous envoyer l'image du justificatif de paiement (capture d'écran ou photo) avec les informations suivantes :",
      "1- Identifiant de la transaction ou numéro de reçu.\n2- Date et heure du paiement.\n3- Montant payé et devise.\n4- Quatre derniers chiffres de la carte utilisée.\n5- Adresses e-mail possibles utilisées pour l'achat.\n6- Nom complet du titulaire.",
      "Pour ta sécurité, n'envoie jamais le numéro complet de la carte ni le code CVV. Avec ces éléments, nous pourrons examiner ton cas.",
    ],
  },
  NOPURCHASE: {
    es: [
      'Revisamos y no encontramos ninguna compra, cobro ni suscripción con este correo, así que no hay nada activo ni nada que cancelar con este correo.',
      'Si recibiste un mensaje nuestro sobre un pedido, es un aviso automático de una inscripción que no se completó.',
      'Si ves algún cobro nuestro en tu extracto, respóndenos indicando el correo que usaste en la compra y lo revisamos.',
    ],
    en: [
      'We checked and there is no purchase, charge or subscription linked to this email, so there is nothing active and nothing to cancel under this email.',
      'If you received a message from us about an order, it is an automatic reminder about a registration that was not completed.',
      "If you see any charge from us on your statement, just reply with the email used for the purchase and we'll check it.",
    ],
    fr: [
      "Nous avons vérifié : aucun achat, prélèvement ni abonnement n'est lié à cette adresse e-mail, il n'y a donc rien d'actif ni rien à annuler avec cette adresse.",
      "Si tu as reçu un message de notre part au sujet d'une commande, il s'agit d'un rappel automatique concernant une inscription non finalisée.",
      "Si tu vois un prélèvement de notre part sur ton relevé, réponds-nous en indiquant l'adresse e-mail utilisée pour l'achat et nous vérifierons.",
    ],
  },
  REM: {
    es: [
      'Gracias por escribirnos. El mensaje que recibiste es un aviso automático sobre una inscripción a {BRAND} que se empezó y no se completó.',
      'Revisamos y no hay ninguna compra ni cobro con este correo, así que no tienes que hacer nada.',
      '{BRAND} es un curso en línea para aprender a usar Inteligencia Artificial, con una suscripción mensual de pago que se renueva sola. El valor y las formas de pago aparecen en la página de pago, antes de confirmar.',
    ],
    en: [
      'Thank you for writing to us. The message you received is an automatic reminder about an {BRAND} registration that was started but not completed.',
      "We checked and there is no purchase or charge linked to this email, so you don't need to do anything.",
      '{BRAND} is an online course for learning how to use Artificial Intelligence, with a paid monthly subscription that renews automatically. The price and the payment methods are shown on the payment page before you confirm anything.',
    ],
    fr: [
      "Merci pour ton message. L'e-mail que tu as reçu est un rappel automatique au sujet d'une inscription à {BRAND} commencée mais non finalisée.",
      "Nous avons vérifié : aucun achat ni prélèvement n'est lié à cette adresse e-mail, tu n'as donc rien à faire.",
      "{BRAND} est un cours en ligne pour apprendre à utiliser l'Intelligence Artificielle, avec un abonnement mensuel payant qui se renouvelle automatiquement. Le prix et les moyens de paiement s'affichent sur la page de paiement avant toute confirmation.",
    ],
  },
  ABOUT: {
    es: [
      'Con gusto te contamos: {BRAND} es un curso en línea para aprender a usar la Inteligencia Artificial, con clases prácticas paso a paso, también si nunca la has usado. Se usa desde el navegador del celular o la computadora; no hay que descargar nada de las tiendas.',
      'Es una suscripción mensual de pago que se renueva sola. El valor y las formas de pago aparecen en la página de pago, antes de confirmar. No es un empleo ni una fuente de ingresos.',
      'Si tienes una pregunta en particular, cuéntanos y con gusto te ayudamos.',
    ],
    en: [
      "We're happy to tell you more: {BRAND} is an online course for learning how to use Artificial Intelligence, with practical step-by-step lessons, also for complete beginners. It is used in the browser on a phone or computer; there is nothing to download from the app stores.",
      'It is a paid monthly subscription that renews automatically. The price and the payment methods are shown on the payment page before you confirm anything. It is not a job or a source of income.',
      "If you have a specific question, just let us know and we'll be happy to help.",
    ],
    fr: [
      "Voici quelques informations : {BRAND} est un cours en ligne pour apprendre à utiliser l'Intelligence Artificielle, avec des leçons pratiques pas à pas, même pour les débutants. On l'utilise depuis le navigateur du téléphone ou de l'ordinateur ; il n'y a rien à télécharger dans les stores.",
      "C'est un abonnement mensuel payant qui se renouvelle automatiquement. Le prix et les moyens de paiement s'affichent sur la page de paiement avant toute confirmation. Ce n'est ni un emploi ni une source de revenus.",
      "Si tu as une question en particulier, dis-le-nous et nous t'aiderons avec plaisir.",
    ],
  },
  APP: {
    es: ['{BRAND} no está en la App Store ni en Play Store: se usa desde el navegador del celular o la computadora, sin descargar nada.', 'Si ya tienes tu compra, entra en {AUTH_URL} con el mismo correo que usaste. Puedes guardar la página como acceso directo en la pantalla de tu celular.'],
    en: ['{BRAND} is not on the App Store or Google Play: it is used in the browser on your phone or computer, with nothing to download.', 'If you already have your purchase, go to {AUTH_URL} with the same email you used. You can save the page as a shortcut on your phone screen.'],
    fr: ["{BRAND} n'est ni sur l'App Store ni sur le Play Store : on l'utilise depuis le navigateur du téléphone ou de l'ordinateur, sans rien télécharger.", "Si tu as déjà ton achat, va sur {AUTH_URL} avec la même adresse e-mail. Tu peux enregistrer la page comme raccourci sur l'écran de ton téléphone."],
  },
  DURATION: {
    es: ['La ruta principal es de {PATH_DAYS} días, con unos {DAILY_MINUTES} minutos por día. No hay horario fijo: avanzas a tu ritmo, tu progreso queda guardado y puedes volver a ver las clases.', 'Ten en cuenta que la suscripción es mensual y se renueva sola hasta que la canceles, aunque la ruta sea de {PATH_DAYS} días.'],
    en: ['The main path is {PATH_DAYS} days long, with about {DAILY_MINUTES} minutes per day. There is no fixed schedule: you go at your own pace, your progress is saved, and you can watch the lessons again.', 'Please note that the subscription is monthly and renews automatically until you cancel it, even though the path is {PATH_DAYS} days long.'],
    fr: ["Le parcours principal dure {PATH_DAYS} jours, à raison d'environ {DAILY_MINUTES} minutes par jour. Il n'y a pas d'horaire fixe : tu avances à ton rythme, ta progression est enregistrée et tu peux revoir les leçons.", "À noter : l'abonnement est mensuel et se renouvelle automatiquement jusqu'à son annulation, même si le parcours dure {PATH_DAYS} jours."],
  },
  CERT: {
    es: ['Sí, al completar obtienes tu certificado. Lo encuentras dentro de la plataforma, en la pestaña "Certificados".', 'El nombre que aparece en él es el de tu perfil, en Configuraciones.'],
    en: ['Yes, you get your certificate when you complete the course. You can find it inside the platform, in the "Certificates" tab.', 'The name shown on it is the one in your profile, under Settings.'],
    fr: ['Oui, tu obtiens ton certificat à la fin. Tu le trouveras dans la plateforme, dans l’onglet « Certificats ».', 'Le nom qui y figure est celui de ton profil, dans les paramètres.'],
  },
  LIVE: {
    es: ['No hay clases en vivo ni horarios fijos: las clases están grabadas dentro de la plataforma y las haces cuando quieras, a tu ritmo. Puedes volver a verlas y tu progreso queda guardado.'],
    en: ['There are no live classes or fixed hours: the lessons are inside the platform and you take them whenever you want, at your own pace. You can watch them again and your progress is saved.'],
    fr: ["Il n'y a pas de cours en direct ni d'horaires fixes : les leçons sont dans la plateforme et tu les suis quand tu veux, à ton rythme. Tu peux les revoir et ta progression est enregistrée."],
  },
  LANGS: {
    es: ['La plataforma está disponible en varios idiomas, entre ellos español, inglés, francés, portugués y alemán. Puedes cambiar el idioma dentro de la plataforma, en las configuraciones.'],
    en: ['The platform is available in several languages, including Spanish, English, French, Portuguese and German. You can change the language inside the platform, in the settings.'],
    fr: ['La plateforme est disponible en plusieurs langues, dont l’espagnol, l’anglais, le français, le portugais et l’allemand. Tu peux changer la langue dans la plateforme, dans les paramètres.'],
  },
  PRICE: {
    es: ['El valor del plan y las formas de pago aparecen en la página de pago, antes de que confirmes cualquier cosa, así puedes revisarlo con calma.', '{BRAND} es un curso en línea para aprender a usar Inteligencia Artificial, con una suscripción mensual que se renueva sola hasta que la canceles.'],
    en: ['The price of the plan and the payment methods are shown on the payment page before you confirm anything, so you can check them calmly.', '{BRAND} is an online course for learning how to use Artificial Intelligence, with a monthly subscription that renews automatically until you cancel it.'],
    fr: ["Le prix de la formule et les moyens de paiement s'affichent sur la page de paiement avant toute confirmation, tu peux donc les consulter tranquillement.", "{BRAND} est un cours en ligne pour apprendre à utiliser l'Intelligence Artificielle, avec un abonnement mensuel qui se renouvelle automatiquement jusqu'à son annulation."],
  },
  COUNTRY: {
    es: ['Sí: {BRAND} es 100% en línea y funciona en cualquier país, desde el navegador del celular o la computadora. No hay envíos físicos.'],
    en: ['Yes: {BRAND} is 100% online and works in any country, from the browser on your phone or computer. There is nothing to be shipped.'],
    fr: ["Oui : {BRAND} est 100 % en ligne et fonctionne dans tous les pays, depuis le navigateur du téléphone ou de l'ordinateur. Il n'y a aucun envoi physique."],
  },
  N10: {
    es: [
      'Gracias por tu respuesta y por decirnos lo que pensaste.',
      'Para que quede claro: {BRAND} no es gratis. Es un curso para aprender a usar Inteligencia Artificial, con una suscripción mensual de pago que se renueva sola cada mes.',
    ],
    en: [
      'Thank you for your reply and for letting us know.',
      'Just so everything is clear: {BRAND} is not free. It is a course for learning how to use Artificial Intelligence, with a paid monthly subscription that renews automatically every month.',
    ],
    fr: [
      'Merci pour ta réponse et pour ta franchise.',
      "Pour que tout soit clair : {BRAND} n'est pas gratuit. C'est un cours pour apprendre à utiliser l'Intelligence Artificielle, avec un abonnement mensuel payant qui se renouvelle automatiquement chaque mois.",
    ],
  },
  PAY: {
    es: [
      'Gracias por tu mensaje y por tu interés en {BRAND}. Con gusto te explicamos cómo funciona el pago.',
      'El pago se realiza directamente en nuestro sitio web, y el valor y los métodos de pago disponibles se muestran antes de que confirmes. Puedes revisarlos aquí:\n\n{START_LINK}',
      'Ten en cuenta que es una suscripción mensual que se renueva sola hasta que la canceles. Una vez que completes el pago, recibirás el enlace de acceso en tu correo electrónico para entrar desde el navegador.',
    ],
    en: [
      "Thank you for your message and for your interest in {BRAND}. We're happy to explain how payment works.",
      'Payment is made directly on our website, and the price and the available payment methods are shown before you confirm. You can check them here:\n\n{START_LINK}',
      'Please note that it is a monthly subscription that renews automatically until you cancel it. Once you complete the payment, you will receive the access link by email so you can log in from your browser.',
    ],
    fr: [
      "Merci pour ton message et pour ton intérêt pour {BRAND}. Nous t'expliquons volontiers comment fonctionne le paiement.",
      "Le paiement se fait directement sur notre site ; le prix et les moyens de paiement disponibles s'affichent avant que tu confirmes. Tu peux les consulter ici :\n\n{START_LINK}",
      "À noter : c'est un abonnement mensuel qui se renouvelle automatiquement jusqu'à son annulation. Une fois le paiement effectué, tu recevras le lien d'accès par e-mail pour te connecter depuis ton navigateur.",
    ],
  },
  VUL: {
    es: [
      'Gracias por escribirnos y por contarnos tu situación. La entendemos y no queremos que te sientas en la obligación de nada.',
      'Queremos ser claros contigo: {BRAND} es un curso de pago para aprender a usar Inteligencia Artificial, con una suscripción mensual que se renueva sola. No es un empleo, no tiene vacantes, no es una fuente de ingresos y no paga a los alumnos.',
      'Si ahora no es un buen momento, vale la pena pensarlo con calma y dar prioridad a lo que necesitas. No hay ningún apuro.',
    ],
    en: [
      "Thank you for writing to us and for telling us about your situation. We understand, and we don't want you to feel any pressure.",
      'Just so everything is clear: {BRAND} is a paid course for learning how to use Artificial Intelligence, with a monthly subscription that renews automatically. It is not a job, it has no openings, it is not a source of income, and it does not pay its students.',
      "If now is not a good time, it's worth thinking it over calmly and putting your needs first. There is no rush.",
    ],
    fr: [
      "Merci de nous avoir écrit et de nous avoir parlé de ta situation. Nous la comprenons et nous ne voulons pas que tu te sentes obligé(e) de quoi que ce soit.",
      "Pour que tout soit clair : {BRAND} est un cours payant pour apprendre à utiliser l'Intelligence Artificielle, avec un abonnement mensuel qui se renouvelle automatiquement. Ce n'est pas un emploi, il n'y a pas de postes à pourvoir, ce n'est pas une source de revenus et les élèves ne sont pas rémunérés.",
      "Si ce n'est pas le bon moment, prends le temps d'y réfléchir calmement et donne la priorité à tes besoins. Il n'y a aucune urgence.",
    ],
  },
  JOB: {
    es: [
      'Gracias por escribirnos. Queremos ser claros contigo para que no haya confusiones:',
      '{BRAND} no es un empleo, no tiene vacantes, no es una fuente de ingresos y no paga a sus alumnos. Es un curso de pago para aprender a usar Inteligencia Artificial, con una suscripción mensual que se renueva sola.',
      'Los ejemplos de los anuncios no son una garantía de resultados. Si lo que buscas es un trabajo o un ingreso, te recomendamos pensarlo con calma antes de tomar cualquier decisión.',
    ],
    en: [
      'Thank you for writing to us. We want to be very clear so there is no confusion:',
      '{BRAND} is not a job, it has no openings, it is not a source of income, and it does not pay its students. It is a paid course for learning how to use Artificial Intelligence, with a monthly subscription that renews automatically.',
      'The examples in the ads are not a guarantee of results. If you are looking for a job or an income, we recommend thinking it over calmly before making any decision.',
    ],
    fr: [
      "Merci de nous avoir écrit. Nous voulons être très clairs pour éviter toute confusion :",
      "{BRAND} n'est pas un emploi, il n'y a pas de postes à pourvoir, ce n'est pas une source de revenus et les élèves ne sont pas rémunérés. C'est un cours payant pour apprendre à utiliser l'Intelligence Artificielle, avec un abonnement mensuel qui se renouvelle automatiquement.",
      "Les exemples des publicités ne garantissent aucun résultat. Si tu cherches un travail ou un revenu, nous te conseillons d'y réfléchir calmement avant de prendre une décision.",
    ],
  },
  C3: {
    es: ['Revisamos tu cuenta: tu suscripción de {BRAND} ya figura como cancelada, así que no se realizarán nuevas renovaciones ni cobros.', 'No necesitas hacer nada más.'],
    en: ['We checked your account: your {BRAND} subscription is already canceled, so there will be no further renewals or charges.', "You don't need to do anything else."],
    fr: ["Nous avons vérifié ton compte : ton abonnement {BRAND} est déjà annulé, il n'y aura donc aucun nouveau renouvellement ni prélèvement.", "Tu n'as rien d'autre à faire."],
  },
  HELP: {
    es: [
      'Gracias por escribirnos. Queremos ayudarte de la mejor manera.',
      '¿Podrías contarnos con un poco más de detalle qué necesitas o qué está pasando? Si tienes algún problema en la plataforma, envíanos una captura de pantalla o un video corto de lo que ves en tu pantalla, así podremos revisarlo y orientarte.',
    ],
    en: [
      'Thank you for writing to us. We want to help you in the best way possible.',
      'Could you tell us in a little more detail what you need or what is happening? If you are having a problem on the platform, please send us a screenshot or a short video of what you see on your screen so we can look into it and guide you.',
    ],
    fr: [
      "Merci de nous avoir écrit. Nous voulons t'aider au mieux.",
      "Peux-tu nous expliquer un peu plus en détail ce dont tu as besoin ou ce qui se passe ? Si tu rencontres un problème sur la plateforme, envoie-nous une capture d'écran ou une courte vidéo de ce que tu vois à l'écran, afin que nous puissions regarder et t'orienter.",
    ],
  },
  LANG_PLATFORM: {
    es: [
      'Puedes cambiar el idioma de la plataforma cuando quieras: entra en {AUTH_URL} con el correo de tu compra y, dentro de la plataforma, abre las configuraciones y elige el idioma que prefieras.',
      'Si no encuentras la opción, respóndenos con el idioma que deseas y una captura de pantalla de lo que ves, y te ayudamos.',
    ],
    en: [
      'You can change the language of the platform whenever you like: log in at {AUTH_URL} with the email you used for your purchase and, inside the platform, open the settings and choose the language you prefer.',
      "If you can't find the option, reply to us with the language you want and a screenshot of what you see, and we'll help you.",
    ],
    fr: [
      "Tu peux changer la langue de la plateforme quand tu veux : connecte-toi sur {AUTH_URL} avec l'e-mail de ton achat puis, dans la plateforme, ouvre les paramètres et choisis la langue que tu préfères.",
      "Si tu ne trouves pas l'option, réponds-nous en indiquant la langue souhaitée avec une capture d'écran de ce que tu vois, et nous t'aiderons.",
    ],
  },
  PAST_DUE: {
    es: [
      'Revisamos tu suscripción de {BRAND}: en este momento figura en atraso por falta de pago, por eso el acceso queda restringido hasta que el pago se procese.',
      '¿Deseas renovar tu acceso? Respóndenos y te orientamos.',
    ],
    en: [
      'We checked your {BRAND} subscription: it is currently overdue because the payment did not go through, so access is restricted until the payment is processed.',
      'Would you like to renew your access? Just reply and we will guide you.',
    ],
    fr: [
      "Nous avons vérifié ton abonnement {BRAND} : il est actuellement en retard de paiement, l'accès est donc restreint jusqu'à ce que le paiement soit traité.",
      'Souhaites-tu renouveler ton accès ? Réponds-nous et nous te guiderons.',
    ],
  },
  LINK_SENT: {
    es: [
      'El enlace para cancelar tu suscripción ya fue enviado a tu correo. Búscalo en tu bandeja de entrada y también en las carpetas de spam o promociones (busca "{BRAND}").',
      'Para que la cancelación se complete, abre el enlace y sigue todos los pasos hasta la confirmación final. El enlace es válido por {CANCEL_LINK_DAYS} días.',
    ],
    en: [
      'The link to cancel your subscription has already been sent to your email. Please check your inbox and also your spam or promotions folders (search for "{BRAND}").',
      'To complete the cancellation, open the link and follow all the steps until the final confirmation. The link is valid for {CANCEL_LINK_DAYS} days.',
    ],
    fr: [
      "Le lien pour annuler ton abonnement t'a déjà été envoyé par e-mail. Vérifie ta boîte de réception ainsi que les dossiers spam ou promotions (cherche « {BRAND} »).",
      "Pour finaliser l'annulation, ouvre le lien et suis toutes les étapes jusqu'à la confirmation finale. Le lien est valable {CANCEL_LINK_DAYS} jours.",
    ],
  },
  ENC: {
    es: ['Gracias por contactar con {BRAND}. Si necesitas más ayuda, aquí estamos para ayudarte.'],
    en: ["Thank you for contacting {BRAND}. If you need any further assistance, we're here to help."],
    fr: ["Merci d'avoir contacté {BRAND}. Si tu as besoin d'aide supplémentaire, nous sommes là pour t'aider."],
  },
  O1: {
    es: [
      'Entendemos tu solicitud y queremos presentarte una alternativa especial, totalmente GRATUITA, para que aproveches {BRAND} al máximo.',
      'En lugar de procesar el reembolso, podemos activar para ti estos beneficios exclusivos:',
      '🎓 {OFFER_MONTHS} meses de acceso completo — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiales de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}',
      'Valor total: US$ {OFFER_O1_TOTAL}\nTú pagas: US$ 0',
      'Podrás seguir aprendiendo durante {OFFER_MONTHS} meses, disfrutar de los recursos adicionales de Premium, obtener certificados que fortalecen tus conocimientos en IA y recibir el e-book exclusivo sin ningún costo adicional.',
      '¿Te gustaría aceptar esta oferta?',
    ],
    en: [
      'We understand your request and would like to present a special, completely FREE alternative so you can get the most out of {BRAND}.',
      'Instead of processing the refund, we can activate these exclusive benefits for you:',
      '🎓 {OFFER_MONTHS} months of full access — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} Official AI Certificates — US$ {OFFER_CERT_PRICE}\n📘 Exclusive e-book — US$ {OFFER_EBOOK_PRICE}',
      'Total value: US$ {OFFER_O1_TOTAL}\nYou pay: US$ 0',
      "You can continue learning for {OFFER_MONTHS} months, enjoy Premium's additional resources, earn certificates that strengthen your AI knowledge, and receive the exclusive e-book at no extra cost.",
      'Would you like to accept this offer?',
    ],
    fr: [
      "Nous comprenons ta demande et souhaitons te proposer une alternative spéciale, entièrement GRATUITE, pour que tu profites pleinement d'{BRAND}.",
      'Au lieu de procéder au remboursement, nous pouvons activer pour toi ces avantages exclusifs :',
      "🎓 {OFFER_MONTHS} mois d'accès complet — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificats Officiels en IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusif — US$ {OFFER_EBOOK_PRICE}",
      'Valeur totale : US$ {OFFER_O1_TOTAL}\nTu paies : US$ 0',
      "Tu pourras continuer à apprendre pendant {OFFER_MONTHS} mois, profiter des ressources supplémentaires de Premium, obtenir des certificats qui renforcent tes connaissances en IA et recevoir l'e-book exclusif sans frais supplémentaires.",
      'Souhaites-tu accepter cette offre ?',
    ],
  },
  O2: {
    es: [
      'Entendemos tu solicitud y queremos presentarte una alternativa especial, totalmente GRATUITA, para que aproveches {BRAND} al máximo.',
      'En lugar de procesar el reembolso, podemos activar estos beneficios exclusivos:',
      '🎓 {OFFER_MONTHS} meses de acceso completo — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiales de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}',
      'Valor total: US$ {OFFER_O2_TOTAL}\nTú pagas: US$ 0',
      'Podrás seguir estudiando durante {OFFER_MONTHS} meses, usar las herramientas integradas del AI Pack, obtener certificados que fortalecen tu especialización en IA y recibir el e-book exclusivo sin pagar nada por estos beneficios.',
      '¿Te gustaría aceptar esta oferta?',
    ],
    en: [
      'We understand your request and would like to present a special, completely FREE alternative so you can get the most out of {BRAND}.',
      'Instead of processing the refund, we can activate these exclusive benefits:',
      '🎓 {OFFER_MONTHS} months of full access — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Official AI Certificates — US$ {OFFER_CERT_PRICE}\n📘 Exclusive e-book — US$ {OFFER_EBOOK_PRICE}',
      'Total value: US$ {OFFER_O2_TOTAL}\nYou pay: US$ 0',
      "You can continue studying for {OFFER_MONTHS} months, use the AI Pack's integrated tools, earn certificates that strengthen your AI specialization, and receive the exclusive e-book without paying anything for these benefits.",
      'Would you like to accept this offer?',
    ],
    fr: [
      "Nous comprenons ta demande et souhaitons te proposer une alternative spéciale, entièrement GRATUITE, pour que tu profites pleinement d'{BRAND}.",
      'Au lieu de procéder au remboursement, nous pouvons activer ces avantages exclusifs :',
      "🎓 {OFFER_MONTHS} mois d'accès complet — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificats Officiels en IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusif — US$ {OFFER_EBOOK_PRICE}",
      'Valeur totale : US$ {OFFER_O2_TOTAL}\nTu paies : US$ 0',
      "Tu pourras continuer à étudier pendant {OFFER_MONTHS} mois, utiliser les outils intégrés de l'AI Pack, obtenir des certificats qui renforcent ta spécialisation en IA et recevoir l'e-book exclusif sans rien payer pour ces avantages.",
      'Souhaites-tu accepter cette offre ?',
    ],
  },
  O3: {
    es: [
      'Entendemos tu solicitud y queremos presentarte una alternativa especial, totalmente GRATUITA, para que aproveches {BRAND} al máximo.',
      'En lugar de procesar el reembolso, podemos activar estos beneficios exclusivos que preparamos especialmente para ti:',
      '🎓 {OFFER_MONTHS} meses de acceso completo — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiales de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}',
      'Valor total: US$ {OFFER_O3_TOTAL}\nTú pagas: US$ 0',
      'Así podrás continuar tus estudios durante {OFFER_MONTHS} meses más, obtener certificados que fortalecen tu formación y especialización en inteligencia artificial y recibir un e-book exclusivo, sin pagar nada por estos beneficios.',
      'Queremos que tengas la oportunidad de aprovechar al máximo todo lo que {BRAND} tiene para ofrecer.',
      '¿Te gustaría aceptar esta oferta especial totalmente GRATUITA?',
    ],
    en: [
      'We understand your request and would like to present a special, completely FREE alternative so you can get the most out of {BRAND}.',
      'Instead of processing the refund, we can activate these exclusive benefits that we have prepared especially for you:',
      '🎓 {OFFER_MONTHS} months of full access — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} Official AI Certificates — US$ {OFFER_CERT_PRICE}\n📘 Exclusive e-book — US$ {OFFER_EBOOK_PRICE}',
      'Total value: US$ {OFFER_O3_TOTAL}\nYou pay: US$ 0',
      'This way, you can continue your studies for {OFFER_MONTHS} more months, earn certificates that strengthen your training and specialization in artificial intelligence, and receive an exclusive e-book, without paying anything for these benefits.',
      'We want you to have the opportunity to make the most of everything {BRAND} has to offer.',
      'Would you like to accept this completely FREE special offer?',
    ],
    fr: [
      "Nous comprenons ta demande et souhaitons te proposer une alternative spéciale, entièrement GRATUITE, pour que tu profites pleinement d'{BRAND}.",
      'Au lieu de procéder au remboursement, nous pouvons activer ces avantages exclusifs que nous avons préparés spécialement pour toi :',
      "🎓 {OFFER_MONTHS} mois d'accès complet — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificats Officiels en IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusif — US$ {OFFER_EBOOK_PRICE}",
      'Valeur totale : US$ {OFFER_O3_TOTAL}\nTu paies : US$ 0',
      "Ainsi, tu pourras poursuivre tes études pendant {OFFER_MONTHS} mois de plus, obtenir des certificats qui renforcent ta formation et ta spécialisation en intelligence artificielle et recevoir un e-book exclusif, sans rien payer pour ces avantages.",
      "Nous voulons que tu aies l'occasion de profiter pleinement de tout ce qu'{BRAND} a à offrir.",
      'Souhaites-tu accepter cette offre spéciale entièrement GRATUITE ?',
    ],
  },
  RS: {
    es: [
      'Gracias por tu respuesta. Lamentamos que la primera propuesta no haya cumplido tus expectativas.',
      'Después de revisar tu caso, queremos ofrecerte una segunda alternativa excepcional: un reembolso del {RS_PERCENT}% del valor pagado, al mismo método de pago que utilizaste. Según tu banco, puede tardar de {RS_BANK_MIN} a {RS_BANK_MAX} días hábiles en reflejarse (en algunos casos puede llegar hasta {RS_BANK_LIMIT} días).',
      'Además, mantendrás tu acceso a la plataforma, los cursos, los materiales y los recursos hasta el final del período que ya pagaste.',
      '¿Podrías confirmarnos si aceptas el reembolso del {RS_PERCENT}%?',
    ],
    en: [
      "Thank you for your reply. We're sorry the first proposal didn't meet your expectations.",
      "After reviewing your case, we'd like to offer you a second, exceptional alternative: a {RS_PERCENT}% refund of the amount paid, returned to the same payment method you used. Depending on your bank, it may take {RS_BANK_MIN} to {RS_BANK_MAX} business days to appear (in some cases it may take up to {RS_BANK_LIMIT} days).",
      'You will also keep your access to the platform, courses, materials and resources until the end of the period you have already paid for.',
      'Could you confirm that you accept the {RS_PERCENT}% refund?',
    ],
    fr: [
      "Merci pour ta réponse. Nous sommes désolés que la première proposition n'ait pas répondu à tes attentes.",
      "Après avoir étudié ton cas, nous souhaitons te proposer une deuxième alternative exceptionnelle : un remboursement de {RS_PERCENT} % du montant payé, sur le même moyen de paiement que celui que tu as utilisé. Selon ta banque, le délai peut être de {RS_BANK_MIN} à {RS_BANK_MAX} jours ouvrés (dans certains cas, cela peut prendre jusqu'à {RS_BANK_LIMIT} jours).",
      "Tu conserveras également ton accès à la plateforme, aux cours, aux supports et aux ressources jusqu'à la fin de la période déjà payée.",
      'Peux-tu nous confirmer que tu acceptes le remboursement de {RS_PERCENT} % ?',
    ],
  },
  METHODS: {
    es: ['Los métodos de pago disponibles aparecen en la página de pago de nuestro sitio, antes de que confirmes el pago; allí puedes ver si el tuyo se puede usar.', 'Los pagos se realizan en dólares estadounidenses y tu banco convierte el valor a tu moneda.'],
    en: ['The available payment methods are shown on the payment page of our website before you confirm the payment, so you can check there whether yours can be used.', 'Payments are made in US dollars, and your bank converts the amount to your currency.'],
    fr: ["Les moyens de paiement disponibles s'affichent sur la page de paiement de notre site avant que tu confirmes le paiement ; tu peux y vérifier si le tien est accepté.", 'Les paiements se font en dollars américains et ta banque convertit le montant dans ta devise.'],
  },
  CONTACT: {
    es: ['Nuestra atención es solo por correo electrónico, por esta misma dirección. {BRAND} no hace llamadas ni usa WhatsApp para contactar a los alumnos ni para enviar ofertas.', 'Puedes responder a este correo con lo que necesites y te ayudamos por aquí.'],
    en: ['Our support is provided only by email, through this same address. {BRAND} does not make phone calls and does not use WhatsApp to contact students or to send offers.', "You can reply to this email with whatever you need and we'll help you here."],
    fr: ["Notre support se fait uniquement par e-mail, à cette même adresse. {BRAND} ne passe pas d'appels et n'utilise pas WhatsApp pour contacter les élèves ou envoyer des offres.", "Tu peux répondre à cet e-mail avec ce dont tu as besoin et nous t'aiderons ici."],
  },
  INVOICE: {
    es: ['{BRAND} no emite facturas. Los datos de tu compra están en el comprobante de pago que recibiste por correo electrónico.'],
    en: ['{BRAND} does not issue invoices. The details of your purchase are on the payment receipt you received by email.'],
    fr: ["{BRAND} n'émet pas de factures. Les détails de ton achat figurent sur le justificatif de paiement que tu as reçu par e-mail."],
  },
};

const ACCESS: Record<Lang, string[]> = {
  es: [
    'Entrar es muy sencillo, desde el navegador del celular o la computadora (no hay app en las tiendas):',
    '1. Abre {AUTH_URL}\n2. Escribe el correo de tu compra: {EMAIL}\n3. Si no tienes contraseña, toca "Olvidé mi contraseña" y te llegará un correo para crearla (revisa también el spam).\n4. Ya dentro, las clases van en orden, paso a paso, y puedes avanzar a tu ritmo.',
    'Si la página no carga, abre {RESET_CACHE_URL} y vuelve a entrar. Si aun así no puedes, respóndenos con una captura de pantalla.',
  ],
  en: [
    'Getting in is easy, from the browser on your phone or computer (there is no app in the stores):',
    '1. Open {AUTH_URL}\n2. Enter the email used for your purchase: {EMAIL}\n3. If you don\'t have a password, tap "Forgot my password" and you\'ll get an email to create one (please check spam too).\n4. Once inside, the lessons are in order, step by step, and you can go at your own pace.',
    "If the page doesn't load, open {RESET_CACHE_URL} and sign in again. If you still can't get in, please reply with a screenshot.",
  ],
  fr: [
    "Se connecter est très simple, depuis le navigateur du téléphone ou de l'ordinateur (il n'y a pas d'application dans les stores) :",
    "1. Ouvre {AUTH_URL}\n2. Saisis l'adresse e-mail de ton achat : {EMAIL}\n3. Si tu n'as pas de mot de passe, clique sur « Mot de passe oublié » et tu recevras un e-mail pour le créer (pense à vérifier les spams).\n4. Une fois connecté(e), les leçons sont dans l'ordre, pas à pas, et tu avances à ton rythme.",
    "Si la page ne se charge pas, ouvre {RESET_CACHE_URL} puis reconnecte-toi. Si cela ne fonctionne toujours pas, réponds-nous avec une capture d'écran.",
  ],
  pt: PT_ACCESS,
  ...EXTRA_ACCESS,
};

const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOT_DECIMAL_LANGS = new Set<Lang>(['en', 'ja', 'ko', 'th', 'hi']);

export function formatDate(ptDate: string, lang: FullLang): string {
  if (lang !== 'en') return ptDate;
  const m = ptDate.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${EN_MONTHS[Number(m[2]) - 1]} ${Number(m[1])}, ${m[3]}` : ptDate;
}

/** "13.90 USD" → "13,90 USD" nos idiomas europeus com vírgula decimal. */
function money(p: PanelPayment, lang: FullLang): string {
  return `${DOT_DECIMAL_LANGS.has(lang) ? p.amount : p.amount.replace('.', ',')} ${p.currency}`;
}

const KIND_TEXT: Record<Lang, { sub: string; addon: string }> = {
  es: { sub: 'suscripción mensual', addon: 'pago único, no se renueva' },
  en: { sub: 'monthly subscription', addon: 'one-time payment, does not renew' },
  fr: { sub: 'abonnement mensuel', addon: 'paiement unique, sans renouvellement' },
  ...EXTRA_KIND_TEXT,
};

/** Nome do produto como o cliente entende ("EduclyPremium.AddOn" → "EDUCLY Premium"). */
export function productLabel(raw: string, lang: FullLang): string {
  const n = raw.trim();
  if (paymentKind({ product: n }) === 'subscription') {
    return ({ es: 'Suscripción EDUCLY', en: 'EDUCLY subscription', fr: 'Abonnement EDUCLY', ...EXTRA_SUB_LABEL } as Record<Lang, string>)[lang];
  }
  if (/premium/i.test(n) && /pack/i.test(n)) return 'EDUCLY Premium + AI Pack';
  if (/combo/i.test(n)) return 'EDUCLY Combo';
  if (/premium|freelanc/i.test(n)) return 'EDUCLY Premium';
  if (/ai ?pack/i.test(n)) return 'EDUCLY AI Pack';
  if (/3 ?day|3 ?dias|3 ?d[ií]as|three day/i.test(n)) {
    return ({ es: 'Desafío de 3 Días', en: '3-Day Challenge', fr: 'Défi de 3 jours', ...EXTRA_CHALLENGE_LABEL } as Record<Lang, string>)[lang];
  }
  return n;
}

function chargeList(payments: PanelPayment[], lang: FullLang): string {
  return payments
    .map((p) => {
      const sub = paymentKind(p) === 'subscription';
      return `• ${formatDate(p.date, lang)} — ${productLabel(p.product, lang)}: ${money(p, lang)} (${sub ? KIND_TEXT[lang].sub : KIND_TEXT[lang].addon})`;
    })
    .join('\n');
}

function nextCharge(s: ConversationSnapshot): string | null {
  return s.panel.nextCharge?.match(/\d{2}\/\d{2}\/\d{4}/)?.[0] ?? null;
}

function renewalSentence(s: ConversationSnapshot, lang: FullLang, now: Date, guaranteeDays: number = DEFAULT_VARS.guaranteeDays): string {
  const { status } = computeFacts(s.panel, now, guaranteeDays);
  if (status === 'cancelled' || status === 'scheduled') {
    if (!isCoreLang(lang)) return EXTRA_RENEWAL_CANCELLED[lang];
    return {
      es: 'Tu suscripción ya figura como cancelada, así que no habrá nuevas renovaciones ni cobros.',
      en: 'Your subscription is already canceled, so there will be no further renewals or charges.',
      fr: "Ton abonnement est déjà annulé, il n'y aura donc aucun nouveau renouvellement ni prélèvement.",
    }[lang];
  }
  const next = nextCharge(s);
  const date = next ? formatDate(next, lang) : null;
  if (!isCoreLang(lang)) return EXTRA_RENEWAL_ACTIVE[lang](date);
  return {
    es: `La suscripción es mensual y se renueva automáticamente hasta que se cancele.${date ? ` La próxima fecha de cobro que figura en tu cuenta es el ${date}.` : ''}`,
    en: `The subscription is monthly and renews automatically until you cancel it.${date ? ` The next billing date on your account is ${date}.` : ''}`,
    fr: `L'abonnement est mensuel et se renouvelle automatiquement jusqu'à son annulation.${date ? ` La prochaine date de prélèvement indiquée sur ton compte est le ${date}.` : ''}`,
  }[lang];
}

/** O que fazer com o link de cancelamento junto do texto: mandar pelo botão depois, ou avisar que já foi. */
export type CancelLinkStep = 'send' | 'sent';

const TERMS: Record<Lang, string> = {
  es: 'Puedes consultar nuestros términos aquí:\n{TERMS_LINKS}',
  en: 'You can review our terms here:\n{TERMS_LINKS}',
  fr: 'Tu peux consulter nos conditions ici :\n{TERMS_LINKS}',
  ...EXTRA_TERMS,
};

/** Última frase sobre o cancelamento: link a caminho, link já enviado ou assinatura já cancelada. */
function cancelStatusSentence(s: ConversationSnapshot, lang: FullLang, now: Date, link?: CancelLinkStep, guaranteeDays: number = DEFAULT_VARS.guaranteeDays): string | undefined {
  if (link === 'send') {
    if (!isCoreLang(lang)) return EXTRA_CANCEL_STATUS[lang].send;
    return {
      es: 'Te enviamos el enlace de cancelación en un correo aparte para que puedas evitar las próximas renovaciones.',
      en: 'We are sending you the cancellation link in a separate email so you can stop future renewals.',
      fr: "Nous t'envoyons le lien d'annulation dans un e-mail séparé pour que tu puisses éviter les prochains renouvellements.",
    }[lang];
  }
  if (link === 'sent') {
    if (!isCoreLang(lang)) return EXTRA_CANCEL_STATUS[lang].sent;
    return {
      es: 'El enlace para cancelar tu suscripción ya fue enviado a tu correo; revisa tu bandeja de entrada y la carpeta de spam.',
      en: 'The link to cancel your subscription has already been sent to your email; please check your inbox and spam folder.',
      fr: "Le lien pour annuler ton abonnement t'a déjà été envoyé par e-mail ; vérifie ta boîte de réception et tes spams.",
    }[lang];
  }
  const { status } = computeFacts(s.panel, now, guaranteeDays);
  if (status === 'cancelled' || status === 'scheduled') {
    if (!isCoreLang(lang)) return EXTRA_CANCEL_STATUS[lang].cancelled;
    return {
      es: 'Tu suscripción ya figura como cancelada, así que no habrá nuevos cobros.',
      en: 'Your subscription is already cancelled, so there will be no new charges.',
      fr: "Ton abonnement est déjà annulé, il n'y aura donc aucun nouveau prélèvement.",
    }[lang];
  }
  return undefined;
}

const CANCEL_VS_REFUND: Record<Lang, string> = {
  es: 'Ten en cuenta que cancelar y reembolsar son procedimientos diferentes: cancelar tu suscripción evita las próximas renovaciones, pero no devuelve los montos ya cobrados.',
  en: 'Please note that cancelling and refunding are different procedures: cancelling your subscription stops future renewals, but it does not refund amounts already charged.',
  fr: "Note que l'annulation et le remboursement sont deux démarches différentes : annuler ton abonnement empêche les prochains renouvellements, mais ne rembourse pas les montants déjà prélevés.",
  ...EXTRA_CANCEL_VS_REFUND,
};

/** Quem diz que não reconhece a cobrança: lembrar como funciona a assinatura (UVP), sem citar valores. */
const UVP: Record<Lang, string> = {
  es: '{BRAND} funciona con una suscripción mensual: las condiciones, el valor y la renovación automática cada {BILLING_CYCLE_DAYS} días se muestran en la página de pago y se aceptan antes del primer pago. Por eso, después del primer pago aparecen las renovaciones mensuales.',
  en: '{BRAND} works with a monthly subscription: the conditions, the price and the automatic renewal every {BILLING_CYCLE_DAYS} days are shown on the payment page and accepted before the first payment. That is why monthly renewals appear after the first payment.',
  fr: "{BRAND} fonctionne avec un abonnement mensuel : les conditions, le prix et le renouvellement automatique tous les {BILLING_CYCLE_DAYS} jours sont affichés sur la page de paiement et acceptés avant le premier paiement. C'est pourquoi des renouvellements mensuels apparaissent après le premier paiement.",
  ...EXTRA_UVP,
};

const HOW: Record<Lang, { what: string; learn: string; buyer: string; lead: string }> = {
  es: {
    what: '{BRAND} es un programa en línea para aprender a usar la Inteligencia Artificial de forma práctica, paso a paso, aunque nunca la hayas usado. La ruta principal dura {PATH_DAYS} días, con lecciones cortas de unos {DAILY_MINUTES} minutos al día, desde el navegador del celular o la computadora.',
    learn: 'Aprendes a usar la IA para crear contenido, redactar textos, organizar tareas, generar imágenes, automatizar actividades y descubrir nuevas herramientas, tanto en tu vida personal como profesional. Todo es muy práctico y los resultados dependen de tu dedicación.',
    buyer: 'Para empezar, entra en {AUTH_URL} con el correo de tu compra, ve a las rutas de aprendizaje y sigue las lecciones en orden, desde la primera. Si no encuentras las lecciones, envíanos una captura de pantalla y te orientamos.',
    lead: 'Es una suscripción mensual de pago que se renueva sola. El valor y las formas de pago aparecen en la página de pago, antes de confirmar. No es un empleo ni una fuente de ingresos.',
  },
  en: {
    what: '{BRAND} is an online program to learn how to use Artificial Intelligence in a practical way, step by step, even if you have never used it before. The main path lasts {PATH_DAYS} days, with short lessons of about {DAILY_MINUTES} minutes a day, in the browser on your phone or computer.',
    learn: 'You learn to use AI to create content, write texts, organize tasks, generate images, automate activities and discover new tools, both in your personal and professional life. Everything is very practical, and the results depend on your dedication.',
    buyer: "To start, log in at {AUTH_URL} with the email you used for your purchase, go to the learning paths and follow the lessons in order, starting with the first one. If you can't find the lessons, send us a screenshot and we'll guide you.",
    lead: 'It is a paid monthly subscription that renews automatically. The price and the payment methods are shown on the payment page before you confirm anything. It is not a job or a source of income.',
  },
  fr: {
    what: "{BRAND} est un programme en ligne pour apprendre à utiliser l'Intelligence Artificielle de façon pratique, étape par étape, même si tu ne l'as jamais utilisée. Le parcours principal dure {PATH_DAYS} jours, avec des leçons courtes d'environ {DAILY_MINUTES} minutes par jour, depuis le navigateur du téléphone ou de l'ordinateur.",
    learn: "Tu apprends à utiliser l'IA pour créer du contenu, rédiger des textes, organiser des tâches, générer des images, automatiser des activités et découvrir de nouveaux outils, dans ta vie personnelle comme professionnelle. Tout est très pratique et les résultats dépendent de ton implication.",
    buyer: "Pour commencer, connecte-toi sur {AUTH_URL} avec l'e-mail de ton achat, va dans les parcours d'apprentissage et suis les leçons dans l'ordre, à partir de la première. Si tu ne trouves pas les leçons, envoie-nous une capture d'écran et nous t'orienterons.",
    lead: "C'est un abonnement mensuel payant qui se renouvelle automatiquement. Le prix et les moyens de paiement s'affichent sur la page de paiement avant toute confirmation. Ce n'est pas un emploi ni une source de revenus.",
  },
  pt: PT_HOW,
  ...EXTRA_HOW,
};

const RFP_BODY: Record<Lang, string[]> = {
  es: [
    'Gracias por contactarnos. Entendemos tu solicitud y queremos ser totalmente transparentes contigo.',
    'Según los Términos y Condiciones aceptados en el momento de la compra, el reembolso puede solicitarse dentro de los {GUARANTEE_DAYS} días posteriores a la compra inicial. Como ese plazo ya ha pasado, lamentablemente no podemos realizar el reembolso.',
  ],
  en: [
    'Thank you for contacting us. We understand your request and want to be fully transparent with you.',
    'Under the Terms and Conditions accepted at the time of purchase, refunds can be requested within {GUARANTEE_DAYS} days of the initial purchase. As that period has already passed, unfortunately we are unable to process a refund.',
  ],
  fr: [
    'Merci de nous avoir contactés. Nous comprenons ta demande et voulons être totalement transparents avec toi.',
    "Selon les Conditions générales acceptées au moment de l'achat, le remboursement peut être demandé dans les {GUARANTEE_DAYS} jours suivant l'achat initial. Ce délai étant dépassé, nous ne pouvons malheureusement pas effectuer le remboursement.",
  ],
  ...EXTRA_RFP_BODY,
};

const RBR_BODY: Record<Lang, string[]> = {
  es: [
    'Gracias por contactarnos. Entendemos tu preocupación y queremos explicártelo con claridad.',
    '{BRAND} funciona con una suscripción mensual que se renueva automáticamente cada {BILLING_CYCLE_DAYS} días hasta que la canceles. Los {PATH_DAYS} días corresponden a la duración del programa de entrenamiento, no a la duración de la suscripción.',
    'El último cobro en tu cuenta corresponde a esta renovación mensual automática. Las renovaciones procesadas correctamente no son elegibles para reembolso.',
    'Cancelar y reembolsar son procedimientos diferentes: cancelar evita las próximas renovaciones, pero no devuelve los montos ya cobrados.',
  ],
  en: [
    'Thank you for contacting us. We understand your concern and want to explain it clearly.',
    '{BRAND} works with a monthly subscription that renews automatically every {BILLING_CYCLE_DAYS} days until you cancel it. The {PATH_DAYS} days refer to the length of the training program, not to the duration of the subscription.',
    'The last charge on your account corresponds to this automatic monthly renewal. Renewals that have been correctly processed are not eligible for a refund.',
    'Cancelling and refunding are different procedures: cancelling stops future renewals, but it does not refund amounts already charged.',
  ],
  fr: [
    'Merci de nous avoir contactés. Nous comprenons ton inquiétude et voulons te l’expliquer clairement.',
    "{BRAND} fonctionne avec un abonnement mensuel qui se renouvelle automatiquement tous les {BILLING_CYCLE_DAYS} jours jusqu'à ce que tu l'annules. Les {PATH_DAYS} jours correspondent à la durée du programme de formation, et non à la durée de l'abonnement.",
    'Le dernier prélèvement sur ton compte correspond à ce renouvellement mensuel automatique. Les renouvellements correctement effectués ne sont pas éligibles à un remboursement.',
    "L'annulation et le remboursement sont deux démarches différentes : annuler empêche les prochains renouvellements, mais ne rembourse pas les montants déjà prélevés.",
  ],
  ...EXTRA_RBR_BODY,
};

/** Resolve o texto fixo de um caso para qualquer um dos 11 idiomas oficiais. */
function fixedText(id: CaseId, lang: Lang): string[] | undefined {
  if (id in PVENDAS_ALL) return PVENDAS_ALL[id as keyof typeof PVENDAS_ALL][lang];
  if (id in WAVE2_ALL) return WAVE2_ALL[id as keyof typeof WAVE2_ALL][lang];
  if (isCoreLang(lang)) return FIXED[id]?.[lang];
  const extraLang = lang as ExtraLang;
  if (id in PVENDAS_EXTRA) return PVENDAS_EXTRA[id as keyof typeof PVENDAS_EXTRA][extraLang];
  if (id in EXTRA_ACCOUNT_FIXED) return EXTRA_ACCOUNT_FIXED[id as keyof typeof EXTRA_ACCOUNT_FIXED][extraLang];
  if (lang === 'pt') return (PT_SIMPLE_FIXED as Partial<Record<SimpleFixedKey, string[]>>)[id as SimpleFixedKey];
  return extraFixedText(id, lang);
}

/** Texto padrão (corpo sem saudação, com placeholders {VAR}) para exibir no editor de Opções. */
export function getDefaultTemplateBody(id: CaseId, lang: Lang): string | null {
  const fixed = fixedText(id, lang);
  if (fixed) return fixed.join('\n\n');
  if (id === 'ACCESS') return ACCESS[lang].join('\n\n');
  if (id === 'HOW') {
    const h = HOW[lang];
    return [h.what, h.learn, h.lead].join('\n\n');
  }
  if (id === 'RFP') return [...RFP_BODY[lang], CANCEL_VS_REFUND[lang], TERMS[lang]].join('\n\n');
  if (id === 'RBR') return [...RBR_BODY[lang], TERMS[lang]].join('\n\n');
  return null;
}

/** Indica se o par (caso, idioma) possui texto editável no banco de respostas. */
export const isEditableCase = (id: CaseId, lang: Lang): boolean => getDefaultTemplateBody(id, lang) !== null;

/** Gera pré-visualização da resposta (saudação + corpo personalizado ou padrão, com variáveis resolvidas). */
export function previewCase(id: CaseId, lang: Lang, customization?: BotCustomization, sampleEmail = 'cliente@exemplo.com'): string | null {
  const custom = customization ?? DEFAULT_CUSTOMIZATION;
  const body = custom.templates[id]?.[lang]?.trim() || getDefaultTemplateBody(id, lang);
  if (!body) return null;
  return join(custom.vars, lang, { EMAIL: sampleEmail }, body);
}

/** Monta o texto do caso. null = este caso não pode sair com estes dados. */
export function renderCase(
  id: CaseId,
  lang: Lang,
  s: ConversationSnapshot,
  now: Date = new Date(),
  link?: CancelLinkStep,
  customization?: BotCustomization,
): string | null {
  const custom = customization ?? DEFAULT_CUSTOMIZATION;
  const vars = custom.vars;
  const override = custom.templates[id]?.[lang]?.trim();
  const extra = s.ticket.email ? { EMAIL: s.ticket.email } : undefined;

  if (id === 'PAY' && !vars.startLinks[lang]?.trim()) return null;
  if (id === 'LA' && s.panel.accountEmail !== s.ticket.email) return null;

  const fixed = fixedText(id, lang);
  if (fixed) {
    if (override) return join(vars, lang, extra, override);
    if (id === 'C3' && s.panel.scheduledCancelUntil) {
      const until = formatDate(s.panel.scheduledCancelUntil, lang);
      const accessSentence = isCoreLang(lang)
        ? {
            es: `Mantendrás tu acceso a la plataforma hasta el ${until}.`,
            en: `You will keep access to the platform until ${until}.`,
            fr: `Tu conserveras l'accès à la plateforme jusqu'au ${until}.`,
          }[lang]
        : EXTRA_C3_UNTIL[lang](until);
      return join(vars, lang, extra, fixed[0], accessSentence, ...fixed.slice(1));
    }
    return join(vars, lang, extra, ...fixed);
  }
  const bought = s.panel.state === 'loaded';

  if (id === 'ACCESS') {
    if (s.panel.accountEmail !== s.ticket.email) return null;
    return override ? join(vars, lang, extra, override) : join(vars, lang, extra, ...ACCESS[lang]);
  }

  if (id === 'HOW') {
    if (override) return join(vars, lang, extra, override);
    const h = HOW[lang];
    return join(vars, lang, extra, h.what, h.learn, bought && s.panel.accountEmail === s.ticket.email ? h.buyer : h.lead);
  }

  const facts = computeFacts(s.panel, now, vars.guaranteeDays);

  if (id === 'EXP' || id === 'RENEW') {
    if (!s.panel.payments.length || s.panel.payments.some((p) => !p.amount || !p.currency)) return null;
    const list = chargeList(s.panel.payments, lang);
    const intro = isCoreLang(lang)
      ? {
          es: 'Revisamos tu cuenta. Estos son los pagos que aparecen en ella:',
          en: 'We checked your account. These are the payments on it:',
          fr: 'Nous avons vérifié ton compte. Voici les paiements qui y figurent :',
        }[lang]
      : EXTRA_EXP_INTRO[lang];
    const outro = isCoreLang(lang)
      ? {
          es: 'Si en tu extracto ves algún cobro que no está en esta lista, respóndenos con la fecha y el valor.',
          en: 'If you see a charge on your statement that is not on this list, please reply with its date and amount.',
          fr: 'Si tu vois sur ton relevé un prélèvement qui ne figure pas dans cette liste, réponds-nous avec la date et le montant.',
        }[lang]
      : EXTRA_EXP_OUTRO[lang];
    const doesNotRecognize = has('notMe', s.pendingText) || has('charged', s.pendingText);
    return id === 'EXP'
      ? join(vars, lang, extra, intro, list, doesNotRecognize && UVP[lang], renewalSentence(s, lang, now, vars.guaranteeDays), outro)
      : join(vars, lang, extra, renewalSentence(s, lang, now, vars.guaranteeDays));
  }

  if (id === 'RFP') {
    if (facts.withinGuarantee !== false) return null;
    if (override) return join(vars, lang, extra, override, cancelStatusSentence(s, lang, now, link, vars.guaranteeDays));
    return join(vars, lang, extra, ...RFP_BODY[lang], CANCEL_VS_REFUND[lang], cancelStatusSentence(s, lang, now, link, vars.guaranteeDays), TERMS[lang]);
  }

  if (id === 'RBR') {
    if (!facts.lastChargeIsRenewal) return null;
    if (override) return join(vars, lang, extra, override, cancelStatusSentence(s, lang, now, link, vars.guaranteeDays));
    return join(vars, lang, extra, ...RBR_BODY[lang], cancelStatusSentence(s, lang, now, link, vars.guaranteeDays), TERMS[lang]);
  }
  return null;
}
