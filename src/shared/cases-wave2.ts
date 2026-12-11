import type { ExtraLang } from './cases-pvendas';
import type { Lang } from './triage';

/**
 * Templates adicionais da Onda 2:
 * - INACTIVE_ACCOUNT e NO_INTEREST nos 11 idiomas
 * - Textos simples completos em Português (pt)
 * - Fluxos de conta (C3, LINK_SENT, PAST_DUE, RFP, RBR, EXP/RENEW) nos 8 idiomas adicionais (pt, hi, it, ja, pl, th, ko, de)
 *
 * Nenhum texto leva saudação nem despedida: cases.ts aplica GREETING e o PVendas assina.
 */

export const WAVE2_ALL: Record<'INACTIVE_ACCOUNT' | 'NO_INTEREST', Record<Lang, string[]>> = {
  INACTIVE_ACCOUNT: {
    es: [
      'Revisamos tu cuenta y tu suscripción de {BRAND} figura actualmente como cancelada/inactiva, por lo que el acceso a la plataforma ya no se encuentra activo y no habrá nuevas renovaciones ni cobros.',
      'Si crees que hay un error o utilizaste otro correo electrónico en una compra diferente, respóndenos indicando el correo usado para que podamos ayudarte.',
    ],
    en: [
      'We checked your account and your {BRAND} subscription is currently canceled/inactive, so access to the platform is no longer active and there will be no further renewals or charges.',
      'If you believe this is a mistake or you used another email address for a different purchase, please reply with the email used so we can assist you.',
    ],
    fr: [
      "Nous avons vérifié ton compte : ton abonnement {BRAND} est actuellement annulé/inactif. L'accès à la plateforme n'est donc plus actif et il n'y aura aucun nouveau renouvellement ni prélèvement.",
      "Si tu penses qu'il s'agit d'une erreur ou que tu as utilisé une autre adresse e-mail pour un autre achat, réponds-nous avec l'adresse utilisée afin que nous puissions t'aider.",
    ],
    pt: [
      'Verificamos a sua conta e a sua assinatura da {BRAND} consta atualmente como cancelada/inativa. Por isso, o acesso à plataforma não está mais ativo e não haverá novas renovações nem cobranças.',
      'Se você acredita que houve algum engano ou usou outro e-mail em uma compra diferente, responda a esta mensagem informando o e-mail utilizado para que possamos orientar você.',
    ],
    hi: [
      'हमने आपके खाते की जाँच की है और आपकी {BRAND} सदस्यता वर्तमान में रद्द हो चुकी/निष्क्रिय है, इसलिए प्लेटफ़ॉर्म तक पहुँच अब सक्रिय नहीं है और आगे कोई नवीनीकरण या शुल्क नहीं होगा।',
      'यदि आपको लगता है कि कोई त्रुटि हुई है या आपने किसी अन्य खरीदारी के लिए किसी दूसरे ईमेल का उपयोग किया है, तो कृपया उस ईमेल के साथ हमें उत्तर दें।',
    ],
    it: [
      'Abbiamo verificato il tuo account e il tuo abbonamento {BRAND} risulta già annullato/inattivo, quindi l’accesso alla piattaforma non è più attivo e non ci saranno nuovi rinnovi né addebiti.',
      'Se pensi ci sia un errore o hai usato un altro indirizzo email per un acquisto diverso, rispondi a questa email indicandoci l’indirizzo utilizzato.',
    ],
    ja: [
      'アカウントを確認したところ、{BRAND}のサブスクリプションは現在キャンセル済み（非アクティブ）となっており、プラットフォームへのアクセスは終了しています。今後の更新や請求は発生しません。',
      'もし別のメールアドレスでご購入された場合やご不明点がある場合は、ご使用のメールアドレスをご返信ください。',
    ],
    pl: [
      'Sprawdziliśmy Twoje konto i Twoja subskrypcja {BRAND} została już anulowana/jest nieaktywna, dlatego dostęp do platformy nie jest już aktywny i nie będzie żadnych nowych odnowień ani opłat.',
      'Jeśli uważasz, że to pomyłka lub użyłeś innego adresu e-mail przy innym zakupie, odpowiedz na tę wiadomość, podając właściwy adres e-mail.',
    ],
    th: [
      'เราตรวจสอบบัญชีของคุณแล้ว พบว่าการสมัครสมาชิก {BRAND} ของคุณถูกยกเลิกแล้ว/ไม่ได้ใช้งานอยู่ ดังนั้นสิทธิ์การเข้าใช้งานแพลตฟอร์มจึงสิ้นสุดลงแล้ว และจะไม่มีการต่ออายุหรือเรียกเก็บเงินเพิ่มเติมค่ะ',
      'หากคุณคิดว่ามีข้อผิดพลาดหรือใช้อีเมลอื่นในการสั่งซื้อ กรุณาตอบกลับพร้อมแจ้งอีเมลที่ใช้เพื่อที่เราจะได้ช่วยเหลือค่ะ',
    ],
    ko: [
      '계정을 확인한 결과 {BRAND} 구독이 현재 이미 취소되었으며 비활성 상태입니다. 따라서 플랫폼 이용 권한은 종료되었고 추가 갱신이나 결제는 발생하지 않습니다.',
      '다른 이메일로 구매하셨거나 오류가 있다고 생각되시면 사용하신 이메일 주소를 회신해 주세요.',
    ],
    de: [
      'Wir haben dein Konto geprüft: Dein {BRAND}-Abonnement ist bereits gekündigt bzw. inaktiv, daher ist der Zugang zur Plattform nicht mehr aktiv und es erfolgen keine weiteren Verlängerungen oder Abbuchungen.',
      'Falls du glaubst, dass ein Irrtum vorliegt oder du für einen anderen Kauf eine andere E-Mail-Adresse verwendet hast, antworte uns bitte mit dieser Adresse.',
    ],
  },
  NO_INTEREST: {
    es: [
      'Gracias por avisarnos. Revisamos y confirmamos que no existe ninguna compra, cobro ni suscripción activa asociada a este correo.',
      'Si recibiste algún aviso nuestro sobre un pedido pendiente, fue un recordatorio automático de una inscripción que no se completó. No necesitas hacer nada más.',
    ],
    en: [
      'Thank you for letting us know. We checked and confirm that there is no purchase, charge, or active subscription associated with this email address.',
      'If you received a message from us about a pending order, it was an automatic reminder for an incomplete registration. You do not need to do anything else.',
    ],
    fr: [
      "Merci de nous l'avoir signalé. Nous avons vérifié et confirmons qu'il n'existe aucun achat, prélèvement ni abonnement actif associé à cette adresse e-mail.",
      "Si tu as reçu un message de notre part concernant une commande en attente, il s'agissait d'un rappel automatique pour une inscription non terminée. Tu n'as rien d'autre à faire.",
    ],
    pt: [
      'Obrigado por nos avisar. Verificamos e confirmamos que não existe nenhuma compra, cobrança nem assinatura ativa associada a este e-mail.',
      'Se você recebeu alguma mensagem nossa sobre um pedido pendente, foi apenas um lembrete automático de uma inscrição não concluída. Você não precisa fazer mais nada.',
    ],
    hi: [
      'हमें बताने के लिए धन्यवाद। हमने जाँच की है और पुष्टि करते हैं कि इस ईमेल से जुड़ी कोई खरीदारी, शुल्क या सक्रिय सदस्यता नहीं है।',
      'यदि आपको किसी अधूरे ऑर्डर के बारे में हमारा संदेश मिला है, तो वह केवल एक स्वचालित रिमाइंडर था। आपको कुछ और करने की ज़रूरत नहीं है।',
    ],
    it: [
      'Grazie per avercelo comunicato. Abbiamo verificato e confermiamo che non esiste alcun acquisto, addebito o abbonamento attivo associato a questa email.',
      'Se hai ricevuto un nostro messaggio riguardo a un ordine in sospeso, era solo un promemoria automatico per una registrazione non completata. Non devi fare altro.',
    ],
    ja: [
      'ご連絡いただきありがとうございます。確認したところ、こちらのメールアドレスに関連する購入、請求、有効なサブスクリプションは一切ございません。',
      '未完了のご登録に関するメールが届いていた場合は、自動リマインダーですので、追加のお手続きは不要です。',
    ],
    pl: [
      'Dziękujemy za informację. Sprawdziliśmy i potwierdzamy, że z tym adresem e-mail nie jest powiązany żaden zakup, opłata ani aktywna subskrypcja.',
      'Jeśli otrzymałeś wiadomość o niedokończonym zamówieniu, było to jedynie automatyczne przypomnienie. Nie musisz nic więcej robić.',
    ],
    th: [
      'ขอบคุณที่แจ้งให้เราทราบค่ะ เราตรวจสอบและยืนยันแล้วว่าไม่มีรายการสั่งซื้อ การเรียกเก็บเงิน หรือการสมัครสมาชิกที่ใช้งานอยู่ในอีเมลนี้ค่ะ',
      'หากคุณได้รับข้อความเกี่ยวกับคำสั่งซื้อที่ยังไม่เสร็จสมบูรณ์ เป็นเพียงการแจ้งเตือนอัตโนมัติเท่านั้น คุณไม่ต้องดำเนินการใดๆ เพิ่มเติมค่ะ',
    ],
    ko: [
      '알려 주셔서 감사합니다. 확인 결과 이 이메일 주소와 연결된 구매, 결제 또는 활성 구독이 전혀 없습니다.',
      '미완료된 주문에 대한 안내 메일을 받으셨다면 자동 알림이며, 별도로 조치하실 내용은 없습니다.',
    ],
    de: [
      'Vielen Dank für deine Rückmeldung. Wir haben es geprüft und bestätigen, dass mit dieser E-Mail-Adresse kein Kauf, keine Abbuchung und kein aktives Abonnement verbunden ist.',
      'Falls du eine Nachricht zu einer offenen Anmeldung erhalten hast, war das nur eine automatische Erinnerung. Du brauchst nichts weiter zu tun.',
    ],
  },
};

