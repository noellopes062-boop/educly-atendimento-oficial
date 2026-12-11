import type { CaseId } from './cases';
import type { FullLang, Lang } from './triage';

export type ExtraLang = Exclude<Lang, FullLang>;

/** Links oficiais de inscrição por idioma (usados exclusivamente no caso PAY). */
export const START_LINK: Record<Lang, string> = {
  es: 'https://start.educly.app/esp-sm-controle-27-11',
  en: 'https://start.educly.app/ing-sm-controle-27-11',
  fr: 'https://start.educly.app/fra-sm-controle-27-11',
  hi: 'https://start.educly.app/hin-sm-controle-27-11',
  it: 'https://start.educly.app/ita-sm-controle-27-11',
  ja: 'https://start.educly.app/jap-sm-controle-27-11',
  pl: 'https://start.educly.app/pol-sm-controle-09-12',
  th: 'https://start.educly.app/tha-sm-controle-09-12',
  ko: 'https://start.educly.app/kor-sm-controle-09-12',
  de: 'https://start.educly.app/ale-sm-controle-09-12',
};

export const EXTRA_HI: Record<ExtraLang, string> = {
  hi: 'नमस्ते! 😊',
  it: 'Ciao! 😊',
  ja: 'こんにちは！😊',
  pl: 'Cześć! 😊',
  th: 'สวัสดีค่ะ! 😊',
  ko: '안녕하세요! 😊',
  de: 'Hallo! 😊',
};

type ExtraFixedCaseId =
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

/**
 * Textos fixos de perguntas simples para os 7 idiomas adicionais (hi, it, ja, pl, th, ko, de).
 * Nenhum texto leva despedida nem nome: o PVendas assina com o atendente logado.
 */
