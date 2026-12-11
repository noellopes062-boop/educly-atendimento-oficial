import { normalizeText } from './utils';

/**
 * Sinais do texto (es/en/fr/pt), sem IA. Os padrões rodam no texto normalizado: minúsculo e sem acento.
 * Sinal de risco sobrando = caso da equipe; é de propósito (falha fechada).
 */

/* ---------- limpeza ---------- */

const BOILERPLATE_LINE_RE =
  /^(\(sem conte[uú]do\)|\(no content\)|(sent from (my|yahoo|outlook|mail)|sent with|enviado (desde|con|de|do) (mi|meu|yahoo|outlook|gmail|samsung)?|envoy[eé] (de|depuis) (mon|ma)|get outlook for|obt[eé]n(er)? outlook|obter o outlook|t[eé]l[eé]charger outlook|yahoo mail|libre de virus|virus-free|null|undefined)\b)/i;

/** Onde começa a citação colada no corpo ("El lun... escribió:", "On ... wrote:", "Mensaje original"). */
const QUOTE_RE =
  /\n?\s*(-{2,}\s*(original message|mensaje original|message d'origine|mensagem original|forwarded message|mensaje reenviado)|(el|on|le|em)\s[^\n]{4,120}\n?[^\n]{0,80}(escribi[oó]|wrote|a [eé]crit|escreveu)\s*:|(de|from)\s*:\s[^\n]{0,80}educly[^\n]*\n)/i;

/**
 * Corta o NOSSO e-mail citado. Não corta quando a citação é do próprio cliente (o pedido dele está lá dentro) nem
 * quando antes dela não sobra texto.
 */
export function stripQuoted(text: string): string {
  const m = text.match(QUOTE_RE);
  if (!m || m.index === undefined || m.index <= 0) return text;
  const header = text.slice(m.index, m.index + m[0].length + 160);
  if (!/educly/i.test(header)) return text;
  const head = text.slice(0, m.index).trim();
  const useful = head.split('\n').filter((line) => line.trim() && !BOILERPLATE_LINE_RE.test(line.trim()));
  return useful.length ? head : text;
}

/** Tira citação colada, "Enviado desde mi iPhone", "(sem conteúdo)" e afins. */
export function stripBoilerplate(text: string): string {
  return stripQuoted(text)
    .split('\n')
    .filter((line) => !BOILERPLATE_LINE_RE.test(line.trim()))
    .join('\n')
    .trim();
}

const REPLY_PREFIX_RE = /^\s*(re|rv|fw|fwd|aw|tr|ref|res|enc)\s*(\[\d+\])?\s*:/i;
const FORWARD_PREFIX_RE = /^\s*(fw|fwd|rv|tr|enc)\s*:/i;

/** O assunto foi escrito pelo cliente (não é "Re:" de um e-mail nosso)? */
export const isOwnSubject = (subject: string): boolean => Boolean(subject.trim()) && !REPLY_PREFIX_RE.test(subject);
export const isForwardSubject = (subject: string): boolean => FORWARD_PREFIX_RE.test(subject);

/* ---------- palavras soltas ---------- */

const tokens = (text: string): string[] => normalizeText(text).match(/[\p{L}\p{M}\p{N}']+/gu) ?? [];

const GREETING = new Set(
  [
    'hola ola oi holi hello hi hey hii helo bonjour salut bonsoir coucou alo buenas buenos buena buen bom boa dias dia tardes tarde noches noche noite good morning afternoon evening night day saludos cordial cordiales un una cordialmente como estan esta estas que tal how are you todo tudo bien bem equipo equipe educly team support soporte suporte estimados estimado senores senor dear sir madam contact app com ayuda help ajuda',
    // Italiano, Alemão, Polonês
    'ciao salve buongiorno buonasera buonanotte hallo guten morgen tag abend servus moin grusse czesc witam dzien dobry dobry wieczor hej pomoc hilfe aiuto',
    // Hindi, Japonês, Tailandês, Coreano
    'नमस्ते नमस्कार हेलो हाय हैलो प्रणाम こんにちは こんばんは おはよう おはようございます もしもし สวัสดี สวัสดีครับ สวัสดีค่ะ หวัดดี 안녕하세요 안녕 안녕하십니까 반갑습니다',
  ]
    .join(' ')
    .split(' '),
);
const COURTESY_CORE = new Set(
  [
    'gracias thanks thank thx ty merci obrigado obrigada valeu ok okay okey okis vale perfecto perfeito certo combinado entendi perfect listo entendido understood dacuerdo acuerdo accord excelente genial super amen bendiciones',
    // Italiano, Alemão, Polonês
    'grazie mille perfetto capito daccordo danke dankeschon vielen dank perfekt verstanden alles klar dziekuje dzieki dziekujemy super swietnie rozumiem dobrze jasne',
    // Hindi, Japonês, Tailandês, Coreano
    'धन्यवाद शुक्रिया थैंक्यू थैंक्स ठीक समझ ありがとう ありがとうございます ありがとうございました 感謝 了解 わかりました 承知しました ขอบคุณ ขอบคุณครับ ขอบคุณค่ะ ขอบคุณมาก ขอบคุณมากครับ ขอบคุณมากค่ะ โอเค รับทราบ เข้าใจแล้ว 감사합니다 감사해요 고맙습니다 고마워요 알겠습니다 알겠어요 네 감사',
  ]
    .join(' ')
    .split(' '),
);
const COURTESY = new Set([
  ...COURTESY_CORE,
  ...GREETING,
  ...[
    'muchas muchisimas mil muy muito amable amables very much so many a lot great good got it beaucoup bien igualmente feliz bueno por pela pelo todo toda la el los las su sus tu tus de nada para y e the for your reply response answer atencion atencao respuesta resposta retorno informacion informacao info information favor lo le les d dios deus abencoe los bendiga god bless pour votre reponse et pero me parece nice cool si sim claro',
    // Italiano, Alemão, Polonês
    'molto tante per la risposta aiuto gentile sehr fur die antwort hilfe freundlich za odpowiedz pomoc bardzo prosze',
    // Hindi, Japonês, Tailandês, Coreano
    'बहुत आपका आपकी मदद के लिए है जी ครับ ค่ะ มาก เลย นะครับ นะคะ 정말 너무 대단히 답변 도움',
  ]
    .join(' ')
    .split(' '),
]);

const EMOJI_ONLY_RE = /^[\s\p{Extended_Pictographic}‍️\u{1f3fb}-\u{1f3ff}.!,]+$/u;

export function isEmptyText(text: string): boolean {
  return !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(stripBoilerplate(text));
}

export function isGreetingOnly(text: string): boolean {
  const t = tokens(stripBoilerplate(text));
  return t.length > 0 && t.length <= 9 && t.every((w) => GREETING.has(w));
}

export function isThanksOrReaction(text: string): boolean {
  const body = stripBoilerplate(text);
  if (!body) return false;
  if (EMOJI_ONLY_RE.test(body)) return true;
  if (/\b(reacciono (a|con|al)|reacted to|a reagi|reagiu a|liked (a|your) message)\b/.test(normalizeText(body))) return true;
  if (body.includes('?') || body.includes('¿')) return false;
  const t = tokens(body);
  return t.length > 0 && t.length <= 14 && t.some((w) => COURTESY_CORE.has(w)) && t.every((w) => COURTESY.has(w));
}

/* ---------- padrões ---------- */

const re = (...parts: string[]): RegExp => new RegExp(parts.join('|'));

const PATTERNS = {
  /** Resposta automática clássica ou erro de entrega (ignora sempre). */
  autoReply: re(
    'out of (the )?office',
    'automatic reply',
    'auto-?reply',
    '\\[auto-?reply\\]',
    'respuesta automatica',
    'fuera de (la )?oficina',
    'reponse automatique',
    'resposta automatica',
    'mailer-daemon',
    'delivery (status|has failed|failure)',
    'undeliverable',
    'undelivered',
    'address not found',
    'mail delivery',
    'postmaster',
    'message blocked',
    'risposta automatica',
    'resposta automatica',
    'fora do escritorio',
    'fuori ufficio',
    'automatische antwort',
    'abwesenheitsnotiz',
    'odpowiedz automatyczna',
    '自動返信',
    '자동 응답',
    'ตอบกลับอัตโนมัติ',
    'स्वचालित उत्तर',
  ),
  /** Auto-responders de helpdesks externos e notificações (evita loop infinito de /f quando não há compra). */
  helpdeskAuto: re(
    '(please )?reply above this line',
    'your request (for assistance )?has been received',
    "we('ve| have) received your (message|request|email|ticket|inquiry)",
    'your (email|message|ticket) (was|has been) received',
    'case #\\s*[a-z0-9-]+.{0,20}created',
    'support ticket.{0,25}created',
    'unmanaged email address',
    'send-?only',
    'do not reply to this (email|message)',
    'this is an automated (message|email|response)',
    "you've got a new \\d-star review",
    "review you've flagged",
  ),
  /** Crise emocional ou risco de autoextermínio: bloqueio rígido imediato para humano prioritário. */
  crisis: re(
    'suicid',
    'kill myself',
    'end my life',
    'take my (own )?life',
    '(want|wanna|going) to die',
    '(hurt|harm) myself',
    'self[- ]?harm',
    'no reason to live',
    "(don'?t|do not) want to live",
    "can'?t go on living",
    'matarme',
    'quitarme la vida',
    '(acabar|terminar) con mi vida',
    '(quiero|ganas de) morir',
    'no quiero (seguir )?viv',
    'autolesion',
    'hacerme dano',
    'me tuer',
    'mettre fin a mes jours',
    'en finir avec la vie',
    'envie de mourir',
    'ne veux plus vivre',
    'me matar',
    'tirar minha vida',
    'acabar com minha vida',
    'quero morrer',
    'nao quero mais viver',
    'automutil',
    'uccidermi',
    'togliermi la vita',
    'selbstmord',
    'mich umbringen',
    'samobojstw',
    'zabic sie',
    '自殺',
    '死にたい',
    '자살',
    '죽고 싶',
    'ฆ่าตัวตาย',
    'อยากตาย',
    'आत्महत्या',
    'खुद को मार',
  ),
  unsubscribe: re(
    '^(stop[.! ]*)+$',
    'stop (sending|emailing|mailing|contacting|messaging|texting|bothering)',
    '\\bunsubscribe\\b',
    '(no|ya no|nunca) (me )?(envie|mande|escriba|manden|envien|escriban)',
    'dejen de (enviar|mandar|escribir|molestar)',
    'remove me',
    'take me off',
    'no quiero (recibir )?mas (correo|mensaje|email|informacion)',
    "ne m'?(envoyez|ecrivez) plus",
    'arretez (de|les)',
    'desinscri',
    'se desabonner',
    'borr(ar|en|e|enme)me de',
    'baja de (la|su|sus) (lista|correo)',
    'nao (me )?(envie|mande|escreva) mais',
    'parar de receber',
    'descadastr',
    'disiscriv',
    'non inviatemi piu',
    'abmeld',
    'keine e-?mails? mehr',
    'wypisz mnie',
    'nie wysylaj',
    '配信停止',
    'メールを止め',
    '수신 거부',
    'ยกเลิกการรับอีเมล',
    'अनसब्सक्राइब',
  ),
  notInterested: re(
    'no (me )?interes',
    'not interested',
    'pas interess',
    '^no,? gracias',
    '^no,? thank',
    'no thanks',
    'non,? merci',
    'no (lo )?quiero (nada|esto|seguir|continuar|(el |un |ningun |ninguna )?(curso|plan|suscripcion))',
    'ya no (lo |la )?quiero',
    "(do not|don'?t|dont) want (it|this|anything)",
    'je ne veux (pas|plus)',
    'nao (tenho|me) interess',
    'sem interesse',
    '^nao,? obrigad',
    'nao quero (mais|nada|isso|continuar|assinar|(o |um |nenhum )?(curso|plano|assinatura))',
    'non mi interessa',
    'non sono interessat',
    'kein interesse',
    'nicht interessiert',
    'nie interesuje mnie',
    'nie jestem zainteresowan',
    '興味がない|興味ありません',
    '관심 없',
    'ไม่สนใจ',
    'दिलचस्पी नहीं',
  ),
  legal: re(
    'abogad',
    'lawyer',
    'attorney',
    'legal (action|advice|counsel|team)',
    'accion(es)? legal',
    'avocat',
    'advogad',
    'demandar',
    'demanda (legal|judicial|penal|colectiva)',
    '(los|les|voy a|vamos a) demand',
    'lawsuit',
    'class action',
    '\\bsue\\b',
    '\\bsuing\\b',
    'polic(ia|e)',
    'procon',
    'profeco',
    'indecopi',
    'sernac',
    'condusef',
    'consumer (protection|affairs|rights|agency)',
    '(proteccion|defensa) (al|del) consumidor',
    'superintendencia',
    '\\bftc\\b',
    '\\bbbb\\b',
    'better business',
    'reclame ?aqui',
    'ombudsman',
    'signal ?conso',
    'dgccrf',
    'denunci',
    'report you',
    'reportar',
    'los reporto',
    'fiscal(ia)?\\b',
    'tribunal',
    'justicia',
    'juez',
    '\\bpress\\b',
    'prensa',
    'redes sociales',
    'social media',
    'hacer publico',
    'go public',
    'mala resena',
    'bad review',
    'avvocat|polizia|carabinieri|codacons|garante',
    'anwalt|rechtsanwalt|polizei|anzeige|verbraucherschutz|gericht',
    'prawnik|adwokat|policja|uokik|prokurat|rzecznik konsument',
    '弁護士|警察|消費者センター|訴訟|通報',
    '변호사|경찰|고소|신고|소비자원',
    'ทนาย|ตำรวจ|แจ้งความ|ฟ้องร้อง|สคบ',
    'वकील|पुलिस|कानूनी|अदालत|शिकायत दर्ज',
  ),
  dispute: re(
    'chargeback',
    'charge ?back',
    'contracargo',
    'disput',
    'contest(er|ation|ar)\\b',
    'faire opposition',
    'contestazione',
    'ruckbuchung|zuruckbuch',
    'reklamacj',
    '(reclam|denunci|report|avis|habl|llam|acud|contact|bloqu|desconoc|pedi|solicit|abri|inici|hice|hare|voy a|fui).{0,35}(mi |el |al |la )?(banco|entidad bancaria)',
    '(mi |el |al |la )?(banco|entidad bancaria).{0,30}(reclam|disput|contracargo|bloque|desconoc|fraude|estorn|devol|report|cancel)',
    '(disput|report|call|contact|tell|notify|block|stop|file|open|speak|talk|go to|went to|alert).{0,35}(my |the )?bank',
    '(my |the )?bank.{0,30}(disput|chargeback|fraud|block|stop|reverse|claim|report|cancel)',
    '(oppos|contest|signal|appel|contact|bloqu|preven|declar).{0,35}(ma |la )?banque',
    '(ma |la )?banque.{0,30}(oppos|contest|fraude|bloqu|rembours)',
    '(contest|reclam|bloqu|ligar|falar|acion|abr).{0,35}(meu |o )?banco',
    '(meu |o )?banco.{0,30}(contest|estorn|fraude|bloqu|chargeback)',
    '(mia banca|la banca).{0,25}(contest|blocc|fro|storn|rimbors)',
    '(meine bank|die bank).{0,25}(ruckbuch|sperr|betrug|widerspruch)',
    '(moj bank|banku).{0,25}(reklamac|blok|oszust|chargeback)',
    'チャージバック|異議申し立て|銀行.{0,12}(相談|連絡|通報|停止|異議)',
    '지불거절|이의 제기|은행.{0,12}(신고|문의|정지|이의|분쟁)',
    'ปฏิเสธรายการ|ดึงเงินคืน|ธนาคาร.{0,15}(แจ้ง|อายัด|ปฏิเสธ|ระงับ)',
    'चार्जबैक|बैंक.{0,15}(शिकायत|ब्लॉक|विवाद|रिपोर्ट)',
  ),
  fraud: re(
    'estafa',
    'estafad',
    'fraude?\\b',
    'fraudul',
    '\\bscam',
    'arnaqu',
    'escroc',
    'escroqu',
    '\\brob(o|ar|aron|ando|aste|ado|an)\\b',
    'ladron',
    'thie(f|ves)',
    'stole|steal|stealing',
    'robb(ed|ing)',
    'engan(o|ar|ando|aron|ad)',
    'deceiv',
    'misleading',
    'tromp(e|er|erie)',
    'phishing',
    'hacke',
    'pirami',
    'mentir',
    '\\blie[sd]?\\b|\\blying\\b',
    'truffa|frode|rubat|ingann',
    'betrug|betruger|abzocke|gestohlen',
    'oszustw|oszust|kradziez|ukrad',
    '詐欺|不正請求|騙',
    '사기|도둑|속였|부정 결제',
    'หลอกลวง|โกง|มิจฉาชีพ',
    'धोखाधड़ी|ठगी|स्कैम|फ्रॉड',
  ),
  notMe: re(
    '(no|nunca|jamas) (lo |la |he |les )?(autoric|solicit|compre|contrat|hice (esa|esta|ningun|la)|realice|acept|suscrib|di (mi )?(permiso|autoriz))',
    'sin (mi )?(autorizacion|consentimiento|permiso|autorizar)',
    'without (my )?(authorization|authorisation|consent|permission|approval)',
    "(did not|didn'?t|didnt|never|not) (authori[sz]e|sign(ed)? up|subscribe|agree|order|purchase|buy|approve|consent)",
    'unauthori[sz]ed',
    '(nao|nunca) (autoriz|solicit|comprei|contrat|fiz essa|assin|reconhec)',
    'sem (minha )?(autorizacao|consentimento|permissao)',
    "(n'ai|je n'ai) (pas|jamais) (autoris|souscri|achet|command|accept)",
    'sans mon (accord|autorisation|consentement)',
    '(usaron|utilizaron|clonaron|used|stole) (mi|my) (tarjeta|card)',
    'identity theft|robo de identidad',
    'equivocacion|por error|by mistake|accident|par erreur|sin querer',
    // "não reconheço a cobrança": com a compra na tela, a resposta é explicar as transações
    '(no|desconozco|no lo) (re)?conozco',
    'desconozco',
    "(do not|don'?t|dont|didn'?t) recogni[sz]e",
    'unrecogni[sz]ed',
    'ne reconnais',
    'non ho (mai )?(autorizz|acquist|comprat|ordinat|sottoscritt)',
    'non riconosco',
    'nicht (autorisiert|bestellt|gekauft|abgeschlossen)',
    'erkenne .{0,20}nicht',
    'nie (autoryzowal|kupowal|zamawial|rozpoznaj)',
    '覚えがない|注文していない|購入していない|承認していない',
    '승인하지 않|구매하지 않|결제한 적이 없|모르는 결제',
    'ไม่ได้สั่งซื้อ|ไม่ได้อนุญาต|ไม่ได้สมัคร|ไม่รู้จักรายการ',
    'मैंने नहीं खरीदा|बिना अनुमति|अनधिकृत',
  ),
  cancelledBefore: re(
    'ya (lo |la |le |les |yo |me |mi |habia |he |esta(ba)? )?(suscripcion )?(cancel(e|ado|ada|amos)|anul|di de baja|dado de baja)',
    'cancele\\b',
    '(habia|he|hemos|tengo) (ya )?cancelad',
    "(i|we|i've|i have|had|have) (already )?cancel(l)?ed",
    'already cancel',
    'previously cancel',
    'was (supposed to be )?cancel(l)?ed',
    "j'ai (deja |bien |pourtant )?(annul|resili)",
    'ete (annul|resili)',
    '(pedi|solicite|he pedido|he solicitado|envie|mande) (la |una |el |mi )?(cancelacion|cancelar|baja|anulacion)',
    '(asked|requested|emailed|wrote|tried).{0,25}cancel',
    '(he |les )?(intentado|tratado|intente|trate) (de )?cancelar',
    'no (me )?(deja|permite|puedo) cancelar',
    "(can'?t|cannot|unable to) cancel",
    'dem(a|e)nde.{0,20}(annul|resili)',
    'ho gia (annull|cancell|disdett)',
    'habe (bereits|schon) gekundigt',
    'juz anulowal|juz zrezygnowal',
    'すでに解約|解約したのに|キャンセルしたのに',
    '이미 취소|이미 해지|취소했는데',
    'ยกเลิกไปแล้ว|เคยยกเลิกแล้ว',
    'पहले ही रद्द|पहले ही कैंसिल',
  ),
  asksHuman: re(
    'habl(ar|en) con (una|un|alguna|alguien|algun)',
    '(speak|talk) (to|with) (a|an|some|someone)',
    'real person',
    '\\bhuman\\b|\\bhumano\\b|\\bhumain\\b',
    'call me',
    'llam(a|e|en)me',
    'parler (a|avec) (une|un|quelqu)',
    'supervisor|manager|gerente|responsable',
    'parlare con (un |una )?(operatore|persona)',
    'mit einem (menschen|mitarbeiter)',
    'porozmawiac z (czlowiekiem|konsultantem)',
    'オペレーター|人間と話|担当者と',
    '상담원|사람과 통화|담당자',
    'คุยกับพนักงาน|เจ้าหน้าที่|คนจริง',
    'इंसान से बात|असली व्यक्ति|एजेंट से बात',
  ),
  accountAction: re(
    '(cambi|modific|actualiz|correg)\\w* (de |el |mi |la |mis |su )?(correo|email|e-mail|tarjeta|metodo|datos|nombre|cuenta)',
    'change (my |the )?(e-?mail|card|payment method|name|account)',
    'chang(er|ez) (mon |ma |d.|l.)?(e-?mail|adresse|carte)',
    '(correo|email|e-mail|mail) (esta )?(equivocad|incorrect|mal |erroneo|err)',
    '(wrong|incorrect|misspelled|different) e-?mail',
    'me equivoque (de|en|con) (el |mi )?(correo|email)',
    'paus(ar|e|en)\\b',
    'pause (my|the)',
    '(elimin|borr|suprim)\\w* (mi|mis|la|el|todos|toda) ?(cuenta|datos|informacion|registro|perfil|correo)',
    '(delete|remove|erase) (my|the|all) (account|data|info|information|profile)',
    '(alterar|mudar|trocar|corrigir) (o |meu |a |minha )?(e-?mail|cartao|dados|conta|nome)',
    '(apagar|excluir|deletar) (a |minha |os |meus )?(conta|dados|cadastro|perfil)',
    'e-?mail (esta )?(errado|incorreto|equivocado)',
    'supprim(er|ez) (mon|mes|ma)',
    'transfer(ir|encia)\\b',
    'reactiv',
    'extend|prorrog',
    '(cambiare|modificare|eliminare|cancellare) (la mia |l.)?(email|e-mail|account|profilo)',
    '(e-?mail|konto|daten) (andern|loschen)',
    '(zmienic|usunac) (e-?mail|konto|dane)',
    'メールアドレス変更|アカウント削除|退会処理',
    '이메일 변경|계정 삭제|회원 탈퇴',
    'เปลี่ยนอีเมล|ลบบัญชี',
    'ईमेल बदल|खाता हटा',
  ),
  forwarded: re(
    'forwarded message',
    'mensaje reenviado',
    'message transfere',
    'mensagem encaminhada',
    'begin forwarded',
    'from: .{0,60}paddle',
    'paddle\\.(com|net)',
    'messaggio inoltrato|weitergeleitete nachricht|przekazana wiadomosc|転送されたメッセージ|전달된 메시지',
  ),
  refund: re(
    'reembols',
    'rembols',
    'refund',
    'rembours',
    'estorn',
    'erstatt',
    'devol(u|v)',
    'devuelv',
    'devuelt',
    'devolucion',
    'money back',
    'dinero de vuelta',
    'dinheiro de volta',
    'reintegr',
    'return (my|the) (money|payment|funds)',
    '(quiero|regres\\w*|recuper\\w*|donde|devuel\\w*|mand\\w*) .{0,25}(mi|el|la) (dinero|plata)',
    '(want|get|give|return|need|where).{0,25}my money',
    '(rend|retour|recuper)\\w* .{0,20}(mon|l.)argent',
    'give (it|me) back',
    'rimbors',
    'soldi indietro',
    'ruckerstatt|geld zuruck',
    'zwrot (pieniedzy|kosztow|oplat|srodkow)',
    '返金|払い戻し',
    '환불|돈을 돌려',
    'คืนเงิน',
    'रिफंड|पैसे वापस|रुपये वापस',
  ),
  cancel: re(
    '\\bcancel',
    '\\banul(a|e|o|ar|en|acion|ad)',
    'annul',
    'resili',
    'dar(me|la|lo)? de baja',
    'de baja',
    'desuscri',
    'unsubscribe',
    'kundig',
    '(no|ya no) (quiero|deseo|voy a) (continuar|seguir|renovar|mas)',
    'stop (my |the |this )?(subscription|membership|payment|charg|billing)',
    'terminate',
    'end my (subscription|membership)',
    'desactiv',
    'desativ',
    'nao (quero )?(renovar|continuar)',
    'encerrar (minha |a )?assinatura',
    'no renov',
    "(do not|don'?t) (want to )?(renew|continue)",
    'desabonn',
    '\\bdisdi(re|co|ciamo)|disdett',
    'stornier|abbestell',
    'rezygnacj|zrezygnow|wypowiedzeni',
    '解約|キャンセル|退会',
    '취소|해지|구독 중단',
    'ยกเลิก',
    'रद्द|कैंसिल',
  ),
  charge: re(
    '\\bcobr',
    '\\bcargo',
    '\\bcargaron',
    'charged?\\b|charges\\b|charging',
    'debit',
    'descont',
    'descuent(o|an|a)\\b',
    'prelev',
    'ya pag(u|o)e?',
    '\\bpague\\b',
    'he pagado',
    '\\bpaid\\b',
    'i (made|sent) (a |the )?payment',
    "j'ai paye",
    'hice (el|un|mi) pago',
    'realice (el|un|mi) pago',
    'me (quitaron|sacaron|bajaron|retiraron)',
    'extracto|bank statement|releve',
    'transacc?i',
    'addebit|pagato|estratto conto',
    'abgebucht|abbuchung|belastet|bezahlt|kontoauszug',
    'pobrano|obciazen|oplata|zaplacil|wyciag',
    '請求|引き落とし|課金|支払いました|明細',
    '결제되었|결제됐|청구|출금|지불했',
    'หักเงิน|เรียกเก็บเงิน|จ่ายเงินแล้ว|ตัดเงิน',
    'पैसे कट|शुल्क काटा|भुगतान किया|चार्ज किया',
  ),
  vulnerable: re(
    'no (tengo|cuento con|dispongo|hay) .{0,25}(dinero|plata|trabajo|empleo|recurso|fondo|efectivo|como pagar|para pagar)',
    'sin (dinero|trabajo|empleo|plata|recursos|ingresos|un peso)',
    'desemplead',
    'no (puedo|podre|podria) (pagar|costear|permitirme)',
    'no me alcanza',
    'no alcanza',
    // "quiero mi dinero (de vuelta)" é pedido de reembolso, não falta de dinheiro
    '(busc|necesit|quier|urge)\\w* .{0,20}(trabaj|emple|ingres|ganar|chamba)',
    'conseguir (un )?(trabajo|empleo)',
    'no (money|cash|job|income|funds)',
    "(do not|don'?t|dont) have .{0,20}(money|cash|fund|job|income|any|enough)",
    "(can'?t|cannot|can not|cant) afford",
    'unemploy',
    // "I want my money back" é pedido de reembolso, não falta de dinheiro
    '(need|want|looking for|find) .{0,20}(job|work\\b|income|earn)',
    'broke\\b',
    'disab(led|ility)',
    'social security',
    'jubilad',
    'pensionad|pensionista',
    'discapac',
    'enferm(o|a|edad)|cancer|hospital|cirug|operaci|depresi|tratamiento|medicin|medicament',
    '\\bsick\\b|illness|surgery|medication',
    'deud(a|as|or)',
    '\\bdebts?\\b',
    "pas (d'|de l'|assez d')?argent",
    'pas les moyens',
    'chomage',
    'sans (emploi|travail|argent)',
    '(cherche|besoin) .{0,15}(travail|emploi|argent)',
    'malade|handicap|retraite',
    'embaraz|pregnan|enceinte|viud|widow',
    'anos de edad|soy (una )?(persona )?(mayor|adult)|tercera edad',
    'situacion (dificil|economica)|crisis|humilde|pobre',
    'nao tenho dinheiro|sem dinheiro|desempregad|muito caro|nao tenho condicoes|nao posso pagar',
    'prestado|prestamo|\\bloan\\b',
    'non ho (soldi|lavoro)|senza lavoro|disoccupat|troppo caro|non posso permetter',
    'kein geld|arbeitslos|zu teuer|kann es mir nicht leisten',
    'nie mam pieniedzy|bezrobotn|za drogie|nie stac mnie',
    'お金がない|お金がありません|無職|高すぎる|払えない',
    '돈이 없|실직|너무 비싸|부담스럽',
    'ไม่มีเงิน|ตกงาน|แพงเกินไป|จ่ายไม่ไหว',
    'पैसे नहीं|बेरोजगार|बहुत महंगा|अफोर्ड नहीं',
  ),
  /** Fala de dinheiro que SAIU (cobraram, descontaram), não de "já paguei". */
  charged: re(
    '\\bcobr(aron|ado|ada|aste|an|ando|o)\\b',
    'ancobrad|acobrad|me (han )?cobr',
    '\\bcargaron',
    'charged',
    'charging',
    'charges\\b',
    'debit(ed|aron|ado)',
    'descontaron|descontado|me descuentan',
    'prelev',
    'me (quitaron|sacaron|bajaron|retiraron)',
    'rebaj(o|aron|ado)',
    'cobraram|foi cobrad|descontaram|debitaram',
    'addebitat|addebiti',
    'abgebucht|belastet',
    'pobrano|obciazon',
    '請求され|引き落とされ|課金され',
    '결제됐|결제되었|청구되',
    'ถูกหักเงิน|ตัดเงิน|เรียกเก็บเงิน',
    'पैसे काट|पैसे कटे|चार्ज लगा',
  ),
  /** Bônus ou presente: só a equipe sabe o que foi prometido e ativado. ("descuento" no extrato é cobrança, não bônus.) */
  bonus: re('\\bbonus', '\\bbonos?\\b', 'bonif', 'regalo', '\\bgift', 'obsequio', 'cadeau', 'geschenk', 'prezent', '特典', 'プレゼント', '보너스', '선물', 'โบนัส', 'ของแถม', 'बोनस', 'उपहार'),
  language: re(
    'idioma',
    'lenguaje',
    'language',
    'langue\\b',
    '\\b(en|in|al?|to|want) (espanol|ingles|english|spanish|french|hindi)',
    'en (francais|anglais|espagnol)',
    'traduc',
    'translat',
    'hindi',
    'portugues',
    'lingua|italiano|sprache|deutsch|jezyk|polski|言語|日本語|언어|한국어|ภาษา|ภาษาไทย|भाषा|हिंदी|हिन्दी',
  ),
  /** Pacote opcional citado explicitamente pelo nome (Premium, AI Pack, Combo, Desafio, Studio, Certificado). */
  optionalNamed: re('premium', 'freelanc', 'ai ?pack', 'combo', 'desaf', 'challenge', 'reto de', 'studio', 'estudio de', 'certificad.{0,20}(cobr|pag)'),
  /** Conta do app / oferta opcional citada (inclui termos genéricos como adicional/extra/paquete). */
  optional: re('premium', 'freelanc', 'ai ?pack', '\\bpack', 'combo', 'desaf', 'challenge', 'reto de', 'studio', 'estudio de', 'paquete', 'package', 'certificad.{0,20}(cobr|pag)', 'adicional', 'add-?on', 'extra'),
  wantsToStart: re(
    '(quiero|deseo|me gustaria|como (puedo )?|para) (empezar|iniciar|comenzar|inscrib|comprar|pagar|adquirir|entrar al curso|hacer el pago|activar)',
    'como (pago|hago el pago|me inscribo|compro|empiezo|inicio)',
    '(want|would like|how (do|can) i|ready) (to )?(start|begin|enrol|enroll|join|buy|purchase|pay|sign up)',
    'i want it',
    'how to (pay|start|join|buy)',
    '(je veux|je voudrais|comment) (commencer|acheter|payer|m.inscrire)',
    'formas? de pago',
    'metodos? de pago',
    'payment methods?',
    'donde (pago|puedo pagar|me inscribo)',
    'link de pago|enlace de pago|payment link',
    '(quero|gostaria de|como (faco para |posso )?)(comecar|iniciar|me inscrever|comprar|pagar|assinar)|formas? de pagamento|metodos? de pagamento',
    '(voglio|vorrei|come (posso )?)?(iniziare|iscrivermi|pagare|acquistare|comprare)|metodi di pagamento|link di pagamento',
    '(ich mochte|wie kann ich|wie) (starten|beginnen|anmelden|bezahlen|zahlen|kaufen)|zahlungsmethoden|zahlungslink',
    '(chce|jak (moge )?)(zaczac|rozpoczac|zapisac|zaplacic|kupic)|metody platnosci|link do platnosci',
    '始めたい|申し込みたい|登録したい|購入したい|支払い方法|どうやって支払|決済方法|支払いたい',
    '시작하고 싶|가입하고 싶|등록하고 싶|구매하고 싶|결제 방법|어떻게 결제|결제하고 싶',
    'อยากเริ่ม|สมัครเรียน|สนใจสมัคร|วิธีชำระเงิน|ชำระเงินอย่างไร|จ่ายเงินยังไง|ลิงก์ชำระเงิน',
    'शुरू करना|कैसे जुड़ें|कैसे खरीदें|भुगतान कैसे|पेमेंट कैसे|भुगतान के तरीके|कैसे भुगतान',
  ),
  /** Erro técnico de acesso, tela branca, carregamento, cache ou bug em aula. */
  techIssue: re(
    'tela (em )?branc[ao]|pantalla (en )?blanc[ao]|blank screen|white screen|ecran blanc|schermo bianco|weisser bildschirm|bialy ekran',
    'nao carrega|no carga|not loading|won.?t load|ne charge pas|non carica|ladt nicht|nie laduje',
    'nao abre|no abre|won.?t open|doesn.?t open|ne s.?ouvre pas|non si apre|offnet nicht|nie otwiera',
    'erro(r)? (ao|al|de|in|when|loading|acess|acced|login|entrar)|error message|mensaje de error|mensagem de erro',
    'trava(do|ndo)?|congelad|frozen|stuck|bug|glitch|broken|cache',
    'nao consigo (entrar|acessar|abrir|ver as aulas|fazer login)',
    'no puedo (entrar|acceder|abrir|ver las clases|iniciar sesion)',
    "(can'?t|cannot|unable to) (log ?in|sign ?in|access|open|load|watch)",
    "impossible d.?acceder|je n.?arrive pas a (me connecter|acceder|ouvrir)",
    'non riesco ad accedere|non funziona',
    'kann mich nicht anmelden|funktioniert nicht',
    'nie moge sie zalogowac|nie dziala',
    'ログインできない|開けない|読み込めない|真っ白|エラー',
    '로그인.*안|열리지 않|로딩.*안|오류',
    'เข้าไม่ได้|โหลดไม่ได้|หน้าขาว|เปิดไม่ได้',
    'लॉगिन नहीं|खुल नहीं रहा|लोड नहीं|एरर',
  ),
  /** Pede para entrar / acessar a conta ou plataforma. */
  accessIssue: re(
    '\\bacess(ar|o)|\\bentrar\\b|fazer login|log ?in|sign ?in|iniciar sesion|acceder|acceso',
    'connexion|se connecter|accedere|accesso|anmelden|zugang|einloggen|zalogowac|dostep',
    'ログイン|アクセス|로그인|접속|เข้าสู่ระบบ|เข้าเรียน|लॉगिन|एक्सेस',
  ),
} as const;

export type Signal = keyof typeof PATTERNS;

/** Sinal presente no texto? */
export function has(signal: Signal, text: string): boolean {
  return PATTERNS[signal].test(normalizeText(text));
}

/* ---------- o que a equipe já disse ---------- */

const AGENT = {
  /** Oferta de retenção grátis (O1/O2/O3, $449, FUNIL_REEMBOLSO 6 meses, Acesso Vitalício). */
  freeOffer: re(
    '3 (meses|months|mois|mesi|monate|miesi)',
    '(tres|three|trois) (meses|months|mois)',
    '6 (meses|months|mois|mesi|monate|miesi)',
    '(seis|six) (meses|months|mois)',
    '3か月|3개월|3 เดือน|3 महीने',
    '6か月|6개월|6 เดือน|6 महीने',
    '12 certifi|12 ?(公式|공인|ใบรับรอง|आधिकारिक)',
    '\\b(381|344|410|420|449)\\b',
    'sin costo',
    'free of charge',
    'gratuit(ement)? pendant',
    'us\\$ ?0\\b',
    'refund-funnel',
    'mantener el premium|keeping premium|manter o premium|garder premium|premium beibehalten|mantenere premium|zachowac premium|プレミアムを継続|프리미엄을 유지|คงแพ็กเกจ premium|प्रीमियम को बनाए',
    'acceso vitalicio',
    'lifetime access',
    'acces a vie',
    'acesso vitalicio',
    'accesso a vita',
    'lebenslang',
    'dozywotni',
    '永久アクセス',
    '평생 이용',
    'เข้าถึงตลอดชีพ',
    'आजीवन पहुंच',
  ),
  /** Aviso automático de fim de semana / fora do horário comercial (WEEKEND_OOO). */
  weekendOoo: re(
    'estamos en fin de semana',
    'fuera de nuestro horario de atencion',
    'as it is the weekend',
    'outside our support hours',
    'nous sommes en week-?end',
    'hors de nos horaires',
    'estamos no fim de semana',
    'fora do nosso horario de atendimento',
  ),
  /** Mensagem neutra do tipo CPA ("como podemos ajudar?"). */
  cpaPrompt: re(
    '(como|en que) podemos ayudar',
    'how can we help',
    "comment pouvons-nous t.aider",
    'como podemos ajudar',
    'come possiamo aiutarti',
    'wie konnen wir dir helfen',
    'w czym mozemy pomoc',
    'どのようにサポート',
    '어떻게 도와드릴까요',
    'ให้ช่วยอะไร',
    'हम आपकी कैसे मदद',
  ),
  /** Segunda oferta: reembolso de 60% (RS). */
  rsOffer: re('60 ?%'),
  /** Nosso encerramento ("se precisar de mais ajuda, estamos aqui"). */
  closing: re(
    'if you need any further assistance',
    'si necesitas (mas|cualquier otra) ayuda',
    "si tu as besoin d.aide supplementaire",
    'se precisar de (qualquer )?(outra|mais) ajuda',
    'se hai bisogno di ulteriore (aiuto|assistenza)',
    'wenn du weitere hilfe brauchst',
    'jesli potrzebujesz dodatkowej pomocy',
    'यदि आपको (और|किसी और) सहायता',
    '他にご不明な点があれば|その他ご不明な点',
    'หากคุณต้องการความช่วยเหลือเพิ่มเติม',
    '추가로 도움이 필요하시면',
  ),
  refusal: re(
    'no (es|son) reembolsable',
    'no podemos (realizar|procesar|hacer|otorgar|ofrecer|efectuar)',
    'no (procede|corresponde|es posible (realizar|procesar|hacer))',
    'nao (e|sao) reembolsavel',
    'nao podemos (realizar|processar|oferecer|efetuar)',
    'prazo .{0,50}(passou|expirou|encerrou)',
    'unable to (process|issue|offer|provide)',
    "(can ?not|can'?t) (be )?(refund|process)",
    'not (refundable|eligible)',
    'non-?refundable',
    'pas (remboursable|eligible)',
    'ne pouvons',
    'plazo .{0,60}(pasado|vencid|superad|expirad)',
    'period has (already )?(passed|expired)',
    'delai .{0,40}(depasse|expire)',
    'non (e )?rimborsabile|non possiamo rimbors',
    'nicht erstattungsfahig|ruckerstattung nicht moglich',
    'nie podlega zwrotowi|zwrot nie jest mozliwy',
    '返金対象外|返金できません|返金不可',
    '환불이 불가|환불 대상이 아니|환불할 수 없',
    'ไม่สามารถคืนเงิน|ไม่อยู่ในเงื่อนไขคืนเงิน',
    'रिफंड योग्य नहीं|रिफंड नहीं किया जा सकता',
    '14 (dias|days|jours|giorni|tage|dni)|14日間|14일|14 วัน|14 दिन',
  ),
  askedData: re(
    'ultimos (cuatro|quatro|4)',
    'last (four|4) digits',
    '(quatre|4) derniers chiffres',
    'ultime (quattro|4) cifre',
    'letzten (vier|4) (ziffern|stellen)',
    'ostatnie (cztery|4) cyfry',
    '下4桁|마지막 4자리|เลขท้าย 4 หลัก|अंतिम 4 अंक',
    'comprobante|comprovante',
    'payment receipt',
    'proof of payment',
    'justificatif',
    'ricevuta di pagamento|zahlungsbeleg|potwierdzenie platnosci|支払い証明|결제 영수증|หลักฐานการชำระเงิน|भुगतान रसीद',
    'captura',
    'screenshot',
    "capture d'ecran",
    'zrzut ekranu|スクリーンショット|스크린샷|ภาพหน้าจอ|स्क्रीनशॉट',
    'enviarnos|envianos|envienos|send us|envoyer|envie para nos',
    'responde (a este correo )?con',
    'reply with',
  ),
  promised: re('revisaremos', 'estamos (verificando|revisando)', '48 ?(h|horas|hours|heures)', 'te (avisaremos|contactaremos|informaremos)', 'we (will|are) (review|check|get back|look|verif)', 'nous (allons|verifions)', 'en breve', 'shortly'),
  /** O e-mail do botão "Enviar link de cancelamento" (ou um texto nosso com o link) já está na conversa. */
  cancelLink: re(
    'cancellation-funnel',
    '(enlace|link|lien) (para|de|to|for|pour|d.|per|zur|do)\\s?(cancel|annul|resili|kundig|anulow)',
    'cancellation link',
    'link de cancelamento',
    'kundigungslink',
    '解約リンク|キャンセルリンク|취소 링크|해지 링크|ลิงก์ยกเลิก|रद्द करने का लिंक',
  ),
  doneRefund: re(
    'reembolso ha sido procesado',
    'reembolso foi processado',
    'refund has been (successfully )?processed',
    'remboursement a (bien )?ete traite',
    'hemos (realizado|procesado) (tu|el|su) reembolso',
    'rimborso e stato elaborato',
    'ruckerstattung wurde bearbeitet',
    'zwrot zostal przetworzony',
    '返金.{0,10}処理されました',
    '환불.{0,10}처리되었습니다',
    'คืนเงิน.{0,15}เรียบร้อย',
    'रिफंड.{0,15}प्रोसेस',
  ),
  /** Já enviamos o passo de limpar cache (/resetcache) nesta conversa. */
  resetCache: re('reset-cache'),
  /** Já reenviamos o e-mail/link de acesso (/LA) nesta conversa (11 idiomas). */
  accessLink: re(
    'hemos reenviado el correo de acceso',
    "resent your .{0,25}access email",
    "avons renvoye ton e-?mail d.acces",
    'reenviamos o e-?mail de acesso',
    'zugangsdaten erneut per e-?mail zugesendet',
    "inviato di nuovo l.e-?mail di accesso",
    'ponownie wyslalismy e-?mail z dostepem',
    'アクセス案内メールを再送しました',
    '접속 안내 이메일을 다시 보내',
    'ส่งอีเมลสำหรับเข้าใช้งาน.{0,30}อีกครั้งแล้ว',
    'एक्सेस ईमेल दोबारा भेज दिया है',
    'magic link',
  ),
} as const;

export function agentSaid(kind: keyof typeof AGENT, text: string): boolean {
  return AGENT[kind].test(normalizeText(text));
}

/* ---------- e-mails ---------- */

const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

/** E-mails citados que não são o do ticket nem nossos. */
export function otherEmails(text: string, own: string): string[] {
  return [...new Set((text.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase().replace(/\.$/, '')))].filter(
    (e) => e !== own.toLowerCase() && !/educly|contraestatistica|paddle|funnelfox|hotmart|primer\.io/.test(e),
  );
}

/** Sequência de cartão ou muitos dígitos (o cliente mandou dado sensível ou comprovante). */
export const hasLongNumber = (text: string): boolean =>
  /\d(?:[ -]?\d){7,}/.test(text.replace(/^.*\b(tel|phone|cel|m[oó]vil|fax|whats ?app|mobile|t[eé]l)\b.*$/gim, ''));