export type SimpleFixedKey =
  | 'CPA'
  | 'NOPURCHASE'
  | 'REM'
  | 'ABOUT'
  | 'APP'
  | 'DURATION'
  | 'CERT'
  | 'LIVE'
  | 'LANGS'
  | 'PRICE'
  | 'COUNTRY'
  | 'N10'
  | 'PAY'
  | 'VUL'
  | 'JOB'
  | 'HELP'
  | 'LANG_PLATFORM'
  | 'ENC'
  | 'METHODS'
  | 'CONTACT'
  | 'INVOICE';

/** Textos simples aprovados em Português (pt). */
export const PT_SIMPLE_FIXED: Record<SimpleFixedKey, string[]> = {
  CPA: [
    'Obrigado por entrar em contato com a {BRAND}.',
    'Como podemos ajudar você hoje? Conte para nós o que você precisa e teremos prazer em orientar você.',
  ],
  NOPURCHASE: [
    'Verificamos e não encontramos nenhuma compra, cobrança nem assinatura associada a este e-mail, portanto não há nada ativo nem nada para cancelar neste endereço.',
    'Se você recebeu alguma mensagem nossa sobre um pedido, trata-se de um aviso automático de uma inscrição que não foi concluída.',
    'Se você vir alguma cobrança nossa na sua fatura, responda a este e-mail informando o endereço utilizado na compra para que possamos ajudar.',
  ],
  REM: [
    'Obrigado por entrar em contato. A mensagem que você recebeu é um lembrete automático de uma inscrição na {BRAND} que foi iniciada, mas não foi concluída.',
    'Verificamos e não existe nenhuma compra nem cobrança com este e-mail, portanto você não precisa fazer nada.',
    'A {BRAND} é um curso online para aprender a usar Inteligência Artificial, com assinatura mensal paga que se renova automaticamente. O valor e as formas de pagamento aparecem na página de pagamento antes da confirmação.',
  ],
  ABOUT: [
    'A {BRAND} é um curso online pago para aprender a usar Inteligência Artificial de forma prática, passo a passo, mesmo sem experiência prévia. A trilha principal dura {PATH_DAYS} dias, com aulas curtas de cerca de {DAILY_MINUTES} minutos por dia no seu próprio ritmo.',
    'O conteúdo é 100% digital e acessado pelo navegador do celular ou do computador, sem aulas ao vivo nem horário fixo. Funciona com assinatura mensal que se renova automaticamente a cada {BILLING_CYCLE_DAYS} dias até ser cancelada.',
    'O valor e as formas de pagamento aparecem na página de pagamento antes da confirmação. Não é um emprego nem uma fonte de renda.',
  ],
  APP: [
    'A {BRAND} não possui aplicativo na App Store nem na Google Play. O acesso é feito diretamente pelo navegador do celular ou do computador em {AUTH_URL}.',
    'Se você quiser, pode adicionar a página à tela inicial do celular para abrir como se fosse um aplicativo.',
  ],
  DURATION: [
    'A trilha principal da {BRAND} tem duração de {PATH_DAYS} dias, com aulas curtas de cerca de {DAILY_MINUTES} minutos por dia, mas você estuda no seu próprio ritmo, sem horário fixo.',
    'Você pode rever as aulas quantas vezes quiser e o seu progresso fica salvo. A trilha de {PATH_DAYS} dias não limita a assinatura, que continua mensal e se renova a cada {BILLING_CYCLE_DAYS} dias até ser cancelada.',
  ],
  CERT: [
    'Sim, a {BRAND} oferece certificados ao concluir os módulos e trilhas. Eles ficam disponíveis na aba "Certificados" dentro da plataforma.',
  ],
  LIVE: [
    'As aulas da {BRAND} não são ao vivo nem têm horário fixo. Todo o conteúdo fica gravado na plataforma para você assistir quando preferir, no seu ritmo, pelo celular ou computador.',
  ],
  LANGS: [
    'A plataforma da {BRAND} está disponível em vários idiomas, incluindo português, espanhol, inglês, francês e alemão. Você pode alterar o idioma diretamente nas configurações da sua conta dentro da plataforma.',
  ],
  PRICE: [
    'A {BRAND} é um curso pago com assinatura mensal que se renova automaticamente a cada {BILLING_CYCLE_DAYS} dias até ser cancelada.',
    'O valor exato e as formas de pagamento disponíveis aparecem diretamente na página de pagamento antes da confirmação. Os pagamentos são processados em dólares americanos e o seu banco faz a conversão automaticamente.',
  ],
  COUNTRY: [
    'Sim, a {BRAND} é 100% digital e funciona em qualquer país. Você só precisa de acesso à internet e um navegador no celular ou no computador.',
    'Os pagamentos são processados em dólares americanos e o seu banco faz a conversão para a sua moeda local automaticamente.',
  ],
  N10: [
    'Queremos ser totalmente transparentes: a {BRAND} não é gratuita. É um curso online pago para aprender a usar Inteligência Artificial, com assinatura mensal que se renova automaticamente até ser cancelada.',
    'Verificamos e não existe nenhuma compra nem cobrança com este e-mail. O valor aparece sempre na página de pagamento antes da confirmação, e você não tem obrigação de contratar.',
  ],
  PAY: [
    'Para começar na {BRAND}, você pode se inscrever diretamente neste link:\n{START_LINK}',
    'Na página de pagamento você verá o valor e todas as formas de pagamento aceitas antes de confirmar. A {BRAND} é uma assinatura mensal paga que se renova automaticamente até ser cancelada.',
  ],
  VUL: [
    'Entendemos perfeitamente a sua situação e agradecemos por nos escrever com sinceridade.',
    'Verificamos e não existe nenhuma compra nem cobrança ativa neste e-mail. A {BRAND} é um curso pago de Inteligência Artificial (não é um emprego nem uma fonte de renda), e você não tem nenhuma obrigação de contratar agora.',
    'Fique tranquilo: não haverá nenhuma cobrança neste e-mail.',
  ],
  JOB: [
    'Obrigado por entrar em contato. Queremos esclarecer com total transparência para evitar qualquer confusão:',
    'A {BRAND} não é um emprego, não oferece vagas, não é uma fonte de renda e não remunera os alunos. É um curso online pago para aprender a usar Inteligência Artificial, com assinatura mensal que se renova automaticamente.',
    'Os exemplos mostrados nos anúncios não garantem resultados financeiros. Se você procura trabalho ou renda imediata, recomendamos refletir com calma antes de tomar qualquer decisão.',
  ],
  HELP: [
    'Obrigado por entrar em contato. Queremos ajudar você da melhor forma possível.',
    'Você poderia nos contar com um pouco mais de detalhe o que precisa ou o que está acontecendo? Se estiver com algum problema na plataforma, envie uma captura de tela ou um vídeo curto mostrando o que aparece para você.',
  ],
  LANG_PLATFORM: [
    'Você pode alterar o idioma da plataforma {BRAND} diretamente nas configurações da sua conta depois de entrar em {AUTH_URL}.',
    'Se não encontrar a opção de idioma nas configurações, responda com uma captura de tela e orientaremos você passo a passo.',
  ],
  ENC: [
    'Obrigado por entrar em contato com a {BRAND}. Se precisar de qualquer outra ajuda, estaremos aqui para ajudar você.',
  ],
  METHODS: [
    'Todas as formas de pagamento disponíveis aparecem diretamente na página de pagamento do nosso site antes de confirmar a inscrição — lá você pode verificar imediatamente se o método desejado é aceito.',
    'Os pagamentos são processados em dólares americanos e o seu banco realiza a conversão automaticamente para a sua moeda.',
  ],
  CONTACT: [
    'Nosso atendimento é realizado exclusivamente por este e-mail. A {BRAND} não faz ligações telefônicas e não utiliza WhatsApp para entrar em contato com alunos ou enviar ofertas.',
    'Sempre que precisar, basta responder a este e-mail e ajudaremos você por aqui.',
  ],
  INVOICE: [
    'A {BRAND} não emite nota fiscal. Todos os detalhes da sua compra constam no recibo de pagamento enviado para o seu e-mail no momento da transação.',
  ],
};