export const EXTRA_FIXED: Record<ExtraFixedCaseId, Record<ExtraLang, string[]>> = {
  CPA: {
    hi: ['EDUCLY से संपर्क करने के लिए धन्यवाद।', 'आज हम आपकी कैसे मदद कर सकते हैं? हमें बताएं कि आपको क्या चाहिए, हमें आपकी सहायता करने में खुशी होगी।'],
    it: ['Grazie per aver contattato EDUCLY.', 'Come possiamo aiutarti oggi? Raccontaci di cosa hai bisogno e saremo felici di guidarti.'],
    ja: ['EDUCLYへお問い合わせいただきありがとうございます。', '本日はどのようなご用件でしょうか？必要なことをお知らせいただければ、喜んでご案内いたします。'],
    pl: ['Dziękujemy za kontakt z EDUCLY.', 'W czym możemy Ci dzisiaj pomóc? Napisz, czego potrzebujesz, a z przyjemnością Cię poprowadzimy.'],
    th: ['ขอบคุณที่ติดต่อ EDUCLY ค่ะ', 'วันนี้มีอะไรให้เราช่วยไหมคะ? แจ้งสิ่งที่คุณต้องการได้เลย เรายินดีให้คำแนะนำค่ะ'],
    ko: ['EDUCLY에 문의해 주셔서 감사합니다.', '오늘 어떤 도움이 필요하신가요? 필요하신 내용을 알려주시면 기꺼이 안내해 드리겠습니다.'],
    de: ['Vielen Dank für deine Nachricht an EDUCLY.', 'Wie können wir dir heute helfen? Sag uns einfach, was du brauchst, und wir unterstützen dich gerne.'],
  },
  NOPURCHASE: {
    hi: [
      'हमने जाँच की और इस ईमेल से जुड़ी कोई खरीदारी, शुल्क या सदस्यता नहीं मिली, इसलिए इस ईमेल पर कुछ भी सक्रिय नहीं है और कुछ भी रद्द करने की ज़रूरत नहीं है।',
      'यदि आपको किसी ऑर्डर के बारे में हमारी तरफ से कोई संदेश मिला है, तो वह अधूरे पंजीकरण के लिए एक स्वचालित रिमाइंडर है।',
      'यदि आपको अपने बैंक स्टेटमेंट में हमारी ओर से कोई शुल्क दिखाई देता है, तो कृपया खरीदारी में इस्तेमाल किए गए ईमेल के साथ हमें उत्तर दें ताकि हम जाँच कर सकें।',
    ],
    it: [
      'Abbiamo verificato e non risulta alcun acquisto, addebito o abbonamento associato a questa email, quindi non c’è nulla di attivo né nulla da annullare con questo indirizzo.',
      'Se hai ricevuto un nostro messaggio riguardo a un ordine, si tratta di un promemoria automatico per una registrazione non completata.',
      'Se vedi un nostro addebito sul tuo estratto conto, rispondi a questa email indicando l’indirizzo usato per l’acquisto e verificheremo subito.',
    ],
    ja: [
      '確認いたしましたが、こちらのメールアドレスに紐づく購入・請求・サブスクリプションはございません。そのため、現在有効な契約はなく、解約のお手続きも不要です。',
      'ご注文に関するメールが届いていた場合は、途中で完了していない登録についての自動リマインダーです。',
      'もしご利用明細に当社からの請求が表示されている場合は、購入時に使用されたメールアドレスをご返信いただければ確認いたします。',
    ],
    pl: [
      'Sprawdziliśmy i z tym adresem e-mail nie jest powiązany żaden zakup, żadna opłata ani subskrypcja, więc nic nie jest aktywne i nie ma nic do anulowania.',
      'Jeśli otrzymałeś od nas wiadomość o zamówieniu, było to automatyczne przypomnienie o niedokończonej rejestracji.',
      'Jeśli widzisz naszą opłatę na swoim wyciągu, odpowiedz na tę wiadomość, podając adres e-mail użyty przy zakupie.',
    ],
    th: [
      'เราได้ตรวจสอบแล้วและไม่พบการสั่งซื้อ การเรียกเก็บเงิน หรือการสมัครสมาชิกที่เชื่อมโยงกับอีเมลนี้ ดังนั้นจึงไม่มีบริการที่ใช้งานอยู่และไม่ต้องยกเลิกใดๆ ค่ะ',
      'หากคุณได้รับข้อความจากเราเกี่ยวกับคำสั่งซื้อ นั่นคือการแจ้งเตือนอัตโนมัติสำหรับการลงทะเบียนที่ยังไม่เสร็จสมบูรณ์ค่ะ',
      'หากคุณพบรายการเรียกเก็บเงินจากเราในใบแจ้งยอด กรุณาตอบกลับพร้อมแจ้งอีเมลที่ใช้ในการสั่งซื้อเพื่อให้เราช่วยตรวจสอบค่ะ',
    ],
    ko: [
      '확인 결과 이 이메일과 연결된 구매 내역, 결제 또는 구독이 없습니다. 따라서 활성화된 항목이 없으며 취소하실 내용도 없습니다.',
      '주문과 관련된 이메일을 받으셨다면 완료되지 않은 등록에 대한 자동 알림 메시지입니다.',
      '카드 명세서에서 당사 결제 내역이 확인되신다면 구매 시 사용하신 이메일 주소를 회신해 주세요.',
    ],
    de: [
      'Wir haben nachgesehen: Mit dieser E-Mail-Adresse ist kein Kauf, keine Abbuchung und kein Abonnement verbunden. Es ist also nichts aktiv und es muss nichts gekündigt werden.',
      'Falls du eine Nachricht von uns zu einer Bestellung erhalten hast, war das eine automatische Erinnerung an eine nicht abgeschlossene Anmeldung.',
      'Solltest du auf deinem Kontoauszug eine Abbuchung von uns sehen, antworte uns einfach mit der beim Kauf verwendeten E-Mail-Adresse.',
    ],
  },
  REM: {
    hi: [
      'हमें लिखने के लिए धन्यवाद। आपको जो संदेश मिला है, वह EDUCLY में शुरू किए गए लेकिन अधूरे रह गए पंजीकरण का एक स्वचालित रिमाइंडर है।',
      'हमने जाँच की है और इस ईमेल से जुड़ी कोई खरीदारी या शुल्क नहीं है, इसलिए आपको कुछ भी करने की ज़रूरत नहीं है।',
      'EDUCLY कृत्रिम बुद्धिमत्ता (AI) सीखने का एक ऑनलाइन कोर्स है, जो एक सशुल्क मासिक सदस्यता पर काम करता है और अपने आप नवीनीकृत होता है। कीमत और भुगतान के तरीके पुष्टि करने से पहले भुगतान पृष्ठ पर दिखाई देते हैं।',
    ],
    it: [
      'Grazie per averci scritto. Il messaggio che hai ricevuto è un promemoria automatico relativo a una registrazione su EDUCLY iniziata ma non completata.',
      'Abbiamo verificato e non risulta alcun acquisto né addebito con questa email, quindi non devi fare nulla.',
      'EDUCLY è un corso online per imparare a usare l’Intelligenza Artificiale, con un abbonamento mensile a pagamento che si rinnova automaticamente. Il prezzo e i metodi di pagamento sono mostrati nella pagina di pagamento prima della conferma.',
    ],
    ja: [
      'ご連絡ありがとうございます。お受け取りになったメールは、途中で完了していないEDUCLYのご登録に関する自動リマインダーです。',
      '確認したところ、こちらのメールアドレスでの購入や請求は一切ございませんので、特にお手続きいただく必要はありません。',
      'EDUCLYは人工知能（AI）の使い方を学ぶオンラインコースで、自動更新される有料の月額サブスクリプションです。料金とお支払い方法は、確定前にお支払いページに表示されます。',
    ],
    pl: [
      'Dziękujemy za wiadomość. Otrzymany e-mail to automatyczne przypomnienie o rejestracji w EDUCLY, która została rozpoczęta, ale nie została ukończona.',
      'Sprawdziliśmy i na tym adresie e-mail nie ma żadnego zakupu ani opłaty, więc nie musisz nic robić.',
      'EDUCLY to kurs online do nauki korzystania ze sztucznej inteligencji, działający w formie płatnej miesięcznej subskrypcji, która odnawia się automatycznie. Cena i metody płatności są widoczne na stronie płatności przed potwierdzeniem.',
    ],
    th: [
      'ขอบคุณที่เขียนถึงเราค่ะ ข้อความที่คุณได้รับเป็นการแจ้งเตือนอัตโนมัติเกี่ยวกับการลงทะเบียน EDUCLY ที่เริ่มต้นไว้แต่ยังไม่เสร็จสมบูรณ์ค่ะ',
      'เราได้ตรวจสอบแล้ว ไม่มีรายการสั่งซื้อหรือการเรียกเก็บเงินในอีเมลนี้ คุณจึงไม่ต้องดำเนินการใดๆ ค่ะ',
      'EDUCLY เป็นคอร์สออนไลน์สำหรับเรียนรู้การใช้งานปัญญาประดิษฐ์ (AI) แบบสมัครสมาชิกรายเดือนที่มีค่าใช้จ่ายและต่ออายุอัตโนมัติ ราคาและวิธีชำระเงินจะแสดงที่หน้าชำระเงินก่อนที่คุณจะยืนยันค่ะ',
    ],
    ko: [
      '문의해 주셔서 감사합니다. 받으신 메일은 시작되었지만 완료되지 않은 EDUCLY 등록에 대한 자동 알림입니다.',
      '확인 결과 이 이메일로 진행된 구매나 결제가 없으므로 따로 하실 일은 없습니다.',
      'EDUCLY는 인공지능(AI) 활용법을 배우는 온라인 강좌로, 자동 갱신되는 유료 월간 구독 서비스입니다. 가격과 결제 수단은 확정 전 결제 페이지에서 확인하실 수 있습니다.',
    ],
    de: [
      'Vielen Dank für deine Nachricht. Die E-Mail, die du erhalten hast, ist eine automatische Erinnerung an eine begonnene, aber nicht abgeschlossene Anmeldung bei EDUCLY.',
      'Wir haben nachgesehen: Mit dieser E-Mail-Adresse gibt es keinen Kauf und keine Abbuchung, du musst also nichts tun.',
      'EDUCLY ist ein Online-Kurs zum Erlernen von Künstlicher Intelligenz mit einem kostenpflichtigen monatlichen Abonnement, das sich automatisch verlängert. Der Preis und die Zahlungsmethoden werden vor der Bestätigung auf der Zahlungsseite angezeigt.',
    ],
  },
  ABOUT: {
    hi: [
      'हमें आपको जानकारी देने में खुशी है: EDUCLY कृत्रिम बुद्धिमत्ता (AI) का उपयोग सीखने का एक ऑनलाइन कोर्स है, जिसमें शुरुआती लोगों के लिए भी आसान, व्यावहारिक और चरण-दर-चरण पाठ हैं। इसे फोन या कंप्यूटर के ब्राउज़र से इस्तेमाल किया जाता है; ऐप स्टोर से कुछ भी डाउनलोड करने की ज़रूरत नहीं है।',
      'यह एक सशुल्क मासिक सदस्यता है जो अपने आप नवीनीकृत होती है। कीमत और भुगतान के तरीके पुष्टि करने से पहले भुगतान पृष्ठ पर दिखाए जाते हैं। यह कोई नौकरी या आय का स्रोत नहीं है।',
      'यदि आपका कोई विशेष प्रश्न है, तो हमें बताएं और हमें आपकी मदद करने में खुशी होगी।',
    ],
    it: [
      'Con piacere ti spieghiamo: EDUCLY è un corso online per imparare a usare l’Intelligenza Artificiale, con lezioni pratiche passo dopo passo, adatto anche a chi parte da zero. Si utilizza dal browser del telefono o del computer; non c’è nulla da scaricare dagli store.',
      'È un abbonamento mensile a pagamento che si rinnova automaticamente. Il prezzo e i metodi di pagamento sono mostrati nella pagina di pagamento prima di confermare. Non è un lavoro né una fonte di reddito.',
      'Se hai una domanda specifica, scrivicela pure e saremo felici di aiutarti.',
    ],
    ja: [
      'ご案内いたします。EDUCLYは、初めての方でもステップごとに実践的に人工知能（AI）の使い方を学べるオンラインコースです。スマートフォンやパソコンのブラウザから利用するため、アプリストアからのダウンロードは不要です。',
      '自動更新される有料の月額サブスクリプションです。料金とお支払い方法は、確定前にお支払いページでご確認いただけます。求人ではなく、収入源でもありません。',
      '具体的なご質問があれば、どうぞお知らせください。喜んでご案内いたします。',
    ],
    pl: [
      'Chętnie wyjaśnimy: EDUCLY to kurs online do nauki korzystania ze sztucznej inteligencji, z praktycznymi lekcjami krok po kroku, odpowiedni również dla osób początkujących. Korzysta się z niego przez przeglądarkę w telefonie lub komputerze — nic nie trzeba pobierać ze sklepów z aplikacjami.',
      'Jest to płatna miesięczna subskrypcja, która odnawia się automatycznie. Cena i metody płatności są widoczne na stronie płatności przed potwierdzeniem. To nie jest praca ani źródło dochodu.',
      'Jeśli masz konkretne pytanie, napisz do nas, a chętnie pomożemy.',
    ],
    th: [
      'ยินดีให้ข้อมูลเพิ่มเติมค่ะ EDUCLY เป็นคอร์สออนไลน์สำหรับเรียนรู้การใช้ปัญญาประดิษฐ์ (AI) ด้วยบทเรียนเชิงปฏิบัติทีละขั้นตอน เหมาะสำหรับผู้เริ่มต้นด้วย ใช้งานผ่านเบราว์เซอร์บนมือถือหรือคอมพิวเตอร์ ไม่ต้องดาวน์โหลดแอปจากสโตร์ค่ะ',
      'เป็นการสมัครสมาชิกรายเดือนที่มีค่าใช้จ่ายและต่ออายุอัตโนมัติ ราคาและวิธีชำระเงินจะแสดงที่หน้าชำระเงินก่อนยืนยัน ไม่ใช่งานประจำและไม่ใช่แหล่งสร้างรายได้ค่ะ',
      'หากคุณมีคำถามเฉพาะเจาะจง สามารถแจ้งเราได้เลย ยินดีช่วยเหลือค่ะ',
    ],
    ko: [
      '안내해 드리겠습니다. EDUCLY는 초보자도 단계별 실습으로 인공지능(AI) 활용법을 배울 수 있는 온라인 강좌입니다. 휴대폰이나 컴퓨터의 브라우저에서 이용하며 앱 스토어에서 따로 다운로드할 필요가 없습니다.',
      '자동으로 갱신되는 유료 월간 구독 서비스입니다. 가격과 결제 수단은 확정 전 결제 페이지에서 확인하실 수 있습니다. 구인이나 수익 창출 수단이 아닙니다.',
      '구체적으로 궁금한 점이 있으시면 알려주세요. 기꺼이 도와드리겠습니다.',
    ],
    de: [
      'Gerne erzählen wir dir mehr: EDUCLY ist ein Online-Kurs, mit dem du Schritt für Schritt praktisch lernst, Künstliche Intelligenz zu nutzen – auch ohne Vorkenntnisse. Die Nutzung erfolgt direkt im Browser am Handy oder Computer; aus den App-Stores muss nichts heruntergeladen werden.',
      'Es handelt sich um ein kostenpflichtiges monatliches Abonnement, das sich automatisch verlängert. Der Preis und die Zahlungsmethoden werden vor der Bestätigung auf der Zahlungsseite angezeigt. Es ist kein Job und keine Einkommensquelle.',
      'Wenn du eine bestimmte Frage hast, schreib sie uns gerne – wir helfen dir weiter.',
    ],
  },
  APP: {
    hi: [
      'EDUCLY App Store या Google Play पर उपलब्ध नहीं है: इसे बिना कुछ डाउनलोड किए फोन या कंप्यूटर के ब्राउज़र में उपयोग किया जाता है।',
      'यदि आपने पहले ही खरीदारी कर ली है, तो उसी ईमेल के साथ https://educly.app/auth पर जाएं। आप इस पेज को अपने फोन की स्क्रीन पर शॉर्टकट के रूप में सेव कर सकते हैं।',
    ],
    it: [
      'EDUCLY non si trova su App Store né su Google Play: si usa direttamente dal browser del telefono o del computer, senza scaricare nulla.',
      'Se hai già effettuato l’acquisto, accedi su https://educly.app/auth con la stessa email usata per comprare. Puoi salvare la pagina come collegamento rapido sulla schermata del telefono.',
    ],
    ja: [
      'EDUCLYはApp StoreやGoogle Playにはございません。アプリをダウンロードする必要はなく、スマートフォンやパソコンのブラウザからそのままご利用いただけます。',
      'すでにご購入済みの場合は、購入時と同じメールアドレスで https://educly.app/auth にログインしてください。スマートフォンのホーム画面にショートカットとして保存することもできます。',
    ],
    pl: [
      'EDUCLY nie jest dostępne w App Store ani w Google Play — korzysta się z niego w przeglądarce na telefonie lub komputerze, bez pobierania żadnej aplikacji.',
      'Jeśli masz już zakupiony dostęp, wejdź na https://educly.app/auth, używając tego samego adresu e-mail co przy zakupie. Możesz zapisać stronę jako skrót na ekranie telefonu.',
    ],
    th: [
      'EDUCLY ไม่มีใน App Store หรือ Google Play ค่ะ สามารถใช้งานผ่านเบราว์เซอร์บนมือถือหรือคอมพิวเตอร์ได้ทันทีโดยไม่ต้องดาวน์โหลดอะไรเลยค่ะ',
      'หากคุณได้สั่งซื้อแล้ว เข้าใช้งานได้ที่ https://educly.app/auth ด้วยอีเมลเดียวกับที่ใช้สั่งซื้อ และสามารถบันทึกหน้าเว็บไว้เป็นทางลัดบนหน้าจอมือถือได้ค่ะ',
    ],
    ko: [
      'EDUCLY는 App Store나 Google Play에 앱이 없으며, 별도 다운로드 없이 휴대폰이나 컴퓨터 브라우저에서 바로 이용하실 수 있습니다.',
      '이미 구매하신 경우 구매 시 사용한 이메일로 https://educly.app/auth 에 로그인해 주세요. 휴대폰 홈 화면에 바로가기로 저장해 두실 수도 있습니다.',
    ],
    de: [
      'EDUCLY gibt es nicht im App Store oder bei Google Play: Es wird direkt im Browser auf dem Handy oder Computer genutzt, ohne etwas herunterzuladen.',
      'Wenn du bereits gekauft hast, melde dich einfach unter https://educly.app/auth mit derselben E-Mail-Adresse an. Du kannst die Seite als Verknüpfung auf dem Startbildschirm deines Handys speichern.',
    ],
  },
  DURATION: {
    hi: [
      'मुख्य पाठ्यक्रम 28 दिनों का है, जिसमें प्रतिदिन लगभग 15 मिनट लगते हैं। कोई निश्चित समय-सारिणी नहीं है: आप अपनी गति से सीखते हैं, आपकी प्रगति सेव रहती है और आप पाठ दोबारा देख सकते हैं।',
      'कृपया ध्यान दें कि सदस्यता मासिक है और रद्द करने तक अपने आप नवीनीकृत होती रहती है, भले ही मुख्य पाठ्यक्रम 28 दिनों का हो।',
    ],
    it: [
      'Il percorso principale dura 28 giorni, con circa 15 minuti al giorno. Non ci sono orari fissi: procedi al tuo ritmo, i tuoi progressi restano salvati e puoi rivedere le lezioni quando vuoi.',
      'Tieni presente che l’abbonamento è mensile e si rinnova automaticamente finché non lo annulli, anche se il percorso principale dura 28 giorni.',
    ],
    ja: [
      'メインの学習パスは28日間で、1日あたり約15分の構成です。決まった時間割はなく、ご自身のペースで進められ、進捗は保存されるためレッスンを何度でも見直せます。',
      'なお、学習パスは28日間ですが、サブスクリプションは月額制で、解約されるまで自動更新されます。',
    ],
    pl: [
      'Główna ścieżka trwa 28 dni i zajmuje około 15 minut dziennie. Nie ma sztywnych godzin — uczysz się we własnym tempie, Twoje postępy są zapisywane i możesz wracać do lekcji.',
      'Pamiętaj, że subskrypcja jest miesięczna i odnawia się automatycznie do momentu jej anulowania, mimo że główna ścieżka trwa 28 dni.',
    ],
    th: [
      'เส้นทางการเรียนรู้หลักมีระยะเวลา 28 วัน ใช้เวลาประมาณวันละ 15 นาที ไม่มีตารางเวลาตายตัว คุณสามารถเรียนตามจังหวะของตัวเอง ระบบจะบันทึกความคืบหน้าไว้และสามารถย้อนกลับมาดูบทเรียนซ้ำได้ค่ะ',
      'โปรดทราบว่าการสมัครสมาชิกเป็นแบบรายเดือนและจะต่ออายุอัตโนมัติจนกว่าคุณจะยกเลิก แม้ว่าเส้นทางการเรียนรู้หลักจะยาว 28 วันก็ตามค่ะ',
    ],
    ko: [
      '메인 학습 과정은 28일 구성이며 하루 약 15분 정도 소요됩니다. 정해진 시간표 없이 원하는 속도로 학습하실 수 있고, 진행 상황이 저장되어 강의를 다시 보실 수도 있습니다.',
      '참고로 학습 과정은 28일이지만, 구독은 월간 자동 갱신 방식이며 취소하시기 전까지 매달 자동으로 갱신됩니다.',
    ],
    de: [
      'Der Hauptlernpfad dauert 28 Tage mit etwa 15 Minuten pro Tag. Es gibt keine festen Zeiten: Du lernst in deinem eigenen Tempo, dein Fortschritt wird gespeichert und du kannst die Lektionen jederzeit erneut ansehen.',
      'Bitte beachte, dass das Abonnement monatlich läuft und sich automatisch verlängert, bis du es kündigst – auch wenn der Lernpfad 28 Tage umfasst.',
    ],
  },
  CERT: {
    hi: [
      'हाँ, कोर्स पूरा करने पर आपको अपना प्रमाणपत्र मिलता है। आप इसे प्लेटफॉर्म के अंदर "Certificates" टैब में पा सकते हैं।',
      'प्रमाणपत्र पर वही नाम दिखाई देता है जो Settings में आपकी प्रोफ़ाइल में दर्ज है।',
    ],
    it: [
      'Sì, al completamento ottieni il tuo certificato. Lo trovi all’interno della piattaforma, nella scheda "Certificati".',
      'Il nome che appare sul certificato è quello impostato nel tuo profilo, nelle Impostazioni.',
    ],
    ja: [
      'はい、コースを修了すると修了証を取得できます。プラットフォーム内の「Certificates（修了証）」タブからご確認いただけます。',
      '修了証に表示されるお名前は、設定（Settings）内のプロフィールに登録されているものです。',
    ],
    pl: [
      'Tak, po ukończeniu otrzymujesz swój certyfikat. Znajdziesz go na platformie w zakładce „Certyfikaty”.',
      'Imię i nazwisko widoczne na certyfikacie pochodzi z Twojego profilu w Ustawieniach.',
    ],
    th: [
      'ใช่ค่ะ เมื่อเรียนจบคุณจะได้รับใบประกาศนียบัตร สามารถดูได้ภายในแพลตฟอร์มที่แท็บ "Certificates" ค่ะ',
      'ชื่อที่แสดงบนใบประกาศนียบัตรจะตรงกับชื่อในโปรไฟล์ของคุณในหน้าการตั้งค่า (Settings) ค่ะ',
    ],
    ko: [
      '네, 과정을 완료하시면 수료증을 받으실 수 있습니다. 플랫폼 내 "Certificates" 탭에서 확인하실 수 있습니다.',
      '수료증에 표시되는 이름은 설정(Settings)의 프로필에 등록된 이름입니다.',
    ],
    de: [
      'Ja, nach dem Abschluss erhältst du dein Zertifikat. Du findest es auf der Plattform im Reiter „Zertifikate“.',
      'Der Name auf dem Zertifikat entspricht dem Namen in deinem Profil unter den Einstellungen.',
    ],
  },
  LIVE: {
    hi: ['कोई लाइव क्लास या निश्चित समय नहीं है: पाठ प्लेटफॉर्म के अंदर उपलब्ध हैं और आप उन्हें जब चाहें, अपनी गति से कर सकते हैं। आप उन्हें दोबारा देख सकते हैं और आपकी प्रगति सेव रहती है।'],
    it: ['Non ci sono lezioni dal vivo né orari fissi: le lezioni sono già disponibili nella piattaforma e le segui quando preferisci, al tuo ritmo. Puoi rivederle e i tuoi progressi restano salvati.'],
    ja: ['ライブ授業や決まった時間割はありません。レッスンはプラットフォーム内に用意されており、お好きな時間に自分のペースで受講できます。何度でも見直せて、進捗も保存されます。'],
    pl: ['Nie ma zajęć na żywo ani stałych godzin — lekcje są dostępne na platformie i przerabiasz je wtedy, kiedy chcesz, we własnym tempie. Możesz do nich wracać, a Twoje postępy są zapisywane.'],
    th: ['ไม่มีคลาสเรียนสดและไม่มีเวลาเรียนตายตัวค่ะ บทเรียนทั้งหมดอยู่ในแพลตฟอร์ม คุณสามารถเรียนเมื่อไหร่ก็ได้ตามจังหวะของตัวเอง กลับมาดูซ้ำได้ และระบบจะบันทึกความคืบหน้าไว้ให้ค่ะ'],
    ko: ['실시간 라이브 수업이나 정해진 시간표는 없습니다. 모든 강의가 플랫폼 내에 준비되어 있어 원하실 때 편한 속도로 수강하실 수 있으며, 다시 보기가 가능하고 진행 상황도 저장됩니다.'],
    de: ['Es gibt keine Live-Kurse und keine festen Zeiten: Die Lektionen befinden sich auf der Plattform und du kannst sie jederzeit in deinem eigenen Tempo absolvieren. Du kannst sie erneut ansehen und dein Fortschritt wird gespeichert.'],
  },
  LANGS: {
    hi: ['प्लेटफॉर्म कई भाषाओं में उपलब्ध है, जिनमें अंग्रेज़ी, स्पेनिश, फ्रेंच, पुर्तगाली और जर्मन शामिल हैं। आप प्लेटफॉर्म के अंदर सेटिंग्स में जाकर भाषा बदल सकते हैं।'],
    it: ['La piattaforma è disponibile in diverse lingue, tra cui italiano, inglese, spagnolo, francese, portoghese e tedesco. Puoi cambiare la lingua direttamente dentro la piattaforma, nelle impostazioni.'],
    ja: ['プラットフォームは複数言語に対応しています。プラットフォーム内の設定（Settings）からいつでも言語を切り替えられます。'],
    pl: ['Platforma jest dostępna w kilku językach. Język możesz zmienić w dowolnym momencie wewnątrz platformy, w ustawieniach.'],
    th: ['แพลตฟอร์มรองรับหลายภาษาค่ะ คุณสามารถเปลี่ยนภาษาได้ภายในแพลตฟอร์มที่เมนูการตั้งค่า (Settings) ค่ะ'],
    ko: ['플랫폼은 여러 언어를 지원합니다. 플랫폼 내 설정(Settings) 메뉴에서 원하시는 언어로 변경하실 수 있습니다.'],
    de: ['Die Plattform ist in mehreren Sprachen verfügbar, darunter Deutsch, Englisch, Spanisch, Französisch und Portugiesisch. Du kannst die Sprache direkt auf der Plattform in den Einstellungen ändern.'],
  },
  PRICE: {
    hi: [
      'प्लान की कीमत और भुगतान के तरीके किसी भी चीज़ की पुष्टि करने से पहले भुगतान पृष्ठ पर दिखाए जाते हैं, ताकि आप उन्हें आराम से देख सकें।',
      'EDUCLY कृत्रिम बुद्धिमत्ता (AI) सीखने का एक ऑनलाइन कोर्स है, जिसकी मासिक सदस्यता रद्द करने तक अपने आप नवीनीकृत होती रहती है।',
    ],
    it: [
      'Il prezzo del piano e i metodi di pagamento sono mostrati nella pagina di pagamento prima di confermare qualsiasi cosa, così puoi consultarli con calma.',
      'EDUCLY è un corso online per imparare a usare l’Intelligenza Artificiale, con un abbonamento mensile che si rinnova automaticamente finché non lo annulli.',
    ],
    ja: [
      'プランの料金とお支払い方法は、確定前にお支払いページに表示されますので、落ち着いてご確認いただけます。',
      'EDUCLYは人工知能（AI）の使い方を学ぶオンラインコースで、解約されるまで自動更新される月額サブスクリプションです。',
    ],
    pl: [
      'Cena planu oraz dostępne metody płatności są widoczne na stronie płatności przed jakimkolwiek potwierdzeniem, dzięki czemu możesz wszystko spokojnie sprawdzić.',
      'EDUCLY to kurs online do nauki korzystania ze sztucznej inteligencji, z miesięczną subskrypcją, która odnawia się automatycznie aż do anulowania.',
    ],
    th: [
      'ราคาของแพ็กเกจและวิธีการชำระเงินจะแสดงที่หน้าชำระเงินก่อนที่คุณจะยืนยันใดๆ เพื่อให้คุณตรวจสอบได้อย่างสบายใจค่ะ',
      'EDUCLY เป็นคอร์สออนไลน์สำหรับเรียนรู้การใช้ปัญญาประดิษฐ์ (AI) แบบสมัครสมาชิกรายเดือนที่จะต่ออายุอัตโนมัติจนกว่าคุณจะยกเลิกค่ะ',
    ],
    ko: [
      '플랜 가격과 결제 수단은 확정하시기 전에 결제 페이지에 표시되므로 차분히 확인하실 수 있습니다.',
      'EDUCLY는 인공지능(AI) 활용법을 배우는 온라인 강좌이며, 취소하시기 전까지 자동으로 갱신되는 월간 구독 서비스입니다.',
    ],
    de: [
      'Der Preis des Plans und die verfügbaren Zahlungsmethoden werden dir auf der Zahlungsseite angezeigt, bevor du etwas bestätigst – so kannst du alles in Ruhe prüfen.',
      'EDUCLY ist ein Online-Kurs zum Erlernen von Künstlicher Intelligenz mit einem monatlichen Abonnement, das sich automatisch verlängert, bis du es kündigst.',
    ],
  },
  COUNTRY: {
    hi: ['हाँ: EDUCLY 100% ऑनलाइन है और किसी भी देश में फोन या कंप्यूटर के ब्राउज़र से काम करता है। इसमें कोई भौतिक डिलीवरी नहीं होती।'],
    it: ['Sì: EDUCLY è 100% online e funziona in qualsiasi paese, dal browser del telefono o del computer. Non c’è alcuna spedizione fisica.'],
    ja: ['はい、EDUCLYは100%オンラインで、スマートフォンやパソコンのブラウザからどの国でもご利用いただけます。郵送物などはありません。'],
    pl: ['Tak: EDUCLY działa w 100% online w każdym kraju, przez przeglądarkę na telefonie lub komputerze. Nie ma żadnych wysyłek fizycznych.'],
    th: ['ใช่ค่ะ EDUCLY เป็นระบบออนไลน์ 100% ใช้งานได้ในทุกประเทศผ่านเบราว์เซอร์บนมือถือหรือคอมพิวเตอร์ ไม่มีการจัดส่งสินค้าทางไปรษณีย์ค่ะ'],
    ko: ['네, EDUCLY는 100% 온라인으로 제공되며 어느 나라에서나 휴대폰이나 컴퓨터 브라우저로 이용하실 수 있습니다. 실물 배송은 없습니다.'],
    de: ['Ja: EDUCLY ist zu 100 % online und funktioniert in jedem Land direkt im Browser auf dem Handy oder Computer. Es gibt keinen physischen Versand.'],
  },
  N10: {
    hi: [
      'आपके उत्तर और अपनी बात बताने के लिए धन्यवाद।',
      'स्पष्ट रूप से बताने के लिए: EDUCLY मुफ़्त नहीं है। यह कृत्रिम बुद्धिमत्ता (AI) सीखने का एक कोर्स है, जिसमें एक सशुल्क मासिक सदस्यता होती है जो हर महीने अपने आप नवीनीकृत होती है।',
    ],
    it: [
      'Grazie per la tua risposta e per avercelo detto.',
      'Per la massima chiarezza: EDUCLY non è gratuito. È un corso per imparare a usare l’Intelligenza Artificiale, con un abbonamento mensile a pagamento che si rinnova automaticamente ogni mese.',
    ],
    ja: [
      'ご返信いただき、率直なお気持ちをお伝えくださりありがとうございます。',
      '明確にお伝えいたしますと、EDUCLYは無料ではありません。人工知能（AI）の使い方を学ぶコースで、毎月自動更新される有料の月額サブスクリプションです。',
    ],
    pl: [
      'Dziękujemy za odpowiedź i za szczerą informację.',
      'Żeby wszystko było jasne: EDUCLY nie jest darmowe. To kurs nauki korzystania ze sztucznej inteligencji z płatną miesięczną subskrypcją, która odnawia się automatycznie co miesiąc.',
    ],
    th: [
      'ขอบคุณที่ตอบกลับและแจ้งให้เราทราบค่ะ',
      'ขอชี้แจงให้ชัดเจนว่า EDUCLY ไม่ได้ให้บริการฟรีค่ะ เป็นคอร์สเรียนการใช้งานปัญญาประดิษฐ์ (AI) แบบสมัครสมาชิกรายเดือนที่มีค่าใช้จ่ายและต่ออายุอัตโนมัติทุกเดือนค่ะ',
    ],
    ko: [
      '회신해 주시고 의견을 알려주셔서 감사합니다.',
      '명확히 안내해 드리자면 EDUCLY는 무료가 아닙니다. 인공지능(AI) 활용법을 배우는 강좌이며, 매월 자동 갱신되는 유료 월간 구독 서비스입니다.',
    ],
    de: [
      'Vielen Dank für deine Antwort und deine Offenheit.',
      'Damit alles klar ist: EDUCLY ist nicht kostenlos. Es ist ein Kurs zum Erlernen von Künstlicher Intelligenz mit einem kostenpflichtigen monatlichen Abonnement, das sich jeden Monat automatisch verlängert.',
    ],
  },
  PAY: {
    hi: [
      'आपके संदेश और EDUCLY में आपकी रुचि के लिए धन्यवाद। हमें यह बताने में खुशी है कि भुगतान कैसे काम करता है।',
      `भुगतान सीधे हमारी वेबसाइट पर किया जाता है, और पुष्टि करने से पहले कीमत तथा उपलब्ध भुगतान के तरीके दिखाए जाते हैं। आप उन्हें यहाँ देख सकते हैं:\n\n${START_LINK.hi}`,
      'कृपया ध्यान दें कि यह एक मासिक सदस्यता है जो रद्द करने तक अपने आप नवीनीकृत होती है। भुगतान पूरा होने के बाद, आपको ब्राउज़र से लॉग इन करने के लिए ईमेल पर एक्सेस लिंक मिल जाएगा।',
    ],
    it: [
      'Grazie per il tuo messaggio e per il tuo interesse verso EDUCLY. Ti spieghiamo volentieri come funziona il pagamento.',
      `Il pagamento avviene direttamente sul nostro sito e il prezzo insieme ai metodi di pagamento disponibili sono mostrati prima della conferma. Puoi consultarli qui:\n\n${START_LINK.it}`,
      'Tieni presente che si tratta di un abbonamento mensile che si rinnova automaticamente finché non lo annulli. Una volta completato il pagamento, riceverai il link di accesso via email per entrare dal browser.',
    ],
    ja: [
      'ご連絡およびEDUCLYへのご関心ありがとうございます。お支払いの流れをご案内いたします。',
      `お支払いは当社ウェブサイト上で直接行われ、確定前に料金とご利用可能なお支払い方法が表示されます。こちらからご確認いただけます：\n\n${START_LINK.ja}`,
      'なお、解約されるまで自動更新される月額サブスクリプションとなります。お支払いが完了すると、ブラウザからログインするためのアクセスリンクがメールで届きます。',
    ],
    pl: [
      'Dziękujemy za wiadomość i zainteresowanie EDUCLY. Chętnie wyjaśnimy, jak działa płatność.',
      `Płatność odbywa się bezpośrednio na naszej stronie, a cena oraz dostępne metody płatności są widoczne przed potwierdzeniem. Możesz je sprawdzić tutaj:\n\n${START_LINK.pl}`,
      'Pamiętaj, że jest to miesięczna subskrypcja, która odnawia się automatycznie do momentu jej anulowania. Po dokonaniu płatności otrzymasz e-mailem link dostępowy do logowania w przeglądarce.',
    ],
    th: [
      'ขอบคุณสำหรับข้อความและความสนใจใน EDUCLY ค่ะ เรายินดีอธิบายขั้นตอนการชำระเงินให้ทราบค่ะ',
      `การชำระเงินทำได้โดยตรงบนเว็บไซต์ของเรา โดยจะแสดงราคาและวิธีการชำระเงินที่รองรับก่อนที่คุณจะยืนยัน สามารถตรวจสอบได้ที่นี่ค่ะ:\n\n${START_LINK.th}`,
      'โปรดทราบว่าเป็นการสมัครสมาชิกรายเดือนที่จะต่ออายุอัตโนมัติจนกว่าคุณจะยกเลิก เมื่อชำระเงินเรียบร้อยแล้ว คุณจะได้รับลิงก์เข้าใช้งานทางอีเมลเพื่อเข้าสู่ระบบผ่านเบราว์เซอร์ค่ะ',
    ],
    ko: [
      '메시지와 EDUCLY에 대한 관심에 감사드립니다. 결제 방법을 기꺼이 안내해 드리겠습니다.',
      `결제는 웹사이트에서 직접 진행되며, 확정 전에 가격과 이용 가능한 결제 수단이 표시됩니다. 여기에서 확인하실 수 있습니다:\n\n${START_LINK.ko}`,
      '취소하시기 전까지 자동 갱신되는 월간 구독 서비스인 점 참고해 주세요. 결제가 완료되면 브라우저에서 로그인할 수 있는 접속 링크가 이메일로 발송됩니다.',
    ],
    de: [
      'Vielen Dank für deine Nachricht und dein Interesse an EDUCLY. Wir erklären dir gerne, wie die Zahlung funktioniert.',
      `Die Zahlung erfolgt direkt auf unserer Website; der Preis und die verfügbaren Zahlungsmethoden werden angezeigt, bevor du bestätigst. Du kannst sie dir hier ansehen:\n\n${START_LINK.de}`,
      'Bitte beachte, dass es sich um ein monatliches Abonnement handelt, das sich automatisch verlängert, bis du es kündigst. Nach Abschluss der Zahlung erhältst du den Zugangslink per E-Mail, um dich im Browser anzumelden.',
    ],
  },
  VUL: {
    hi: [
      'हमें लिखने और अपनी स्थिति बताने के लिए धन्यवाद। हम समझते हैं और नहीं चाहते कि आप किसी भी तरह का दबाव महसूस करें।',
      'स्पष्ट रूप से बताने के लिए: EDUCLY कृत्रिम बुद्धिमत्ता (AI) सीखने का एक सशुल्क कोर्स है, जिसकी मासिक सदस्यता अपने आप नवीनीकृत होती है। यह कोई नौकरी नहीं है, इसमें कोई भर्ती नहीं है, यह आय का स्रोत नहीं है और यह छात्रों को भुगतान नहीं करता है।',
      'यदि अभी सही समय नहीं है, तो आराम से सोचें और अपनी ज़रूरतों को प्राथमिकता दें। कोई जल्दबाज़ी नहीं है।',
    ],
    it: [
      'Grazie per averci scritto e per averci raccontato la tua situazione. La comprendiamo e non vogliamo che tu senta alcuna pressione.',
      'Per la massima chiarezza: EDUCLY è un corso a pagamento per imparare a usare l’Intelligenza Artificiale, con un abbonamento mensile che si rinnova automaticamente. Non è un lavoro, non ha posizioni aperte, non è una fonte di reddito e non paga gli studenti.',
      'Se questo non è un buon momento, prenditi il tempo per riflettere con calma e dare priorità alle tue esigenze. Non c’è alcuna fretta.',
    ],
    ja: [
      'ご連絡いただき、ご状況をお話しくださりありがとうございます。お気持ちはよく理解しておりますし、ご無理をしていただきたいとは考えておりません。',
      '明確にお伝えいたしますと、EDUCLYは人工知能（AI）の使い方を学ぶ有料のオンラインコースで、自動更新される月額サブスクリプションです。求人ではなく、募集枠もなく、収入源でもなく、受講生に報酬を支払うものではありません。',
      '今が適切なタイミングでない場合は、ご自身の生活や必要なことを最優先に、落ち着いてご検討ください。お急ぎいただく必要はありません。',
    ],
    pl: [
      'Dziękujemy za wiadomość i za podzielenie się swoją sytuacją. Rozumiemy ją i nie chcemy, abyś czuł jakąkolwiek presję.',
      'Chcemy postawić sprawę jasno: EDUCLY to płatny kurs nauki korzystania ze sztucznej inteligencji z miesięczną subskrypcją odnawiającą się automatycznie. To nie jest praca, nie ma wakatów, nie jest to źródło dochodu i nie płacimy uczestnikom.',
      'Jeśli to nie jest dobry moment, warto spokojnie to przemyśleć i postawić na pierwszym miejscu swoje najważniejsze potrzeby. Nie ma żadnego pośpiechu.',
    ],
    th: [
      'ขอบคุณที่เขียนมาเล่าสถานการณ์ของคุณให้เราฟังค่ะ เราเข้าใจดีและไม่ต้องการให้คุณรู้สึกกดดันแต่อย่างใดค่ะ',
      'ขอชี้แจงให้ชัดเจนว่า EDUCLY เป็นคอร์สเรียนแบบมีค่าใช้จ่ายเพื่อเรียนรู้การใช้ปัญญาประดิษฐ์ (AI) ด้วยระบบสมาชิกรายเดือนที่ต่ออายุอัตโนมัติ ไม่ใช่งานประจำ ไม่มีตำแหน่งงานว่าง ไม่ใช่แหล่งสร้างรายได้ และไม่ได้จ่ายเงินให้ผู้เรียนค่ะ',
      'หากตอนนี้ยังไม่ใช่เวลาที่เหมาะสม แนะนำให้ค่อยๆ พิจารณาและให้ความสำคัญกับสิ่งที่จำเป็นสำหรับคุณก่อนได้เลยค่ะ ไม่ต้องรีบร้อนนะคะ',
    ],
    ko: [
      '연락 주시고 상황을 말씀해 주셔서 감사합니다. 충분히 이해하며, 어떠한 부담도 느끼지 않으시길 바랍니다.',
      '분명히 안내해 드리자면 EDUCLY는 인공지능(AI) 활용법을 배우는 유료 강좌이며 자동 갱신되는 월간 구독 서비스입니다. 구인이나 채용이 아니며 수익 창출 수단도 아니고 수강생에게 비용을 지급하지 않습니다.',
      '지금이 적절한 시기가 아니라면 차분히 생각해 보시고 현재 가장 필요한 일에 우선순위를 두시기 바랍니다. 전혀 서두르실 필요 없습니다.',
    ],
    de: [
      'Vielen Dank, dass du uns geschrieben und von deiner Situation erzählt hast. Wir verstehen das und möchten nicht, dass du dich unter Druck gesetzt fühlst.',
      'Damit alles klar ist: EDUCLY ist ein kostenpflichtiger Kurs zum Erlernen von Künstlicher Intelligenz mit einem monatlichen Abonnement, das sich automatisch verlängert. Es ist kein Job, hat keine offenen Stellen, ist keine Einkommensquelle und bezahlt keine Teilnehmer.',
      'Wenn jetzt kein guter Zeitpunkt ist, lohnt es sich, in Ruhe darüber nachzudenken und deinen Bedürfnissen Vorrang zu geben. Es besteht keinerlei Eile.',
    ],
  },
  JOB: {
    hi: [
      'हमें लिखने के लिए धन्यवाद। हम पूरी स्पष्टता के साथ बताना चाहते हैं ताकि कोई भ्रम न रहे:',
      'EDUCLY कोई नौकरी नहीं है, इसमें कोई भर्ती नहीं है, यह आय का स्रोत नहीं है और यह अपने छात्रों को भुगतान नहीं करता है। यह कृत्रिम बुद्धिमत्ता (AI) सीखने का एक सशुल्क कोर्स है, जिसकी मासिक सदस्यता अपने आप नवीनीकृत होती है।',
      'विज्ञापनों में दिखाए गए उदाहरण परिणाम की गारंटी नहीं हैं। यदि आप नौकरी या आय की तलाश में हैं, तो कोई भी निर्णय लेने से पहले शांति से सोचने की सलाह देते हैं।',
    ],
    it: [
      'Grazie per averci scritto. Vogliamo essere molto chiari affinché non ci siano malintesi:',
      'EDUCLY non è un lavoro, non ha posizioni aperte, non è una fonte di reddito e non paga gli studenti. È un corso a pagamento per imparare a usare l’Intelligenza Artificiale, con un abbonamento mensile che si rinnova automaticamente.',
      'Gli esempi mostrati negli annunci non rappresentano una garanzia di risultato. Se stai cercando un lavoro o un’entrata economica, ti consigliamo di riflettere con calma prima di prendere qualsiasi decisione.',
    ],
    ja: [
      'ご連絡ありがとうございます。誤解のないよう明確にお伝えいたします。',
      'EDUCLYは求人ではなく、採用枠もなく、収入源でもなく、受講生に報酬をお支払いするものではありません。自動更新される月額サブスクリプション制の、人工知能（AI）を学ぶ有料コースです。',
      '広告内の事例は成果を保証するものではありません。お仕事や収入をお探しの場合は、決定される前に落ち着いてご検討いただくことをおすすめします。',
    ],
    pl: [
      'Dziękujemy za wiadomość. Chcemy być całkowicie szczerzy, aby nie było żadnych nieporozumień:',
      'EDUCLY nie jest pracą, nie ma wolnych stanowisk, nie jest źródłem dochodu i nie płaci uczestnikom. To płatny kurs nauki korzystania ze sztucznej inteligencji z miesięczną subskrypcją, która odnawia się automatycznie.',
      'Przykłady z reklam nie stanowią gwarancji wyników. Jeśli szukasz pracy lub źródła dochodu, zalecamy spokojne przemyślenie przed podjęciem jakiejkolwiek decyzji.',
    ],
    th: [
      'ขอบคุณที่เขียนถึงเราค่ะ เราขอชี้แจงอย่างชัดเจนเพื่อไม่ให้เกิดความเข้าใจผิดนะคะ',
      'EDUCLY ไม่ใช่งานประจำ ไม่มีตำแหน่งงานว่าง ไม่ใช่แหล่งสร้างรายได้ และไม่ได้จ่ายเงินให้ผู้เรียนค่ะ เป็นคอร์สเรียนแบบมีค่าใช้จ่ายเพื่อเรียนรู้การใช้ปัญญาประดิษฐ์ (AI) แบบสมาชิกรายเดือนที่ต่ออายุอัตโนมัติค่ะ',
      'ตัวอย่างในโฆษณาไม่ใช่การรับประกันผลลัพธ์ หากคุณกำลังมองหางานหรือรายได้ แนะนำให้พิจารณาอย่างรอบคอบก่อนตัดสินใจนะคะ',
    ],
    ko: [
      '문의해 주셔서 감사합니다. 오해가 없도록 명확히 안내해 드리고자 합니다.',
      'EDUCLY는 구인이나 채용이 아니며 수익 창출 수단도 아니고 수강생에게 비용을 지급하지 않습니다. 자동 갱신되는 월간 구독 방식의 인공지능(AI) 유료 학습 강좌입니다.',
      '광고에 나오는 예시는 결과를 보장하지 않습니다. 일자리나 수입을 찾고 계시다면 어떤 결정을 내리기 전에 차분히 생각해 보시길 권해드립니다.',
    ],
    de: [
      'Vielen Dank für deine Nachricht. Wir möchten ganz klar sein, damit es keine Missverständnisse gibt:',
      'EDUCLY ist kein Job, hat keine offenen Stellen, ist keine Einkommensquelle und bezahlt seine Teilnehmer nicht. Es ist ein kostenpflichtiger Kurs zum Erlernen von Künstlicher Intelligenz mit einem monatlichen Abonnement, das sich automatisch verlängert.',
      'Die Beispiele in den Werbeanzeigen sind keine Ergebnisgarantie. Wenn du auf der Suche nach einem Job oder Einkommen bist, empfehlen wir dir, in Ruhe nachzudenken, bevor du eine Entscheidung triffst.',
    ],
  },
  HELP: {
    hi: [
      'हमें लिखने के लिए धन्यवाद। हम आपकी सबसे बेहतर तरीके से मदद करना चाहते हैं।',
      'क्या आप थोड़ा और विस्तार से बता सकते हैं कि आपको क्या चाहिए या क्या हो रहा है? यदि आपको प्लेटफॉर्म पर कोई समस्या आ रही है, तो कृपया अपनी स्क्रीन का स्क्रीनशॉट या छोटा वीडियो भेजें ताकि हम देख सकें और आपका मार्गदर्शन कर सकें।',
    ],
    it: [
      'Grazie per averci scritto. Vogliamo aiutarti nel miglior modo possibile.',
      'Potresti raccontarci con un po’ più di dettaglio di cosa hai bisogno o cosa sta succedendo? Se hai un problema sulla piattaforma, inviaci uno screenshot o un breve video di ciò che vedi sullo schermo, così potremo controllare e guidarti.',
    ],
    ja: [
      'ご連絡ありがとうございます。できる限り丁寧にサポートいたします。',
      'ご用件や現在の状況をもう少し詳しくお知らせいただけますでしょうか？プラットフォーム上で問題が発生している場合は、画面のスクリーンショットまたは短い動画をお送りいただければ確認してご案内いたします。',
    ],
    pl: [
      'Dziękujemy za wiadomość. Chcemy pomóc Ci w najlepszy możliwy sposób.',
      'Czy możesz opisać nieco dokładniej, czego potrzebujesz lub co się dzieje? Jeśli masz problem na platformie, prześlij nam zrzut ekranu lub krótkie nagranie tego, co widzisz, abyśmy mogli to sprawdzić i Ci pomóc.',
    ],
    th: [
      'ขอบคุณที่เขียนถึงเราค่ะ เราอยากช่วยเหลือคุณอย่างดีที่สุดค่ะ',
      'รบกวนช่วยอธิบายรายละเอียดเพิ่มเติมได้ไหมคะว่าคุณต้องการอะไรหรือเกิดอะไรขึ้น? หากพบปัญหาในการใช้งานแพลตฟอร์ม สามารถส่งภาพหน้าจอหรือวิดีโอสั้นๆ ของสิ่งที่เห็นมาให้เราดูเพื่อช่วยแนะนำได้เลยค่ะ',
    ],
    ko: [
      '문의해 주셔서 감사합니다. 최선의 방법으로 도와드리고 싶습니다.',
      '무엇이 필요하시거나 어떤 상황이신지 조금 더 자세히 알려주실 수 있을까요? 플랫폼 이용 중 문제가 있으시다면 화면 스크린샷이나 짧은 영상을 보내주시면 확인 후 안내해 드리겠습니다.',
    ],
    de: [
      'Vielen Dank für deine Nachricht. Wir möchten dir bestmöglich helfen.',
      'Könntest du uns etwas genauer beschreiben, was du brauchst oder was passiert ist? Wenn du ein Problem auf der Plattform hast, schick uns gerne einen Screenshot oder ein kurzes Video von dem, was du auf deinem Bildschirm siehst, damit wir es prüfen und dir weiterhelfen können.',
    ],
  },
  LANG_PLATFORM: {
    hi: [
      'आप जब चाहें प्लेटफॉर्म की भाषा बदल सकते हैं: अपनी खरीदारी के ईमेल से https://educly.app/auth पर लॉग इन करें, फिर प्लेटफॉर्म के अंदर Settings खोलें और अपनी पसंदीदा भाषा चुनें।',
      'यदि आपको यह विकल्प नहीं मिलता है, तो कृपया अपनी मनचाही भाषा और स्क्रीनशॉट के साथ हमें उत्तर दें, हम आपकी मदद करेंगे।',
    ],
    it: [
      'Puoi cambiare la lingua della piattaforma quando vuoi: accedi su https://educly.app/auth con l’email del tuo acquisto e, dentro la piattaforma, apri le impostazioni e scegli la lingua che preferisci.',
      'Se non trovi l’opzione, rispondi a questa email indicando la lingua desiderata con uno screenshot di ciò che vedi e ti aiuteremo.',
    ],
    ja: [
      'プラットフォームの言語はいつでも変更できます。購入時のメールアドレスで https://educly.app/auth にログインし、プラットフォーム内の設定（Settings）からご希望の言語をお選びください。',
      '設定が見つからない場合は、ご希望の言語と現在の画面のスクリーンショットを添えてご返信ください。ご案内いたします。',
    ],
    pl: [
      'Język platformy możesz zmienić w dowolnym momencie: zaloguj się na https://educly.app/auth za pomocą adresu e-mail z zakupu, a następnie wejdź w ustawienia platformy i wybierz preferowany język.',
      'Jeśli nie możesz znaleźć tej opcji, odpowiedz nam, podając wybrany język oraz zrzut ekranu tego, co widzisz, a pomożemy Ci.',
    ],
    th: [
      'คุณสามารถเปลี่ยนภาษาของแพลตฟอร์มได้ตลอดเวลาค่ะ เพียงเข้าสู่ระบบที่ https://educly.app/auth ด้วยอีเมลที่ใช้สั่งซื้อ จากนั้นเปิดเมนูการตั้งค่า (Settings) ภายในแพลตฟอร์มแล้วเลือกภาษาที่ต้องการได้เลยค่ะ',
      'หากหาเมนูไม่พบ กรุณาตอบกลับพร้อมระบุภาษาที่ต้องการและแนบภาพหน้าจอสิ่งที่คุณเห็น เราจะช่วยแนะนำให้ค่ะ',
    ],
    ko: [
      '플랫폼 언어는 언제든지 변경하실 수 있습니다. 구매 시 사용한 이메일로 https://educly.app/auth 에 로그인하신 뒤 플랫폼 내 설정(Settings)에서 원하시는 언어를 선택해 주세요.',
      '옵션을 찾지 못하신 경우 원하시는 언어와 현재 화면의 스크린샷을 회신해 주시면 도와드리겠습니다.',
    ],
    de: [
      'Du kannst die Sprache der Plattform jederzeit ändern: Melde dich unter https://educly.app/auth mit der E-Mail-Adresse deines Kaufs an, öffne auf der Plattform die Einstellungen und wähle deine bevorzugte Sprache aus.',
      'Wenn du die Option nicht findest, antworte uns einfach mit der gewünschten Sprache und einem Screenshot von dem, was du siehst – wir helfen dir weiter.',
    ],
  },
  ENC: {
    hi: ['EDUCLY से संपर्क करने के लिए धन्यवाद। यदि आपको और सहायता चाहिए, तो हम यहाँ आपकी मदद के लिए हैं।'],
    it: ['Grazie per aver contattato EDUCLY. Se hai bisogno di ulteriore aiuto, siamo qui per aiutarti.'],
    ja: ['EDUCLYへお問い合わせいただきありがとうございます。他にご不明な点があれば、いつでもお気軽にご連絡ください。'],
    pl: ['Dziękujemy za kontakt z EDUCLY. Jeśli potrzebujesz dodatkowej pomocy, jesteśmy tutaj, aby Ci pomóc.'],
    th: ['ขอบคุณที่ติดต่อ EDUCLY ค่ะ หากคุณต้องการความช่วยเหลือเพิ่มเติม เราพร้อมช่วยเหลือเสมอค่ะ'],
    ko: ['EDUCLY에 문의해 주셔서 감사합니다. 추가로 도움이 필요하시면 언제든지 말씀해 주세요.'],
    de: ['Vielen Dank für deine Nachricht an EDUCLY. Wenn du weitere Hilfe brauchst, sind wir gerne für dich da.'],
  },
  METHODS: {
    hi: [
      'उपलब्ध भुगतान के तरीके हमारी वेबसाइट के भुगतान पृष्ठ पर पुष्टि करने से पहले दिखाई देते हैं; आप वहाँ देख सकते हैं कि आपका तरीका इस्तेमाल किया जा सकता है या नहीं।',
      'भुगतान अमेरिकी डॉलर (USD) में किए जाते हैं और आपका बैंक राशि को आपकी मुद्रा में परिवर्तित कर देता है।',
    ],
    it: [
      'I metodi di pagamento disponibili sono mostrati nella pagina di pagamento del nostro sito prima di confermare; lì puoi verificare subito se il tuo è accettato.',
      'I pagamenti vengono effettuati in dollari statunitensi e la tua banca converte l’importo nella tua valuta.',
    ],
    ja: [
      'ご利用可能なお支払い方法は、確定前に当社ウェブサイトのお支払いページに表示されますので、ご希望の方法が使えるかそちらでご確認いただけます。',
      'お支払いは米ドル（USD）で行われ、ご利用の銀行またはカード会社によりお客様の通貨へ換算されます。',
    ],
    pl: [
      'Dostępne metody płatności są widoczne na stronie płatności przed jej potwierdzeniem — możesz tam sprawdzić, czy Twoja metoda jest obsługiwana.',
      'Płatności są realizowane w dolarach amerykańskich, a Twój bank przelicza kwotę na Twoją walutę.',
    ],
    th: [
      'วิธีการชำระเงินที่รองรับจะแสดงบนหน้าชำระเงินของเว็บไซต์ก่อนที่คุณจะยืนยันค่ะ คุณสามารถตรวจสอบที่หน้านั้นได้เลยว่าวิธีของคุณใช้ได้หรือไม่ค่ะ',
      'การชำระเงินจะดำเนินการในสกุลเงินดอลลาร์สหรัฐ (USD) และธนาคารของคุณจะแปลงยอดเป็นสกุลเงินของคุณให้ค่ะ',
    ],
    ko: [
      '이용 가능한 결제 수단은 결제 확정 전 웹사이트의 결제 페이지에 표시되므로 원하시는 수단을 사용하실 수 있는지 바로 확인하실 수 있습니다.',
      '결제는 미국 달러(USD)로 진행되며, 이용하시는 은행이나 카드사에서 현지 통화로 환전됩니다.',
    ],
    de: [
      'Die verfügbaren Zahlungsmethoden werden auf der Zahlungsseite unserer Website angezeigt, bevor du die Zahlung bestätigst – dort siehst du sofort, ob deine Methode genutzt werden kann.',
      'Zahlungen erfolgen in US-Dollar und deine Bank rechnet den Betrag in deine Währung um.',
    ],
  },
  CONTACT: {
    hi: [
      'हमारी सहायता केवल इसी ईमेल पते के माध्यम से उपलब्ध है। EDUCLY छात्रों से संपर्क करने या ऑफ़र भेजने के लिए फ़ोन कॉल या WhatsApp का उपयोग नहीं करता है।',
      'आपको जो भी चाहिए, आप इस ईमेल का उत्तर दे सकते हैं और हम यहीं आपकी मदद करेंगे।',
    ],
    it: [
      'La nostra assistenza è disponibile solo via email, a questo stesso indirizzo. EDUCLY non effettua telefonate e non usa WhatsApp per contattare gli studenti o inviare offerte.',
      'Puoi rispondere direttamente a questa email con ciò di cui hai bisogno e ti aiuteremo qui.',
    ],
    ja: [
      '当社のサポートは、こちらのメールアドレスでのみ承っております。EDUCLYからお電話やWhatsAppで受講生へご連絡したり、ご案内を送ったりすることはありません。',
      'ご不明な点はこのメールにご返信いただければ、こちらでサポートいたします。',
    ],
    pl: [
      'Nasza obsługa działa wyłącznie przez e-mail, pod tym samym adresem. EDUCLY nie wykonuje telefonów ani nie używa WhatsApp do kontaktowania się z uczniami czy wysyłania ofert.',
      'Możesz odpowiedzieć na tę wiadomość ze wszystkim, czego potrzebujesz, a pomożemy Ci tutaj.',
    ],
    th: [
      'ฝ่ายบริการลูกค้าของเราให้บริการผ่านทางอีเมลนี้เท่านั้นค่ะ EDUCLY ไม่มีการโทรศัพท์ติดต่อและไม่ใช้ WhatsApp ในการติดต่อผู้เรียนหรือส่งข้อเสนอค่ะ',
      'คุณสามารถตอบกลับอีเมลนี้พร้อมแจ้งสิ่งที่ต้องการได้เลย เรายินดีช่วยเหลือทางนี้ค่ะ',
    ],
    ko: [
      '저희 고객 지원은 이 이메일 주소로만 제공됩니다. EDUCLY는 수강생에게 전화를 걸거나 WhatsApp으로 연락하거나 제안을 보내지 않습니다.',
      '필요하신 내용이 있으시면 이 이메일로 회신해 주시면 이곳에서 도와드리겠습니다.',
    ],
    de: [
      'Unser Support erfolgt ausschließlich per E-Mail über genau diese Adresse. EDUCLY ruft keine Teilnehmer an und nutzt kein WhatsApp, um Kontakt aufzunehmen oder Angebote zu senden.',
      'Du kannst einfach auf diese E-Mail antworten und uns schreiben, wobei wir dir helfen können.',
    ],
  },
  INVOICE: {
    hi: ['EDUCLY टैक्स इनवॉइस (बिल) जारी नहीं करता है। आपकी खरीदारी का विवरण उस भुगतान रसीद में है जो आपको ईमेल पर प्राप्त हुई है।'],
    it: ['EDUCLY non emette fatture. Tutti i dettagli del tuo acquisto sono riportati nella ricevuta di pagamento che hai ricevuto via email.'],
    ja: ['EDUCLYでは請求書・インボイスの発行を行っておりません。ご購入の詳細は、メールでお送りしたお支払い領収書（レシート）にてご確認いただけます。'],
    pl: ['EDUCLY nie wystawia faktur. Szczegóły Twojego zakupu znajdują się na potwierdzeniu płatności, które otrzymałeś e-mailem.'],
    th: ['EDUCLY ไม่ได้ออกใบกำกับภาษีหรือใบแจ้งหนี้ค่ะ รายละเอียดการสั่งซื้อของคุณอยู่ในใบเสร็จรับเงินที่ส่งให้ทางอีเมลแล้วค่ะ'],
    ko: ['EDUCLY는 별도의 세금계산서나 인보이스를 발행하지 않습니다. 구매 세부 내역은 이메일로 받으신 결제 영수증에서 확인하실 수 있습니다.'],
    de: ['EDUCLY stellt keine Rechnungen aus. Alle Angaben zu deinem Kauf findest du auf dem Zahlungsbeleg, den du per E-Mail erhalten hast.'],
  },
};