export const PT_ACCESS: string[] = [
  'O acesso à plataforma {BRAND} é feito diretamente pelo navegador do celular ou do computador (não há aplicativo nas lojas):',
  '1- Acesse {AUTH_URL}\n2- Entre usando exatamente o e-mail da sua compra ({EMAIL}).\n3- Se a página não carregar ou apresentar erro, limpe o cache primeiro em {RESET_CACHE_URL} e tente entrar novamente.',
  'Se continuar com dificuldade para acessar, responda com uma captura de tela do que aparece no seu navegador.',
];

export const PT_HOW = {
  what: 'A {BRAND} é um programa online para aprender a usar Inteligência Artificial na prática, passo a passo, mesmo que você nunca tenha usado antes. A trilha principal dura {PATH_DAYS} dias, com aulas curtas de cerca de {DAILY_MINUTES} minutos por dia, direto pelo navegador do celular ou computador.',
  learn: 'Você aprende a usar IA para criar conteúdo, escrever textos, organizar tarefas, gerar imagens, automatizar atividades e explorar novas ferramentas, tanto na vida pessoal quanto profissional. Tudo é prático e os resultados dependem da sua dedicação.',
  buyer: 'Para começar, acesse {AUTH_URL} com o e-mail da sua compra, abra as trilhas de aprendizado e siga as aulas em ordem a partir da primeira. Se não encontrar as aulas, envie uma captura de tela e orientaremos você.',
  lead: 'É uma assinatura mensal paga que se renova automaticamente. O valor e as formas de pagamento aparecem na página de pagamento antes da confirmação. Não é um emprego nem uma fonte de renda.',
};

/** Textos fixos de conta para os 8 idiomas adicionais (pt, hi, it, ja, pl, th, ko, de). */
export const EXTRA_ACCOUNT_FIXED: Record<'C3' | 'LINK_SENT' | 'PAST_DUE', Record<ExtraLang, string[]>> = {
  C3: {
    pt: ['Verificamos a sua conta: a sua assinatura da {BRAND} já consta como cancelada, portanto não haverá novas renovações nem cobranças.', 'Você não precisa fazer mais nada.'],
    hi: ['हमने आपके खाते की जाँच की है: आपकी {BRAND} सदस्यता पहले से ही रद्द हो चुकी है, इसलिए आगे कोई नवीनीकरण या शुल्क नहीं होगा।', 'आपको कुछ और करने की ज़रूरत नहीं है।'],
    it: ['Abbiamo verificato il tuo account: il tuo abbonamento {BRAND} risulta già annullato, quindi non ci saranno nuovi rinnovi né addebiti.', 'Non devi fare altro.'],
    ja: ['アカウントを確認したところ、{BRAND}のサブスクリプションはすでに解約済みとなっておりますので、今後の更新や請求は発生しません。', '追加のお手続きは不要です。'],
    pl: ['Sprawdziliśmy Twoje konto: Twoja subskrypcja {BRAND} została już anulowana, więc nie będzie żadnych nowych odnowień ani opłat.', 'Nie musisz nic więcej robić.'],
    th: ['เราตรวจสอบบัญชีของคุณแล้ว การสมัครสมาชิก {BRAND} ของคุณถูกยกเลิกแล้ว จึงจะไม่มีการต่ออายุหรือเรียกเก็บเงินเพิ่มเติมค่ะ', 'คุณไม่ต้องดำเนินการใดๆ เพิ่มเติมค่ะ'],
    ko: ['계정을 확인한 결과 {BRAND} 구독이 이미 취소되었으며, 추가 갱신이나 결제가 발생하지 않습니다.', '별도로 하실 일은 없습니다.'],
    de: ['Wir haben dein Konto geprüft: Dein {BRAND}-Abonnement ist bereits gekündigt, daher gibt es keine weiteren Verlängerungen oder Abbuchungen.', 'Du musst nichts weiter tun.'],
  },
  LINK_SENT: {
    pt: [
      'O link para cancelar a sua assinatura da {BRAND} já foi enviado para o seu e-mail.',
      'Verifique a sua caixa de entrada e também as pastas de spam, lixo eletrônico ou promoções. Para concluir o cancelamento, abra o link e siga todas as etapas até a confirmação final (o link vale por {CANCEL_LINK_DAYS} dias).',
    ],
    hi: [
      'आपकी {BRAND} सदस्यता रद्द करने का लिंक पहले ही आपके ईमेल पर भेजा जा चुका है।',
      'कृपया अपना इनबॉक्स और स्पैम या प्रमोशन फ़ोल्डर जाँचें। रद्द करने की प्रक्रिया पूरी करने के लिए लिंक खोलें और अंतिम पुष्टि तक सभी चरण पूरे करें (लिंक {CANCEL_LINK_DAYS} दिनों तक मान्य है)।',
    ],
    it: [
      'Il link per annullare il tuo abbonamento {BRAND} è già stato inviato alla tua email.',
      'Controlla la posta in arrivo e anche le cartelle spam o promozioni. Per completare l’annullamento, apri il link e segui tutti i passaggi fino alla conferma finale (il link è valido per {CANCEL_LINK_DAYS} giorni).',
    ],
    ja: [
      '{BRAND}のサブスクリプション解約リンクは、すでにメールでお送りしております。',
      '受信トレイのほか、迷惑メールやプロモーションフォルダもご確認ください。解約を完了するには、リンクを開き最終確認まで全ステップを完了してください（リンクの有効期限は{CANCEL_LINK_DAYS}日間です）。',
    ],
    pl: [
      'Link do anulowania Twojej subskrypcji {BRAND} został już wysłany na Twój adres e-mail.',
      'Sprawdź skrzynkę odbiorczą oraz foldery spam i oferty. Aby zakończyć anulowanie, otwórz link i przejdź wszystkie kroki aż do końcowego potwierdzenia (link jest ważny przez {CANCEL_LINK_DAYS} dni).',
    ],
    th: [
      'ลิงก์ยกเลิกการสมัครสมาชิก {BRAND} ถูกส่งไปยังอีเมลของคุณเรียบร้อยแล้วค่ะ',
      'กรุณาตรวจสอบกล่องขาเข้า รวมถึงโฟลเดอร์สแปมหรือโปรโมชัน หากต้องการยืนยันการยกเลิก กรุณาเปิดลิงก์และทำตามขั้นตอนให้ครบจนถึงหน้ายืนยันสุดท้าย (ลิงก์มีอายุ {CANCEL_LINK_DAYS} วันค่ะ)',
    ],
    ko: [
      '{BRAND} 구독 해지 링크가 이미 이메일로 발송되었습니다.',
      '받은편지함과 스팸함 또는 프로모션함을 확인해 주세요. 해지를 완료하려면 링크를 열어 최종 확인 단계까지 모두 진행해 주세요(링크는 {CANCEL_LINK_DAYS}일간 유효합니다).',
    ],
    de: [
      'Der Link zur Kündigung deines {BRAND}-Abonnements wurde bereits an deine E-Mail-Adresse gesendet.',
      'Bitte prüfe deinen Posteingang sowie den Spam- und Werbeordner. Öffne den Link und schließe alle Schritte bis zur endgültigen Bestätigung ab (der Link ist {CANCEL_LINK_DAYS} Tage gültig).',
    ],
  },
  PAST_DUE: {
    pt: [
      'Verificamos a sua conta e a sua assinatura da {BRAND} está com uma renovação em atraso, por isso o acesso à plataforma encontra-se temporariamente suspenso.',
      'Se você quiser continuar usando a plataforma, atualize os dados do cartão para regularizar a renovação. Se preferir não renovar, responda avisando que deseja cancelar.',
    ],
    hi: [
      'हमने आपके खाते की जाँच की है और आपकी {BRAND} सदस्यता का नवीनीकरण भुगतान बकाया है, इसलिए प्लेटफ़ॉर्म तक पहुँच अस्थायी रूप से रोकी गई है।',
      'यदि आप जारी रखना चाहते हैं, तो नवीनीकरण पूरा करने के लिए कृपया अपने कार्ड की जानकारी अपडेट करें। यदि आप नवीनीकरण नहीं चाहते, तो कृपया रद्द करने के लिए हमें उत्तर दें।',
    ],
    it: [
      'Abbiamo verificato il tuo account e il tuo abbonamento {BRAND} presenta un rinnovo in sospeso, motivo per cui l’accesso alla piattaforma è temporaneamente sospeso.',
      'Se desideri continuare, aggiorna i dati della carta per completare il rinnovo. Se invece preferisci non rinnovare, rispondi comunicandoci che vuoi annullare.',
    ],
    ja: [
      'アカウントを確認したところ、{BRAND}のサブスクリプション更新のお支払いが未完了のため、プラットフォームへのアクセスが一時停止されています。',
      '引き続きご利用をご希望の場合は、お支払いカード情報を更新して更新手続きを完了してください。更新をご希望されない場合は、解約希望の旨をご返信ください。',
    ],
    pl: [
      'Sprawdziliśmy Twoje konto i Twoja subskrypcja {BRAND} ma zaległą płatność za odnowienie, dlatego dostęp do platformy jest tymczasowo zawieszony.',
      'Jeśli chcesz kontynuować korzystanie z kursu, zaktualizuj dane karty, aby opłacić odnowienie. Jeśli nie chcesz odnawiać, odpisz, że chcesz anulować subskrypcję.',
    ],
    th: [
      'เราตรวจสอบบัญชีของคุณแล้ว พบว่าการต่ออายุสมาชิก {BRAND} มียอดค้างชำระ ทำให้สิทธิ์การเข้าใช้งานแพลตฟอร์มถูกระงับชั่วคราวค่ะ',
      'หากคุณต้องการใช้งานต่อ กรุณาอัปเดตข้อมูลบัตรเพื่อชำระค่าต่ออายุ แต่หากไม่ต้องการต่ออายุ สามารถตอบกลับเพื่อแจ้งยกเลิกได้เลยค่ะ',
    ],
    ko: [
      '계정을 확인한 결과 {BRAND} 구독 갱신 결제가 미납 상태여서 플랫폼 이용이 일시 중지되었습니다.',
      '계속 이용하시려면 결제 카드 정보를 업데이트해 갱신을 완료해 주세요. 갱신을 원하지 않으시면 해지를 원한다고 회신해 주세요.',
    ],
    de: [
      'Wir haben dein Konto geprüft: Bei deinem {BRAND}-Abonnement steht eine Verlängerungszahlung aus, weshalb der Zugang zur Plattform vorübergehend pausiert ist.',
      'Wenn du weiterlernen möchtest, aktualisiere bitte deine Kartendaten für die Verlängerung. Wenn du nicht verlängern möchtest, antworte uns einfach, dass du kündigen möchtest.',
    ],
  },
};