export const EXTRA_ACCESS: Record<ExtraLang, (email: string) => string[]> = {
  hi: (e) => [
    'फोन या कंप्यूटर के ब्राउज़र से प्रवेश करना बहुत आसान है (ऐप स्टोर में कोई ऐप नहीं है):',
    `1. https://educly.app/auth खोलें\n2. अपनी खरीदारी का ईमेल दर्ज करें: ${e}\n3. यदि आपके पास पासवर्ड नहीं है, तो "Forgot my password" पर टैप करें और पासवर्ड बनाने के लिए आपको एक ईमेल मिलेगा (कृपया स्पैम फ़ोल्डर भी जाँचें)।\n4. अंदर आने के बाद, पाठ क्रम से और चरण-दर-चरण दिए गए हैं, जिन्हें आप अपनी गति से पूरा कर सकते हैं।`,
    'यदि पेज लोड नहीं होता है, तो https://educly.app/reset-cache खोलें और फिर से लॉग इन करें। यदि फिर भी प्रवेश नहीं हो पाता है, तो कृपया स्क्रीनशॉट के साथ हमें उत्तर दें।',
  ],
  it: (e) => [
    'Accedere è molto semplice, dal browser del telefono o del computer (non c’è alcuna app negli store):',
    `1. Apri https://educly.app/auth\n2. Inserisci l’email usata per il tuo acquisto: ${e}\n3. Se non hai una password, tocca "Forgot my password" e riceverai un’email per crearla (controlla anche lo spam).\n4. Una volta dentro, le lezioni sono in ordine, passo dopo passo, e puoi avanzare al tuo ritmo.`,
    'Se la pagina non si carica, apri https://educly.app/reset-cache e accedi di nuovo. Se ancora non riesci a entrare, rispondici con uno screenshot.',
  ],
  ja: (e) => [
    'スマートフォンやパソコンのブラウザから簡単にログインできます（アプリストアにアプリはありません）：',
    `1. https://educly.app/auth を開きます\n2. 購入時のメールアドレスを入力します：${e}\n3. パスワードをお持ちでない場合は「Forgot my password」をタップすると、パスワード作成用のメールが届きます（迷惑メールフォルダもご確認ください）。\n4. ログイン後、レッスンが順番に表示されますので、ご自身のペースで進めていただけます。`,
    'ページが読み込まれない場合は、https://educly.app/reset-cache を開いてから再度ログインしてください。それでも入れない場合は、スクリーンショットを添えてご返信ください。',
  ],
  pl: (e) => [
    'Logowanie jest bardzo proste — wystarczy przeglądarka w telefonie lub komputerze (w sklepach nie ma aplikacji):',
    `1. Otwórz https://educly.app/auth\n2. Wpisz adres e-mail użyty podczas zakupu: ${e}\n3. Jeśli nie masz hasła, kliknij „Forgot my password”, a otrzymasz e-mail do jego utworzenia (sprawdź też folder spam).\n4. Po zalogowaniu lekcje są ułożone po kolei, krok po kroku, i możesz uczyć się we własnym tempie.`,
    'Jeśli strona się nie ładuje, otwórz https://educly.app/reset-cache i zaloguj się ponownie. Jeśli nadal nie możesz wejść, odpowiedz nam ze zrzutem ekranu.',
  ],
  th: (e) => [
    'การเข้าใช้งานง่ายมากค่ะ ใช้งานผ่านเบราว์เซอร์บนมือถือหรือคอมพิวเตอร์ได้เลย (ไม่มีแอปในสโตร์):',
    `1. เปิดเว็บไซต์ https://educly.app/auth\n2. กรอกอีเมลที่ใช้ในการสั่งซื้อ: ${e}\n3. หากยังไม่มีรหัสผ่าน ให้กด "Forgot my password" แล้วคุณจะได้รับอีเมลสำหรับตั้งรหัสผ่านใหม่ (อย่าลืมตรวจดูในโฟลเดอร์สแปมด้วยนะคะ)\n4. เมื่อเข้ามาแล้ว บทเรียนจะเรียงตามลำดับทีละขั้นตอน คุณสามารถเรียนตามจังหวะของตัวเองได้เลยค่ะ`,
    'หากหน้าเว็บไม่โหลด ให้เปิด https://educly.app/reset-cache แล้วเข้าสู่ระบบอีกครั้งค่ะ หากยังไม่สามารถเข้าได้ กรุณาตอบกลับพร้อมแนบภาพหน้าจอมานะคะ',
  ],
  ko: (e) => [
    '휴대폰이나 컴퓨터 브라우저에서 아주 간편하게 접속하실 수 있습니다 (앱 스토어에는 앱이 없습니다):',
    `1. https://educly.app/auth 에 접속하세요\n2. 구매 시 사용한 이메일을 입력하세요: ${e}\n3. 비밀번호가 없으시면 "Forgot my password"를 눌러 비밀번호를 설정할 수 있는 이메일을 받아보세요 (스팸함도 함께 확인해 주세요).\n4. 로그인하시면 강의가 순서대로 구성되어 있어 원하시는 속도로 학습하실 수 있습니다.`,
    '페이지가 열리지 않으면 https://educly.app/reset-cache 에 접속한 뒤 다시 로그인해 주세요. 그래도 접속되지 않으시면 스크린샷과 함께 회신해 주세요.',
  ],
  de: (e) => [
    'Der Zugang ist ganz einfach über den Browser auf dem Handy oder Computer (es gibt keine App in den Stores):',
    `1. Öffne https://educly.app/auth\n2. Gib die E-Mail-Adresse deines Kaufs ein: ${e}\n3. Wenn du noch kein Passwort hast, tippe auf „Forgot my password“ – du erhältst dann eine E-Mail zum Erstellen eines Passworts (prüfe bitte auch den Spam-Ordner).\n4. Sobald du eingeloggt bist, folgen die Lektionen Schritt für Schritt in der richtigen Reihenfolge, und du kannst in deinem eigenen Tempo lernen.`,
    'Falls die Seite nicht lädt, öffne https://educly.app/reset-cache und melde dich erneut an. Wenn es weiterhin nicht klappt, antworte uns bitte mit einem Screenshot.',
  ],
};

export const EXTRA_HOW: Record<ExtraLang, { what: string; learn: string; buyer: string; lead: string }> = {
  hi: {
    what: 'EDUCLY एक ऑनलाइन प्रोग्राम है जहाँ आप व्यावहारिक तरीके से, चरण-दर-चरण कृत्रिम बुद्धिमत्ता (AI) का उपयोग करना सीखते हैं, भले ही आपने इसे पहले कभी उपयोग न किया हो। मुख्य पाठ्यक्रम 28 दिनों का है, जिसमें फोन या कंप्यूटर के ब्राउज़र में रोज़ाना लगभग 15 मिनट के छोटे पाठ होते हैं।',
    learn: 'आप अपने व्यक्तिगत और पेशेवर जीवन दोनों में कंटेंट बनाने, टेक्स्ट लिखने, कार्यों को व्यवस्थित करने, इमेज बनाने, गतिविधियों को ऑटोमेट करने और नए टूल खोजने के लिए AI का उपयोग करना सीखते हैं। सब कुछ बहुत व्यावहारिक है और परिणाम आपकी मेहनत पर निर्भर करते हैं।',
    buyer: 'शुरू करने के लिए, अपनी खरीदारी के ईमेल से https://educly.app/auth पर लॉग इन करें, लर्निंग पाथ पर जाएं और पहले पाठ से क्रम में पाठ शुरू करें। यदि आपको पाठ नहीं मिलते हैं, तो हमें स्क्रीनशॉट भेजें और हम आपका मार्गदर्शन करेंगे।',
    lead: 'यह एक सशुल्क मासिक सदस्यता है जो अपने आप नवीनीकृत होती है। कीमत और भुगतान के तरीके पुष्टि करने से पहले भुगतान पृष्ठ पर दिखाए जाते हैं। यह कोई नौकरी या आय का स्रोत नहीं है।',
  },
  it: {
    what: 'EDUCLY è un programma online per imparare a usare l’Intelligenza Artificiale in modo pratico, passo dopo passo, anche se non l’hai mai usata prima. Il percorso principale dura 28 giorni, con lezioni brevi di circa 15 minuti al giorno, dal browser del telefono o del computer.',
    learn: 'Impari a usare l’IA per creare contenuti, scrivere testi, organizzare attività, generare immagini, automatizzare compiti e scoprire nuovi strumenti, sia nella vita personale che professionale. Tutto è molto pratico e i risultati dipendono dal tuo impegno.',
    buyer: 'Per iniziare, accedi su https://educly.app/auth con l’email del tuo acquisto, vai nei percorsi di apprendimento e segui le lezioni in ordine a partire dalla prima. Se non trovi le lezioni, inviaci uno screenshot e ti guideremo.',
    lead: 'È un abbonamento mensile a pagamento che si rinnova automaticamente. Il prezzo e i metodi di pagamento sono mostrati nella pagina di pagamento prima di confermare. Non è un lavoro né una fonte di reddito.',
  },
  ja: {
    what: 'EDUCLYは、これまで使ったことがない方でもステップごとに実践的に人工知能（AI）の使い方を学べるオンラインプログラムです。メインの学習パスは28日間で、スマートフォンやパソコンのブラウザから1日約15分の短いレッスンで学べます。',
    learn: 'コンテンツ作成、文章作成、タスク整理、画像生成、作業の自動化、新しいツールの活用など、日常生活と仕事の両方で役立つAIの使い方を学びます。すべて実践的な内容で、成果はご自身の取り組み次第です。',
    buyer: '始めるには、購入時のメールアドレスで https://educly.app/auth にログインし、学習パスから最初のレッスン順に受講してください。レッスンが見つからない場合は、スクリーンショットをお送りいただければご案内いたします。',
    lead: '自動更新される有料の月額サブスクリプションです。料金とお支払い方法は確定前にお支払いページに表示されます。求人ではなく、収入源でもありません。',
  },
  pl: {
    what: 'EDUCLY to program online do praktycznej nauki korzystania ze sztucznej inteligencji krok po kroku, nawet jeśli nigdy wcześniej jej nie używałeś. Główna ścieżka trwa 28 dni i składa się z krótkich lekcji po około 15 minut dziennie w przeglądarce na telefonie lub komputerze.',
    learn: 'Uczysz się wykorzystywać AI do tworzenia treści, pisania tekstów, organizowania zadań, generowania obrazów, automatyzacji działań i poznawania nowych narzędzi — zarówno w życiu prywatnym, jak i zawodowym. Wszystko jest bardzo praktyczne, a efekty zależą od Twojego zaangażowania.',
    buyer: 'Aby zacząć, zaloguj się na https://educly.app/auth za pomocą adresu e-mail z zakupu, przejdź do ścieżek nauki i przerabiaj lekcje po kolei od pierwszej. Jeśli nie możesz znaleźć lekcji, wyślij nam zrzut ekranu, a pokierujemy Cię dalej.',
    lead: 'Jest to płatna miesięczna subskrypcja, która odnawia się automatycznie. Cena i metody płatności są pokazane na stronie płatności przed potwierdzeniem. To nie jest praca ani źródło dochodu.',
  },
  th: {
    what: 'EDUCLY เป็นโปรแกรมออนไลน์สำหรับเรียนรู้การใช้ปัญญาประดิษฐ์ (AI) อย่างเป็นขั้นเป็นตอนและนำไปใช้ได้จริง แม้ไม่เคยใช้มาก่อนเลยค่ะ เส้นทางหลักมีระยะเวลา 28 วัน เป็นบทเรียนสั้นๆ วันละประมาณ 15 นาที เรียนผ่านเบราว์เซอร์บนมือถือหรือคอมพิวเตอร์ค่ะ',
    learn: 'คุณจะได้เรียนรู้การใช้ AI ในการสร้างคอนเทนต์ เขียนข้อความ จัดระเบียบงาน สร้างภาพ ทำระบบอัตโนมัติ และรู้จักเครื่องมือใหม่ๆ ทั้งสำหรับชีวิตส่วนตัวและการทำงาน ทุกอย่างเน้นปฏิบัติจริง และผลลัพธ์ขึ้นอยู่กับความตั้งใจของคุณค่ะ',
    buyer: 'วิธีเริ่มต้น ให้เข้าสู่ระบบที่ https://educly.app/auth ด้วยอีเมลที่ใช้สั่งซื้อ ไปที่เส้นทางการเรียนรู้ แล้วเรียนตามลำดับตั้งแต่บทเรียนแรกได้เลยค่ะ หากหาบทเรียนไม่พบ ส่งภาพหน้าจอมาให้เราช่วยแนะนำได้นะคะ',
    lead: 'เป็นการสมัครสมาชิกรายเดือนที่มีค่าใช้จ่ายและต่ออายุอัตโนมัติ ราคาและวิธีชำระเงินจะแสดงที่หน้าชำระเงินก่อนยืนยัน ไม่ใช่งานประจำและไม่ใช่แหล่งสร้างรายได้ค่ะ',
  },
  ko: {
    what: 'EDUCLY는 한 번도 사용해 본 적이 없는 분도 단계별로 실용적인 인공지능(AI) 활용법을 배울 수 있는 온라인 프로그램입니다. 메인 학습 과정은 28일이며, 휴대폰이나 컴퓨터 브라우저에서 하루 약 15분의 짧은 강의로 진행됩니다.',
    learn: '콘텐츠 제작, 글쓰기, 업무 정리, 이미지 생성, 작업 자동화, 새로운 도구 활용 등 일상과 업무 모두에서 AI를 활용하는 법을 배웁니다. 모든 내용이 실전 중심으로 구성되어 있으며 결과는 본인의 노력에 따라 달라집니다.',
    buyer: '시작하시려면 구매 시 사용한 이메일로 https://educly.app/auth 에 로그인한 뒤 학습 경로에서 첫 번째 강의부터 순서대로 수강해 주세요. 강의를 찾기 어려우시면 스크린샷을 보내주시면 안내해 드리겠습니다.',
    lead: '자동으로 갱신되는 유료 월간 구독 서비스입니다. 가격과 결제 수단은 확정 전 결제 페이지에 표시됩니다. 구인이나 수익 창출 수단이 아닙니다.',
  },
  de: {
    what: 'EDUCLY ist ein Online-Programm, mit dem du Schritt für Schritt praktisch lernst, Künstliche Intelligenz zu nutzen – auch wenn du sie noch nie verwendet hast. Der Hauptlernpfad dauert 28 Tage mit kurzen Lektionen von etwa 15 Minuten pro Tag im Browser auf dem Handy oder Computer.',
    learn: 'Du lernst, KI für Inhalte, Texte, Aufgabenorganisation, Bilderstellung, Automatisierungen und neue Tools einzusetzen – sowohl privat als auch beruflich. Alles ist sehr praxisnah, und die Ergebnisse hängen von deinem eigenen Einsatz ab.',
    buyer: 'Um loszulegen, melde dich unter https://educly.app/auth mit der E-Mail-Adresse deines Kaufs an, öffne die Lernpfade und folge den Lektionen der Reihe nach ab der ersten. Falls du die Lektionen nicht findest, schick uns einen Screenshot und wir helfen dir weiter.',
    lead: 'Es ist ein kostenpflichtiges monatliches Abonnement, das sich automatisch verlängert. Der Preis und die Zahlungsmethoden werden auf der Zahlungsseite vor der Bestätigung angezeigt. Es ist kein Job und keine Einkommensquelle.',
  },
};

export function extraFixedText(id: CaseId, lang: ExtraLang): string[] | undefined {
  return (EXTRA_FIXED as Partial<Record<CaseId, Record<ExtraLang, string[]>>>)[id]?.[lang];
}