export const EXTRA_RFP_BODY: Record<ExtraLang, string[]> = {
  pt: [
    'Entendemos a sua solicitação. No entanto, conforme a nossa política de reembolso, o prazo para solicitar o reembolso da compra inicial é de {GUARANTEE_DAYS} dias a partir da data da compra, e esse prazo já passou na sua conta.',
    'Por isso, não podemos processar o reembolso deste pagamento.',
  ],
  hi: [
    'हम आपके अनुरोध को समझते हैं। हालांकि, हमारी रिफंड नीति के अनुसार प्रारंभिक खरीदारी पर रिफंड का अनुरोध करने की अवधि खरीद की तिथि से {GUARANTEE_DAYS} दिन है, और आपके खाते के लिए यह अवधि समाप्त हो चुकी है।',
    'इसलिए इस भुगतान के लिए रिफंड योग्य नहीं है।',
  ],
  it: [
    'Comprendiamo la tua richiesta. Tuttavia, secondo la nostra politica di rimborso, il periodo per richiedere il rimborso dell’acquisto iniziale è di {GUARANTEE_DAYS} giorni dalla data di acquisto, e tale termine è già scaduto per il tuo account.',
    'Per questo motivo non possiamo rimborsare questo pagamento.',
  ],
  ja: [
    'ご連絡ありがとうございます。誠に恐れ入りますが、当社の返金ポリシーにより、初回購入の返金申請期間はご購入日から{GUARANTEE_DAYS}日間となっており、お客様のアカウントではすでに期間が経過しております。',
    'そのため、今回のお支払いは返金対象外となります。',
  ],
  pl: [
    'Rozumiemy Twoją prośbę. Zgodnie z naszą polityką zwrotów okres na złożenie wniosku o zwrot za pierwszy zakup wynosi {GUARANTEE_DAYS} dni od daty zakupu i w przypadku Twojego konta ten termin już minął.',
    'Z tego powodu ta płatność nie podlega zwrotowi.',
  ],
  th: [
    'เราเข้าใจคำขอของคุณค่ะ อย่างไรก็ตาม ตามนโยบายการคืนเงินของเรา ระยะเวลาในการขอคืนเงินสำหรับการซื้อครั้งแรกคือ {GUARANTEE_DAYS} วันนับจากวันที่ซื้อ ซึ่งบัญชีของคุณเลยระยะเวลาดังกล่าวแล้วค่ะ',
    'ดังนั้นรายการชำระเงินนี้จึงไม่สามารถคืนเงินได้ค่ะ',
  ],
  ko: [
    '요청하신 내용을 이해합니다. 다만 당사 환불 정책에 따라 최초 구매에 대한 환불 요청 기한은 구매일로부터 {GUARANTEE_DAYS}일이며, 고객님 계정의 해당 기한이 이미 경과되었습니다.',
    '따라서 이번 결제는 환불이 불가합니다.',
  ],
  de: [
    'Wir verstehen dein Anliegen. Gemäß unserer Rückerstattungsrichtlinie gilt für den Erstkauf jedoch eine Frist von {GUARANTEE_DAYS} Tagen ab dem Kaufdatum, und diese Frist ist für dein Konto bereits abgelaufen.',
    'Daher ist diese Zahlung nicht erstattungsfähig.',
  ],
};

export const EXTRA_RBR_BODY: Record<ExtraLang, string[]> = {
  pt: [
    'Entendemos a sua solicitação. Conforme os termos aceitos no momento da compra, a {BRAND} funciona com uma assinatura mensal que se renova automaticamente a cada {BILLING_CYCLE_DAYS} dias até ser cancelada (a trilha principal de {PATH_DAYS} dias é o cronograma do curso e não encerra a assinatura).',
    'Conforme a nossa política, cobranças de renovação automática não são reembolsáveis, portanto não podemos processar o reembolso desta renovação.',
  ],
  hi: [
    'हम आपके अनुरोध को समझते हैं। खरीदारी के समय स्वीकार की गई शर्तों के अनुसार, {BRAND} एक मासिक सदस्यता पर काम करता है जो रद्द किए जाने तक हर {BILLING_CYCLE_DAYS} दिनों में स्वचालित रूप से नवीनीकृत होती है ({PATH_DAYS} दिनों का मुख्य पाठ्यक्रम सदस्यता को समाप्त नहीं करता)।',
    'हमारी नीति के अनुसार, स्वचालित नवीनीकरण शुल्क रिफंड योग्य नहीं हैं, इसलिए इस नवीनीकरण का रिफंड नहीं किया जा सकता।',
  ],
  it: [
    'Comprendiamo la tua richiesta. Come indicato nei termini accettati al momento dell’acquisto, {BRAND} funziona con un abbonamento mensile che si rinnova automaticamente ogni {BILLING_CYCLE_DAYS} giorni fino all’annullamento (il percorso principale di {PATH_DAYS} giorni è la durata del programma e non termina l’abbonamento).',
    'Secondo la nostra politica, gli addebiti di rinnovo automatico non sono rimborsabili, quindi non possiamo rimborsare questo rinnovo.',
  ],
  ja: [
    'ご連絡ありがとうございます。ご購入時にご同意いただいた利用規約のとおり、{BRAND}は解約されるまで{BILLING_CYCLE_DAYS}日ごとに自動更新される月額サブスクリプションです（{PATH_DAYS}日間のメイン学習コースはカリキュラム期間であり、契約終了を意味するものではありません）。',
    '当社の規定により、自動更新によるご請求は返金対象外となりますため、今回の更新料金は返金できません。',
  ],
  pl: [
    'Rozumiemy Twoją prośbę. Zgodnie z warunkami zaakceptowanymi przy zakupie {BRAND} działa jako miesięczna subskrypcja, która odnawia się automatycznie co {BILLING_CYCLE_DAYS} dni aż do anulowania (główna ścieżka {PATH_DAYS} dni to program nauki i nie kończy subskrypcji).',
    'Zgodnie z naszą polityką opłaty za automatyczne odnowienie nie podlegają zwrotowi.',
  ],
  th: [
    'เราเข้าใจคำขอของคุณค่ะ ตามเงื่อนไขที่คุณยอมรับขณะสั่งซื้อ {BRAND} เป็นการสมัครสมาชิกรายเดือนที่ต่ออายุอัตโนมัติทุก {BILLING_CYCLE_DAYS} วันจนกว่าจะยกเลิก (หลักสูตร {PATH_DAYS} วันคือระยะเวลาการเรียน ไม่ใช่การสิ้นสุดการสมัครสมาชิกค่ะ)',
    'ตามนโยบายของเรา ค่าบริการต่ออายุอัตโนมัติไม่สามารถคืนเงินได้ค่ะ',
  ],
  ko: [
    '요청하신 내용을 이해합니다. 구매 시 동의하신 약관에 따라 {BRAND}는 해지 전까지 {BILLING_CYCLE_DAYS}일마다 자동 갱신되는 월간 구독 서비스입니다({PATH_DAYS}일 메인 과정은 학습 커리큘럼이며 구독 종료를 의미하지 않습니다).',
    '당사 정책상 자동 갱신 결제 금액은 환불이 불가합니다.',
  ],
  de: [
    'Wir verstehen dein Anliegen. Gemäß den beim Kauf akzeptierten Bedingungen funktioniert {BRAND} als monatliches Abonnement, das sich alle {BILLING_CYCLE_DAYS} Tage automatisch verlängert, bis es gekündigt wird (der {PATH_DAYS}-Tage-Lernpfad ist der Kursplan und beendet das Abo nicht).',
    'Gemäß unserer Richtlinie sind automatische Verlängerungszahlungen nicht erstattungsfähig.',
  ],
};

export const EXTRA_C3_UNTIL: Record<ExtraLang, (until: string) => string> = {
  pt: (u) => `Você manterá o acesso à plataforma até o dia ${u}.`,
  hi: (u) => `आपको ${u} तक प्लेटफ़ॉर्म तक पहुँच बनी रहेगी।`,
  it: (u) => `Manterrai l’accesso alla piattaforma fino al ${u}.`,
  ja: (u) => `${u}まで引き続きプラットフォームをご利用いただけます。`,
  pl: (u) => `Zachowasz dostęp do platformy do ${u}.`,
  th: (u) => `คุณยังสามารถเข้าใช้งานแพลตฟอร์มได้จนถึงวันที่ ${u} ค่ะ`,
  ko: (u) => `${u}까지 플랫폼 이용 권한이 유지됩니다.`,
  de: (u) => `Du behältst den Zugang zur Plattform bis zum ${u}.`,
};

export const EXTRA_KIND_TEXT: Record<ExtraLang, { sub: string; addon: string }> = {
  pt: { sub: 'assinatura mensal', addon: 'pagamento único, não renova' },
  hi: { sub: 'मासिक सदस्यता', addon: 'एकमुश्त भुगतान, नवीनीकरण नहीं होता' },
  it: { sub: 'abbonamento mensile', addon: 'pagamento unico, senza rinnovo' },
  ja: { sub: '月額サブスクリプション', addon: '一回払い（自動更新なし）' },
  pl: { sub: 'subskrypcja miesięczna', addon: 'płatność jednorazowa, bez odnowienia' },
  th: { sub: 'สมาชิกรายเดือน', addon: 'ชำระครั้งเดียว ไม่ต่ออายุอัตโนมัติ' },
  ko: { sub: '월간 구독', addon: '일회성 결제, 자동 갱신 없음' },
  de: { sub: 'Monatsabonnement', addon: 'Einmalzahlung, keine Verlängerung' },
};

export const EXTRA_SUB_LABEL: Record<ExtraLang, string> = {
  pt: 'Assinatura EDUCLY',
  hi: 'EDUCLY सदस्यता',
  it: 'Abbonamento EDUCLY',
  ja: 'EDUCLY サブスクリプション',
  pl: 'Subskrypcja EDUCLY',
  th: 'การสมัครสมาชิก EDUCLY',
  ko: 'EDUCLY 구독',
  de: 'EDUCLY-Abonnement',
};

export const EXTRA_CHALLENGE_LABEL: Record<ExtraLang, string> = {
  pt: 'Desafio de 3 Dias',
  hi: '3-डे चैलेंज',
  it: 'Sfida di 3 Giorni',
  ja: '3日間チャレンジ',
  pl: 'Wyzwanie 3-dniowe',
  th: 'ชาเลนจ์ 3 วัน',
  ko: '3일 챌린지',
  de: '3-Tage-Challenge',
};

export const EXTRA_RENEWAL_CANCELLED: Record<ExtraLang, string> = {
  pt: 'A sua assinatura já consta como cancelada, portanto não haverá novas renovações nem cobranças.',
  hi: 'आपकी सदस्यता पहले ही रद्द हो चुकी है, इसलिए आगे कोई नवीनीकरण या शुल्क नहीं होगा।',
  it: 'Il tuo abbonamento risulta già annullato, quindi non ci saranno nuovi rinnovi né addebiti.',
  ja: 'サブスクリプションはすでに解約済みですので、今後の更新や請求は発生しません。',
  pl: 'Twoja subskrypcja została już anulowana, więc nie będzie żadnych nowych odnowień ani opłat.',
  th: 'การสมัครสมาชิกของคุณถูกยกเลิกแล้ว จึงจะไม่มีการต่ออายุหรือเรียกเก็บเงินเพิ่มเติมค่ะ',
  ko: '구독이 이미 취소되었으며 추가 갱신이나 결제는 발생하지 않습니다.',
  de: 'Dein Abonnement ist bereits gekündigt, daher gibt es keine weiteren Verlängerungen oder Abbuchungen.',
};

export const EXTRA_RENEWAL_ACTIVE: Record<ExtraLang, (date: string | null) => string> = {
  pt: (d) => `A assinatura é mensal e se renova automaticamente até ser cancelada.${d ? ` A próxima data de cobrança na sua conta é ${d}.` : ''}`,
  hi: (d) => `सदस्यता मासिक है और रद्द किए जाने तक अपने आप नवीनीकृत होती है।${d ? ` आपके खाते पर अगली बिलिंग तिथि ${d} है।` : ''}`,
  it: (d) => `L’abbonamento è mensile e si rinnova automaticamente fino all’annullamento.${d ? ` La prossima data di addebito sul tuo account è il ${d}.` : ''}`,
  ja: (d) => `サブスクリプションは月額制で、解約されるまで自動更新されます。${d ? `次回の請求予定日は${d}です。` : ''}`,
  pl: (d) => `Subskrypcja jest miesięczna i odnawia się automatycznie do momentu anulowania.${d ? ` Następna data płatności na Twoim koncie to ${d}.` : ''}`,
  th: (d) => `การสมัครสมาชิกเป็นแบบรายเดือนและต่ออายุอัตโนมัติจนกว่าจะยกเลิกค่ะ${d ? ` วันที่เรียกเก็บเงินรอบถัดไปในบัญชีของคุณคือ ${d} ค่ะ` : ''}`,
  ko: (d) => `구독은 월간 결제이며 해지 전까지 자동 갱신됩니다.${d ? ` 계정에 표시된 다음 결제 예정일은 ${d}입니다.` : ''}`,
  de: (d) => `Das Abonnement ist monatlich und verlängert sich automatisch bis zur Kündigung.${d ? ` Das nächste Abrechnungsdatum in deinem Konto ist der ${d}.` : ''}`,
};

export const EXTRA_TERMS: Record<ExtraLang, string> = {
  pt: 'Você pode consultar nossos termos aqui:\n{TERMS_LINKS}',
  hi: 'आप यहाँ हमारी शर्तें देख सकते हैं:\n{TERMS_LINKS}',
  it: 'Puoi consultare i nostri termini qui:\n{TERMS_LINKS}',
  ja: '利用規約はこちらからご確認いただけます：\n{TERMS_LINKS}',
  pl: 'Nasze warunki możesz sprawdzić tutaj:\n{TERMS_LINKS}',
  th: 'คุณสามารถตรวจสอบข้อกำหนดและเงื่อนไขของเราได้ที่นี่ค่ะ:\n{TERMS_LINKS}',
  ko: '이용 약관은 여기에서 확인하실 수 있습니다:\n{TERMS_LINKS}',
  de: 'Unsere Bedingungen kannst du hier einsehen:\n{TERMS_LINKS}',
};

export const EXTRA_CANCEL_STATUS: Record<ExtraLang, { send: string; sent: string; cancelled: string }> = {
  pt: {
    send: 'Enviamos o link de cancelamento em um e-mail separado para que você possa evitar futuras renovações.',
    sent: 'O link para cancelar a sua assinatura já foi enviado para o seu e-mail; verifique a caixa de entrada e a pasta de spam.',
    cancelled: 'A sua assinatura já consta como cancelada, portanto não haverá novas cobranças.',
  },
  hi: {
    send: 'भविष्य के नवीनीकरण रोकने के लिए हम आपको एक अलग ईमेल में रद्द करने का लिंक भेज रहे हैं।',
    sent: 'आपकी सदस्यता रद्द करने का लिंक पहले ही आपके ईमेल पर भेजा जा चुका है; कृपया अपना इनबॉक्स और स्पैम फ़ोल्डर जाँचें।',
    cancelled: 'आपकी सदस्यता पहले ही रद्द हो चुकी है, इसलिए कोई नया शुल्क नहीं लगेगा।',
  },
  it: {
    send: 'Ti stiamo inviando il link per annullare in un’email separata così potrai evitare futuri rinnovi.',
    sent: 'Il link per annullare il tuo abbonamento è già stato inviato alla tua email; controlla la posta in arrivo e lo spam.',
    cancelled: 'Il tuo abbonamento risulta già annullato, quindi non ci saranno nuovi addebiti.',
  },
  ja: {
    send: '今後の更新を停止できるよう、解約リンクを別メールでお送りいたします。',
    sent: '解約リンクはすでにメールでお送りしております。受信トレイと迷惑メールフォルダをご確認ください。',
    cancelled: 'サブスクリプションはすでに解約済みですので、新たな請求は発生しません。',
  },
  pl: {
    send: 'Wysyłamy Ci link do anulowania w osobnej wiadomości e-mail, abyś mógł zatrzymać przyszłe odnowienia.',
    sent: 'Link do anulowania Twojej subskrypcji został już wysłany na Twój e-mail; sprawdź skrzynkę odbiorczą i spam.',
    cancelled: 'Twoja subskrypcja została już anulowana, więc nie będzie nowych opłat.',
  },
  th: {
    send: 'เรากำลังส่งลิงก์ยกเลิกไปให้คุณในอีกอีเมลหนึ่งเพื่อให้คุณหยุดการต่ออายุในรอบถัดไปได้ค่ะ',
    sent: 'ลิงก์ยกเลิกการสมัครสมาชิกถูกส่งไปยังอีเมลของคุณแล้ว กรุณาตรวจสอบกล่องขาเข้าและโฟลเดอร์สแปมค่ะ',
    cancelled: 'การสมัครสมาชิกของคุณถูกยกเลิกแล้ว จึงจะไม่มีการเรียกเก็บเงินใหม่ค่ะ',
  },
  ko: {
    send: '향후 갱신을 중단하실 수 있도록 해지 링크를 별도 이메일로 보내드립니다.',
    sent: '구독 해지 링크가 이미 이메일로 발송되었습니다. 받은편지함과 스팸함을 확인해 주세요.',
    cancelled: '구독이 이미 취소되었으며 추가 결제는 발생하지 않습니다.',
  },
  de: {
    send: 'Wir senden dir den Kündigungslink in einer separaten E-Mail, damit du künftige Verlängerungen stoppen kannst.',
    sent: 'Der Link zur Kündigung deines Abonnements wurde bereits an deine E-Mail-Adresse gesendet; bitte prüfe Posteingang und Spam.',
    cancelled: 'Dein Abonnement ist bereits gekündigt, daher erfolgen keine neuen Abbuchungen.',
  },
};

export const EXTRA_CANCEL_VS_REFUND: Record<ExtraLang, string> = {
  pt: 'Observe que cancelar e reembolsar são procedimentos diferentes: cancelar a assinatura evita as próximas renovações, mas não devolve valores já cobrados.',
  hi: 'कृपया ध्यान दें कि रद्द करना और रिफंड अलग-अलग प्रक्रियाएँ हैं: सदस्यता रद्द करने से भविष्य के नवीनीकरण रुकते हैं, लेकिन पहले से लिए गए शुल्क वापस नहीं होते।',
  it: 'Tieni presente che annullare e rimborsare sono procedure diverse: annullare l’abbonamento impedisce i futuri rinnovi, ma non rimborsa gli importi già addebitati.',
  ja: 'なお、解約と返金は別の手続きとなります。解約すると今後の自動更新は停止されますが、すでにお支払い済みの金額は返金されません。',
  pl: 'Pamiętaj, że anulowanie i zwrot to dwie różne procedury: anulowanie subskrypcji zatrzymuje przyszłe odnowienia, ale nie zwraca już pobranych kwot.',
  th: 'โปรดทราบว่าการยกเลิกและการคืนเงินเป็นคนละขั้นตอนกันค่ะ การยกเลิกจะหยุดการต่ออายุในอนาคต แต่ไม่ได้คืนยอดเงินที่เรียกเก็บไปแล้วค่ะ',
  ko: '구독 해지와 환불은 별개의 절차입니다. 구독을 해지하면 향후 갱신이 중단되지만 이미 결제된 금액은 환불되지 않습니다.',
  de: 'Bitte beachte, dass Kündigung und Rückerstattung unterschiedliche Vorgänge sind: Eine Kündigung stoppt künftige Verlängerungen, erstattet aber keine bereits abgebuchten Beträge.',
};

export const EXTRA_UVP: Record<ExtraLang, string> = {
  pt: 'A {BRAND} funciona com uma assinatura mensal: as condições, o valor e a renovação automática a cada {BILLING_CYCLE_DAYS} dias são exibidos na página de pagamento e aceitos antes do primeiro pagamento. Por isso, após o primeiro pagamento aparecem as renovações mensais.',
  hi: '{BRAND} एक मासिक सदस्यता पर काम करता है: शर्तें, कीमत और हर {BILLING_CYCLE_DAYS} दिनों में स्वचालित नवीनीकरण पहले भुगतान से पहले भुगतान पृष्ठ पर दिखाए और स्वीकार किए जाते हैं। इसी कारण पहले भुगतान के बाद मासिक नवीनीकरण दिखाई देते हैं।',
  it: '{BRAND} funziona con un abbonamento mensile: condizioni, prezzo e rinnovo automatico ogni {BILLING_CYCLE_DAYS} giorni vengono mostrati nella pagina di pagamento e accettati prima del primo pagamento. Per questo dopo il primo pagamento compaiono i rinnovi mensili.',
  ja: '{BRAND}は月額サブスクリプション制で、条件・料金・{BILLING_CYCLE_DAYS}日ごとの自動更新は初回お支払い前に決済ページに表示され、ご同意のうえお申し込みいただいております。そのため初回決済後に月額更新が発生します。',
  pl: '{BRAND} działa w modelu miesięcznej subskrypcji: warunki, cena i automatyczne odnowienie co {BILLING_CYCLE_DAYS} dni są wyświetlane na stronie płatności i akceptowane przed pierwszą płatnością. Dlatego po pierwszej płatności pojawiają się miesięczne odnowienia.',
  th: '{BRAND} เป็นระบบสมาชิกรายเดือน โดยเงื่อนไข ราคา และการต่ออายุอัตโนมัติทุก {BILLING_CYCLE_DAYS} วันจะแสดงบนหน้าชำระเงินและได้รับการยอมรับก่อนชำระเงินครั้งแรก จึงมีรายการต่ออายุรายเดือนเกิดขึ้นหลังจากการชำระเงินครั้งแรกค่ะ',
  ko: '{BRAND}는 월간 구독 방식으로 운영되며, 조건·가격·{BILLING_CYCLE_DAYS}일마다 자동 갱신되는 내용은 첫 결제 전 결제 페이지에 표시되고 동의 후 결제가 진행됩니다. 그래서 첫 결제 이후 월간 갱신이 발생합니다.',
  de: '{BRAND} funktioniert als monatliches Abonnement: Bedingungen, Preis und die automatische Verlängerung alle {BILLING_CYCLE_DAYS} Tage werden auf der Zahlungsseite angezeigt und vor der ersten Zahlung akzeptiert. Deshalb erscheinen nach der ersten Zahlung monatliche Verlängerungen.',
};

export const EXTRA_EXP_INTRO: Record<ExtraLang, string> = {
  pt: 'Verificamos a sua conta. Estes são os pagamentos que constam nela:',
  hi: 'हमने आपके खाते की जाँच की है। आपके खाते पर ये भुगतान दर्ज हैं:',
  it: 'Abbiamo verificato il tuo account. Ecco i pagamenti che risultano registrati:',
  ja: 'アカウントを確認いたしました。ご登録のお支払い履歴は以下のとおりです：',
  pl: 'Sprawdziliśmy Twoje konto. Oto płatności, które na nim widnieją:',
  th: 'เราตรวจสอบบัญชีของคุณแล้ว รายการชำระเงินที่ปรากฏในบัญชีมีดังนี้ค่ะ:',
  ko: '계정을 확인했습니다. 계정에 등록된 결제 내역은 다음과 같습니다:',
  de: 'Wir haben dein Konto geprüft. Dies sind die dort verzeichneten Zahlungen:',
};

export const EXTRA_EXP_OUTRO: Record<ExtraLang, string> = {
  pt: 'Se você vir na sua fatura alguma cobrança que não esteja nesta lista, responda informando a data e o valor.',
  hi: 'यदि आपको अपने स्टेटमेंट पर कोई ऐसा शुल्क दिखता है जो इस सूची में नहीं है, तो कृपया उसकी तिथि और राशि के साथ उत्तर दें।',
  it: 'Se sul tuo estratto conto vedi un addebito che non è in questo elenco, rispondi indicando la data e l’importo.',
  ja: '明細にこの一覧にないご請求がある場合は、日付と金額をご返信ください。',
  pl: 'Jeśli widzisz na wyciągu opłatę, której nie ma na tej liście, odpowiedz, podając jej datę i kwotę.',
  th: 'หากคุณพบยอดเรียกเก็บเงินในใบแจ้งยอดที่ไม่ได้อยู่ในรายการนี้ กรุณาตอบกลับพร้อมวันที่และจำนวนเงินค่ะ',
  ko: '명세서에 이 목록에 없는 결제 내역이 있다면 날짜와 금액을 회신해 주세요.',
  de: 'Falls du auf deinem Kontoauszug eine Abbuchung siehst, die nicht in dieser Liste steht, antworte uns bitte mit Datum und Betrag.',
};
