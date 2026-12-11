import type { Lang } from './triage';

export type ExtraLang = Exclude<Lang, 'es' | 'en' | 'fr'>;

/**
 * Textos oficiais do PVendas (comandos aprovados em todos os 11 idiomas) com variáveis dinâmicas.
 * Nenhum texto leva saudação nem despedida: cases.ts aplica GREETING e o PVendas assina.
 */
export const PVENDAS_ALL: Record<'PDE' | 'LA' | 'RESET_CACHE' | 'SCREENSHOT' | 'O_PREMIUM' | 'O4', Record<Lang, string[]>> = {
  "PDE": {
    "es": [
      "Gracias por contactarnos.",
      "Queremos ayudarte a localizar tu compra en nuestro sistema lo antes posible. Sin embargo, con la información disponible hasta el momento, todavía no hemos podido identificar tu cuenta.",
      "Para evitar solicitarte información varias veces y agilizar la búsqueda, te pedimos que nos compartas los siguientes datos:",
      "1- Correos electrónicos: Todos los correos electrónicos que utilizas o que podrías haber utilizado al realizar la compra, incluso si no estás seguro de cuál fue el registrado.\n2- Nombre completo: El nombre y apellido que utilizaste al momento de realizar la compra o registrarte en {BRAND}.\n3- País de compra: El país desde el cual realizaste el pago.\n4- Últimos 4 dígitos de la tarjeta (opcional): Si realizaste el pago con tarjeta, puedes compartirnos únicamente los últimos 4 dígitos. No necesitamos el número completo ni ningún dato de seguridad.\n5- Comprobante de pago: Una captura de pantalla o comprobante de la transacción donde podamos verificar el importe pagado, la moneda y la fecha y hora del pago.",
      "Con estos datos podremos realizar una búsqueda más completa, verificar si tu compra está asociada a alguno de tus correos electrónicos y ayudarte a resolver tu solicitud de manera más rápida.",
      "Por favor, intenta enviarnos toda la información disponible en una sola respuesta, para que podamos avanzar sin demoras innecesarias.",
      "Quedamos atentos para ayudarte."
    ],
    "en": [
      "Thank you for contacting us.",
      "We want to help you locate your purchase in our system as quickly as possible. However, with the information available so far, we have not yet been able to identify your account.",
      "To avoid asking you for information several times and to speed up the search, please share the following details with us:",
      "1- Email addresses: All the email addresses you use or may have used when making the purchase, even if you are not sure which one was registered.\n2- Full name: The first and last name you used when making the purchase or registering with {BRAND}.\n3- Country of purchase: The country from which you made the payment.\n4- Last 4 digits of the card (optional): If you paid by card, you can share only the last 4 digits. We do not need the full number or any security details.\n5- Proof of payment: A screenshot or receipt of the transaction where we can verify the amount paid, the currency, and the date and time of the payment.",
      "With this information, we will be able to run a more complete search, check whether your purchase is linked to any of your email addresses, and help you resolve your request more quickly.",
      "Please try to send us all the available information in a single reply, so we can move forward without unnecessary delays.",
      "We are here to help you."
    ],
    "fr": [
      "Merci de nous avoir contactés.",
      "Nous voulons t'aider à retrouver ton achat dans notre système le plus rapidement possible. Cependant, avec les informations disponibles jusqu'à présent, nous n'avons pas encore pu identifier ton compte.",
      "Pour éviter de te demander des informations plusieurs fois et accélérer la recherche, merci de nous transmettre les informations suivantes :",
      "1- Adresses e-mail : Toutes les adresses e-mail que tu utilises ou que tu as pu utiliser lors de l'achat, même si tu n'es pas sûr de celle qui a été enregistrée.\n2- Nom complet : Le prénom et le nom que tu as utilisés lors de l'achat ou de ton inscription à {BRAND}.\n3- Pays d'achat : Le pays depuis lequel tu as effectué le paiement.\n4- 4 derniers chiffres de la carte (facultatif) : Si tu as payé par carte, tu peux nous indiquer uniquement les 4 derniers chiffres. Nous n'avons besoin ni du numéro complet ni d'aucune donnée de sécurité.\n5- Justificatif de paiement : Une capture d'écran ou un reçu de la transaction sur lequel nous pouvons vérifier le montant payé, la devise ainsi que la date et l'heure du paiement.",
      "Avec ces informations, nous pourrons effectuer une recherche plus complète, vérifier si ton achat est associé à l'une de tes adresses e-mail et t'aider à résoudre ta demande plus rapidement.",
      "Merci d'essayer de nous envoyer toutes les informations disponibles en une seule réponse, afin que nous puissions avancer sans retard inutile.",
      "Nous restons à ta disposition pour t'aider."
    ],
    "pt": [
      "Obrigado por entrar em contato.",
      "Queremos ajudar você a localizar sua compra no nosso sistema o quanto antes. No entanto, com as informações disponíveis até agora, ainda não conseguimos identificar a sua conta.",
      "Para evitar pedir informações várias vezes e agilizar a busca, pedimos que você nos envie os seguintes dados:",
      "1- E-mails: Todos os e-mails que você usa ou que pode ter usado na compra, mesmo que não tenha certeza de qual foi o cadastrado.\n2- Nome completo: O nome e sobrenome que você usou ao fazer a compra ou se cadastrar na {BRAND}.\n3- País da compra: O país de onde você fez o pagamento.\n4- Últimos 4 dígitos do cartão (opcional): Se você pagou com cartão, pode nos informar apenas os últimos 4 dígitos. Não precisamos do número completo nem de nenhum dado de segurança.\n5- Comprovante de pagamento: Uma captura de tela ou comprovante da transação em que possamos verificar o valor pago, a moeda e a data e hora do pagamento.",
      "Com esses dados, poderemos fazer uma busca mais completa, verificar se sua compra está associada a algum dos seus e-mails e ajudar a resolver sua solicitação mais rapidamente.",
      "Por favor, tente nos enviar todas as informações disponíveis em uma única resposta, para que possamos avançar sem atrasos desnecessários.",
      "Ficamos à disposição para ajudar."
    ],
    "hi": [
      "हमसे संपर्क करने के लिए धन्यवाद।",
      "हम आपकी खरीदारी को अपने सिस्टम में जल्द से जल्द ढूँढने में आपकी मदद करना चाहते हैं। लेकिन अब तक उपलब्ध जानकारी से हम आपका अकाउंट पहचान नहीं पाए हैं।",
      "आपसे बार-बार जानकारी न माँगनी पड़े और खोज तेज़ हो सके, इसके लिए कृपया हमें ये जानकारियाँ भेजें:",
      "1- ईमेल पते: वे सभी ईमेल पते जो आप इस्तेमाल करते हैं या खरीदारी करते समय इस्तेमाल किए हो सकते हैं, भले ही आपको पक्का पता न हो कि कौन-सा रजिस्टर हुआ था।\n2- पूरा नाम: वह पहला नाम और सरनेम जो आपने खरीदारी करते समय या {BRAND} पर रजिस्टर करते समय इस्तेमाल किया था।\n3- खरीदारी का देश: वह देश जहाँ से आपने पेमेंट किया था।\n4- कार्ड के आख़िरी 4 अंक (वैकल्पिक): अगर आपने कार्ड से पेमेंट किया है, तो आप सिर्फ़ आख़िरी 4 अंक भेज सकते हैं। हमें पूरा नंबर या कोई भी सिक्योरिटी जानकारी नहीं चाहिए।\n5- पेमेंट का सबूत: ट्रांज़ैक्शन का स्क्रीनशॉट या रसीद, जिसमें हम चुकाई गई राशि, मुद्रा (करेंसी) और पेमेंट की तारीख व समय देख सकें।",
      "इस जानकारी से हम ज़्यादा पूरी खोज कर पाएँगे, यह जाँच पाएँगे कि आपकी खरीदारी आपके किसी ईमेल पते से जुड़ी है या नहीं, और आपका अनुरोध जल्दी सुलझाने में आपकी मदद कर पाएँगे।",
      "कृपया कोशिश करें कि उपलब्ध सारी जानकारी एक ही जवाब में भेजें, ताकि हम बिना किसी अनावश्यक देरी के आगे बढ़ सकें।",
      "हम आपकी मदद के लिए यहाँ हैं।"
    ],
    "it": [
      "Grazie per averci contattato.",
      "Vogliamo aiutarti a trovare il tuo acquisto nel nostro sistema il più rapidamente possibile. Tuttavia, con le informazioni disponibili finora, non siamo ancora riusciti a identificare il tuo account.",
      "Per evitare di chiederti le informazioni più volte e velocizzare la ricerca, inviaci i seguenti dati:",
      "1- Indirizzi e-mail: tutti gli indirizzi e-mail che usi o che potresti aver usato per l'acquisto, anche se non sei sicuro di quale sia stato registrato.\n2- Nome completo: il nome e il cognome che hai usato per l'acquisto o per la registrazione su {BRAND}.\n3- Paese dell'acquisto: il paese da cui hai effettuato il pagamento.\n4- Ultime 4 cifre della carta (facoltativo): se hai pagato con carta, puoi indicarci solo le ultime 4 cifre. Non ci servono il numero completo né i codici di sicurezza.\n5- Prova di pagamento: uno screenshot o la ricevuta della transazione in cui si possano verificare l'importo pagato, la valuta, la data e l'ora del pagamento.",
      "Con queste informazioni potremo fare una ricerca più completa, verificare se il tuo acquisto è collegato a uno dei tuoi indirizzi e-mail e aiutarti a risolvere la tua richiesta più rapidamente.",
      "Cerca di inviarci tutte le informazioni disponibili in un'unica risposta, così potremo andare avanti senza ritardi inutili.",
      "Siamo qui per aiutarti."
    ],
    "ja": [
      "お問い合わせいただき、ありがとうございます。",
      "できるだけ早くシステム上でお客様のご購入を確認できるよう、お手伝いさせていただきます。ただ、現時点でいただいている情報では、まだお客様のアカウントを特定できておりません。",
      "何度も情報をお尋ねすることがないよう、また確認を早めるために、以下の情報をお知らせください：",
      "1- メールアドレス：ご購入時に使用した、または使用した可能性のあるすべてのメールアドレス（どれで登録したか確かでない場合も含めてお知らせください）。\n2- 氏名：ご購入時または{BRAND}への登録時に使用した姓名。\n3- ご購入の国：お支払いを行った国。\n4- カード番号の下4桁（任意）：カードでお支払いの場合は、下4桁のみお知らせいただければ結構です。カード番号全体やセキュリティ情報は必要ありません。\n5- お支払いの証明：お支払い金額、通貨、お支払いの日時が確認できる取引のスクリーンショットまたは領収書。",
      "これらの情報があれば、より詳しく確認し、ご購入がいずれかのメールアドレスに紐づいているかを調べ、より早く解決できるようお手伝いできます。",
      "不要な遅れが生じないよう、可能な限りすべての情報を一度のご返信でお送りください。",
      "いつでもお手伝いいたします。"
    ],
    "pl": [
      "Dziękujemy za kontakt.",
      "Chcemy jak najszybciej pomóc Ci odnaleźć Twój zakup w naszym systemie. Jednak na podstawie dotychczasowych informacji nie udało nam się jeszcze zidentyfikować Twojego konta.",
      "Aby nie prosić Cię kilka razy o informacje i przyspieszyć wyszukiwanie, prześlij nam następujące dane:",
      "1- Adresy e-mail: wszystkie adresy e-mail, których używasz lub które mogły zostać użyte przy zakupie, nawet jeśli nie masz pewności, który z nich został zarejestrowany.\n2- Imię i nazwisko: imię i nazwisko podane przy zakupie lub przy rejestracji w {BRAND}.\n3- Kraj zakupu: kraj, z którego dokonano płatności.\n4- Ostatnie 4 cyfry karty (opcjonalnie): jeśli płatność była dokonana kartą, możesz podać tylko 4 ostatnie cyfry. Nie potrzebujemy pełnego numeru ani żadnych danych zabezpieczających.\n5- Potwierdzenie płatności: zrzut ekranu lub potwierdzenie transakcji, na którym możemy sprawdzić zapłaconą kwotę, walutę oraz datę i godzinę płatności.",
      "Dzięki tym informacjom będziemy mogli przeprowadzić dokładniejsze wyszukiwanie, sprawdzić, czy Twój zakup jest powiązany z którymś z Twoich adresów e-mail, i szybciej pomóc Ci rozwiązać sprawę.",
      "Postaraj się przesłać nam wszystkie dostępne informacje w jednej odpowiedzi, abyśmy mogli działać dalej bez zbędnych opóźnień.",
      "Jesteśmy tu, aby Ci pomóc."
    ],
    "th": [
      "ขอบคุณที่ติดต่อเรา",
      "เราอยากช่วยคุณค้นหาการซื้อของคุณในระบบของเราให้เร็วที่สุด อย่างไรก็ตาม จากข้อมูลที่มีอยู่ตอนนี้ เรายังไม่สามารถระบุบัญชีของคุณได้",
      "เพื่อไม่ต้องขอข้อมูลจากคุณหลายครั้งและเพื่อให้ค้นหาได้เร็วขึ้น โปรดส่งข้อมูลต่อไปนี้ให้เรา:",
      "1- อีเมล: ทุกอีเมลที่คุณใช้หรืออาจเคยใช้ตอนซื้อ แม้คุณจะไม่แน่ใจว่าอีเมลไหนเป็นอีเมลที่ลงทะเบียนไว้\n2- ชื่อ-นามสกุล: ชื่อและนามสกุลที่คุณใช้ตอนซื้อหรือตอนลงทะเบียนกับ {BRAND}\n3- ประเทศที่ซื้อ: ประเทศที่คุณทำการชำระเงิน\n4- เลขบัตร 4 หลักสุดท้าย (ไม่บังคับ): หากคุณชำระด้วยบัตร ส่งมาเพียงเลข 4 หลักสุดท้ายก็พอ เราไม่ต้องการหมายเลขบัตรเต็มหรือข้อมูลความปลอดภัยใดๆ\n5- หลักฐานการชำระเงิน: ภาพหน้าจอหรือใบเสร็จของธุรกรรม ที่เราสามารถตรวจสอบจำนวนเงินที่ชำระ สกุลเงิน รวมถึงวันที่และเวลาที่ชำระได้",
      "เมื่อได้ข้อมูลเหล่านี้ เราจะค้นหาได้ละเอียดยิ่งขึ้น ตรวจสอบได้ว่าการซื้อของคุณผูกกับอีเมลใดของคุณหรือไม่ และช่วยแก้ไขคำขอของคุณได้เร็วขึ้น",
      "โปรดพยายามส่งข้อมูลทั้งหมดที่มีมาในการตอบกลับครั้งเดียว เพื่อให้เราดำเนินการต่อได้โดยไม่ล่าช้าโดยไม่จำเป็น",
      "เราพร้อมช่วยเหลือคุณเสมอ"
    ],
    "ko": [
      "문의해 주셔서 감사해요.",
      "저희 시스템에서 고객님의 구매 내역을 최대한 빨리 찾아 드리고 싶어요. 다만 지금까지 주신 정보만으로는 아직 계정을 확인하지 못했어요.",
      "정보를 여러 번 요청드리지 않고 더 빠르게 찾을 수 있도록, 아래 정보를 보내 주세요:",
      "1- 이메일 주소: 구매할 때 사용하셨거나 사용하셨을 수 있는 모든 이메일 주소. 어떤 주소로 가입했는지 확실하지 않아도 괜찮아요.\n2- 성명: 구매하거나 {BRAND}에 가입할 때 사용하신 이름과 성.\n3- 구매 국가: 결제하신 국가.\n4- 카드 마지막 4자리(선택): 카드로 결제하셨다면 마지막 4자리만 알려 주시면 돼요. 전체 카드 번호나 보안 정보는 필요하지 않아요.\n5- 결제 증빙: 결제 금액, 통화, 결제 날짜와 시간을 확인할 수 있는 거래 스크린샷이나 영수증.",
      "이 정보가 있으면 더 꼼꼼하게 조회해서 고객님의 이메일 주소 중 어느 것에 구매 내역이 연결되어 있는지 확인하고, 요청을 더 빨리 해결해 드릴 수 있어요.",
      "불필요하게 지연되지 않도록, 가능한 모든 정보를 한 번의 답장에 담아 보내 주세요.",
      "언제든 도와드릴게요."
    ],
    "de": [
      "Vielen Dank für deine Nachricht.",
      "Wir möchten dir helfen, deinen Kauf so schnell wie möglich in unserem System zu finden. Mit den bisher verfügbaren Informationen konnten wir dein Konto jedoch noch nicht identifizieren.",
      "Damit wir dich nicht mehrmals nach Informationen fragen müssen und die Suche schneller geht, teile uns bitte folgende Angaben mit:",
      "1- E-Mail-Adressen: Alle E-Mail-Adressen, die du verwendest oder beim Kauf verwendet haben könntest – auch wenn du nicht sicher bist, welche registriert wurde.\n2- Vollständiger Name: Vor- und Nachname, die du beim Kauf oder bei der Registrierung bei {BRAND} verwendet hast.\n3- Kaufland: Das Land, aus dem du die Zahlung getätigt hast.\n4- Letzte 4 Ziffern der Karte (optional): Wenn du mit Karte bezahlt hast, kannst du uns nur die letzten 4 Ziffern mitteilen. Wir benötigen weder die vollständige Nummer noch Sicherheitsdaten.\n5- Zahlungsnachweis: Ein Screenshot oder Beleg der Transaktion, auf dem wir den gezahlten Betrag, die Währung sowie Datum und Uhrzeit der Zahlung sehen können.",
      "Mit diesen Angaben können wir eine umfassendere Suche durchführen, prüfen, ob dein Kauf mit einer deiner E-Mail-Adressen verknüpft ist, und dir helfen, dein Anliegen schneller zu lösen.",
      "Bitte versuche, uns alle verfügbaren Informationen in einer einzigen Antwort zu senden, damit wir ohne unnötige Verzögerungen weitermachen können.",
      "Wir sind für dich da und helfen dir gerne weiter."
    ]
  },
  "LA": {
    "es": [
      "Hemos reenviado el correo de acceso a {BRAND}, con tu contraseña cuando corresponda.",
      "Por favor, revisa tu bandeja de entrada y también las carpetas de spam, correo no deseado, promociones, social, archivados y papelera.",
      "También puedes acceder directamente desde este enlace:",
      "{AUTH_URL}"
    ],
    "en": [
      "We've resent your {BRAND} access email, including your password when applicable.",
      "Please check your inbox and also your spam, junk, promotions, social, archived, and trash folders.",
      "You can also access the platform directly here:",
      "{AUTH_URL}"
    ],
    "fr": [
      "Nous avons renvoyé ton e-mail d'accès à {BRAND}, avec ton mot de passe lorsque cela s'applique.",
      "Merci de vérifier ta boîte de réception ainsi que les dossiers spam, courrier indésirable, promotions, réseaux sociaux, archives et corbeille.",
      "Tu peux également accéder directement à la plateforme ici :",
      "{AUTH_URL}"
    ],
    "pt": [
      "Reenviamos o e-mail de acesso à {BRAND}, com a sua senha quando for o caso.",
      "Por favor, verifique sua caixa de entrada e também as pastas de spam, lixo eletrônico, promoções, social, arquivados e lixeira.",
      "Você também pode acessar diretamente por este link:",
      "{AUTH_URL}"
    ],
    "hi": [
      "हमने आपका {BRAND} एक्सेस ईमेल दोबारा भेज दिया है, जिसमें ज़रूरत होने पर आपका पासवर्ड भी शामिल है।",
      "कृपया अपना इनबॉक्स देखें, और साथ ही स्पैम, जंक, प्रमोशन, सोशल, आर्काइव और ट्रैश फ़ोल्डर भी जाँच लें।",
      "आप सीधे यहाँ से भी प्लेटफ़ॉर्म पर जा सकते हैं:",
      "{AUTH_URL}"
    ],
    "it": [
      "Ti abbiamo inviato di nuovo l'e-mail di accesso a {BRAND}, con la password quando prevista.",
      "Controlla la tua casella di posta in arrivo e anche le cartelle spam, posta indesiderata, promozioni, social, archivio e cestino.",
      "Puoi anche accedere direttamente alla piattaforma da qui:",
      "{AUTH_URL}"
    ],
    "ja": [
      "{BRAND}のアクセス案内メールを再送しました（該当する場合はパスワードも記載しています）。",
      "受信トレイのほか、迷惑メール、プロモーション、ソーシャル、アーカイブ、ゴミ箱の各フォルダもご確認ください。",
      "また、こちらから直接プラットフォームにアクセスすることもできます：",
      "{AUTH_URL}"
    ],
    "pl": [
      "Ponownie wysłaliśmy e-mail z dostępem do {BRAND}, wraz z hasłem, jeśli dotyczy.",
      "Sprawdź skrzynkę odbiorczą, a także foldery Spam, Oferty, Społeczności, Archiwum i Kosz.",
      "Możesz też wejść na platformę bezpośrednio tutaj:",
      "{AUTH_URL}"
    ],
    "th": [
      "เราได้ส่งอีเมลสำหรับเข้าใช้งาน {BRAND} ให้คุณอีกครั้งแล้ว รวมถึงรหัสผ่านในกรณีที่จำเป็น",
      "โปรดตรวจดูกล่องจดหมายของคุณ รวมถึงโฟลเดอร์สแปม อีเมลขยะ โปรโมชัน โซเชียล ที่เก็บถาวร และถังขยะด้วย",
      "คุณยังเข้าสู่แพลตฟอร์มได้โดยตรงที่นี่:",
      "{AUTH_URL}"
    ],
    "ko": [
      "{BRAND} 접속 안내 이메일을 다시 보내 드렸어요. 해당되는 경우 비밀번호도 함께 들어 있어요.",
      "받은편지함과 함께 스팸함, 정크 메일함, 프로모션함, 소셜함, 보관함, 휴지통도 확인해 주세요.",
      "아래 링크에서 플랫폼에 바로 접속하실 수도 있어요:",
      "{AUTH_URL}"
    ],
    "de": [
      "Wir haben dir die {BRAND}-Zugangsdaten erneut per E-Mail zugesendet, einschließlich deines Passworts, sofern zutreffend.",
      "Bitte überprüfe deinen Posteingang sowie die Ordner Spam, Junk, Werbung, Soziale Netzwerke, Archiv und Papierkorb.",
      "Du kannst die Plattform auch direkt über diesen Link öffnen:",
      "{AUTH_URL}"
    ]
  },
  "RESET_CACHE": {
    "es": [
      "Para intentar solucionar el problema de acceso, primero borra la caché desde el siguiente enlace:",
      "{RESET_CACHE_URL}",
      "Después, vuelve a iniciar sesión en la plataforma:",
      "{AUTH_URL}",
      "Si el problema continúa, envíanos una captura o grabación de pantalla para que podamos ayudarte."
    ],
    "en": [
      "To try to resolve your access issue, please clear your cache using the following link:",
      "{RESET_CACHE_URL}",
      "Then sign in to the platform again:",
      "{AUTH_URL}",
      "If the issue persists, please send us a screenshot or screen recording so we can assist you."
    ],
    "fr": [
      "Pour essayer de résoudre ton problème d'accès, commence par réinitialiser le cache en utilisant ce lien :",
      "{RESET_CACHE_URL}",
      "Ensuite, reconnecte-toi à la plateforme :",
      "{AUTH_URL}",
      "Si le problème persiste, envoie-nous une capture ou un enregistrement d'écran afin que nous puissions t'aider."
    ],
    "pt": [
      "Para tentar resolver o problema de acesso, primeiro limpe o cache pelo link abaixo:",
      "{RESET_CACHE_URL}",
      "Depois, entre novamente na plataforma:",
      "{AUTH_URL}",
      "Se o problema continuar, envie para nós uma captura ou gravação de tela para que possamos ajudar."
    ],
    "hi": [
      "एक्सेस की समस्या ठीक करने के लिए, कृपया इस लिंक से अपना कैश साफ़ करें:",
      "{RESET_CACHE_URL}",
      "फिर प्लेटफ़ॉर्म में दोबारा साइन इन करें:",
      "{AUTH_URL}",
      "अगर समस्या बनी रहती है, तो कृपया हमें स्क्रीनशॉट या स्क्रीन रिकॉर्डिंग भेजें, ताकि हम आपकी मदद कर सकें।"
    ],
    "it": [
      "Per provare a risolvere il tuo problema di accesso, svuota la cache usando questo link:",
      "{RESET_CACHE_URL}",
      "Poi accedi di nuovo alla piattaforma:",
      "{AUTH_URL}",
      "Se il problema persiste, inviaci uno screenshot o una registrazione dello schermo, così potremo aiutarti."
    ],
    "ja": [
      "アクセスの問題を解決するため、以下のリンクからキャッシュをクリアしてください：",
      "{RESET_CACHE_URL}",
      "その後、もう一度プラットフォームにログインしてください：",
      "{AUTH_URL}",
      "問題が解決しない場合は、サポートできるよう、画面のスクリーンショットまたは画面録画をお送りください。"
    ],
    "pl": [
      "Aby spróbować rozwiązać problem z dostępem, wyczyść pamięć podręczną za pomocą tego linku:",
      "{RESET_CACHE_URL}",
      "Następnie zaloguj się ponownie na platformie:",
      "{AUTH_URL}",
      "Jeśli problem nadal występuje, prześlij nam zrzut ekranu lub nagranie ekranu, abyśmy mogli Ci pomóc."
    ],
    "th": [
      "เพื่อแก้ปัญหาการเข้าใช้งาน โปรดล้างแคชผ่านลิงก์นี้:",
      "{RESET_CACHE_URL}",
      "จากนั้นเข้าสู่ระบบแพลตฟอร์มอีกครั้ง:",
      "{AUTH_URL}",
      "หากยังพบปัญหาอยู่ โปรดส่งภาพหน้าจอหรือวิดีโอบันทึกหน้าจอมาให้เรา เพื่อให้เราช่วยเหลือคุณได้"
    ],
    "ko": [
      "접속 문제를 해결하기 위해 아래 링크로 캐시를 삭제해 주세요:",
      "{RESET_CACHE_URL}",
      "그런 다음 플랫폼에 다시 로그인해 주세요:",
      "{AUTH_URL}",
      "문제가 계속되면 저희가 도와드릴 수 있도록 스크린샷이나 화면 녹화 영상을 보내 주세요."
    ],
    "de": [
      "Um dein Zugangsproblem zu beheben, lösche bitte zuerst den Cache über diesen Link:",
      "{RESET_CACHE_URL}",
      "Melde dich danach erneut auf der Plattform an:",
      "{AUTH_URL}",
      "Falls das Problem weiterhin besteht, sende uns bitte einen Screenshot oder eine Bildschirmaufnahme, damit wir dir helfen können."
    ]
  },
  "SCREENSHOT": {
    "es": [
      "Para que podamos analizar lo que está ocurriendo y ayudarte, por favor, responde a este correo adjuntando una captura de pantalla del problema que nos has comentado."
    ],
    "en": [
      "To help us investigate what's happening and assist you, please reply to this email with a screenshot of the issue you're experiencing."
    ],
    "fr": [
      "Afin que nous puissions analyser ce qui se passe et t'aider, merci de répondre à cet e-mail en joignant une capture d'écran du problème rencontré."
    ],
    "pt": [
      "Para que possamos analisar o que está acontecendo e ajudar você, por favor, responda a este e-mail anexando uma captura de tela do problema que você nos contou."
    ],
    "hi": [
      "क्या हो रहा है, इसकी जाँच करने और आपकी मदद करने के लिए, कृपया इस ईमेल का जवाब देते हुए आपको आ रही समस्या का स्क्रीनशॉट भेजें।"
    ],
    "it": [
      "Per aiutarci a capire cosa sta succedendo e assisterti, rispondi a questa e-mail con uno screenshot del problema che stai riscontrando."
    ],
    "ja": [
      "状況を確認してサポートできるよう、発生している問題のスクリーンショットを添えて、このメールにご返信ください。"
    ],
    "pl": [
      "Aby pomóc nam ustalić, co się dzieje, i udzielić Ci pomocy, odpowiedz na tę wiadomość, załączając zrzut ekranu z problemem, który napotykasz."
    ],
    "th": [
      "เพื่อให้เราตรวจสอบสิ่งที่เกิดขึ้นและช่วยเหลือคุณได้ โปรดตอบกลับอีเมลนี้พร้อมแนบภาพหน้าจอของปัญหาที่คุณพบ"
    ],
    "ko": [
      "어떤 문제가 있는지 확인하고 도와드릴 수 있도록, 겪고 계신 문제의 스크린샷을 이 이메일에 답장으로 보내 주세요."
    ],
    "de": [
      "Damit wir das Problem genauer untersuchen und dir helfen können, antworte bitte auf diese E-Mail und füge einen Screenshot des aufgetretenen Problems bei."
    ]
  },
  "O_PREMIUM": {
    "es": [
      "Antes de proceder con el reembolso del Premium de US$ 29, queremos presentarte una alternativa exclusiva para que aproveches aún más los recursos de {BRAND}.",
      "Al mantener el Premium, activaremos el AI Pack como un beneficio incluido en tu plan, disponible mientras tu suscripción permanezca activa.",
      "Con el AI Pack, podrás utilizar ChatGPT, Grok, Gemini, EDI y Nano Banana directamente en la plataforma. También tendrás asistentes especializados, una biblioteca de prompts y generación de imágenes integrados en el mismo flujo, sin depender de varias herramientas o suscripciones diferentes.",
      "Así, mantienes todos los beneficios del Premium y amplías tu experiencia con un conjunto más completo de herramientas de IA.",
      "¿Te gustaría aceptar esta oferta?"
    ],
    "en": [
      "Before we proceed with the refund for the US$ 29 Premium purchase, we'd like to present you with an exclusive alternative so you can get even more value from {BRAND}.",
      "By keeping Premium, we'll activate AI Pack as a benefit included in your plan, available while your subscription remains active.",
      "With AI Pack, you'll be able to use ChatGPT, Grok, Gemini, EDI, and Nano Banana directly on the platform. You'll also have specialized assistants, a prompt library, and image generation integrated into the same workflow, without depending on multiple tools or separate subscriptions.",
      "This way, you keep all Premium benefits and expand your experience with a more complete set of AI tools.",
      "Would you like to accept this offer?"
    ],
    "fr": [
      "Avant de procéder au remboursement de ton achat Premium de 29 US$, nous souhaitons te présenter une alternative exclusive pour profiter encore davantage des ressources d'{BRAND}.",
      "En conservant Premium, nous activerons l'AI Pack comme avantage inclus dans ton abonnement, disponible tant que celui-ci reste actif.",
      "Avec l'AI Pack, tu pourras utiliser ChatGPT, Grok, Gemini, EDI et Nano Banana directement sur la plateforme. Tu bénéficieras également d'assistants spécialisés, d'une bibliothèque de prompts et de la génération d'images intégrée dans un même espace, sans avoir besoin de plusieurs outils ou abonnements distincts.",
      "Tu conserveras ainsi tous les avantages Premium et profiteras d'un ensemble plus complet d'outils d'IA.",
      "Souhaites-tu accepter cette offre ?"
    ],
    "pt": [
      "Antes de seguir com o reembolso do Premium de US$ 29, queremos apresentar uma alternativa exclusiva para que você aproveite ainda mais os recursos da {BRAND}.",
      "Ao manter o Premium, ativaremos o AI Pack como um benefício incluído no seu plano, disponível enquanto sua assinatura estiver ativa.",
      "Com o AI Pack, você poderá usar ChatGPT, Grok, Gemini, EDI e Nano Banana diretamente na plataforma. Também terá assistentes especializados, uma biblioteca de prompts e geração de imagens integrados no mesmo fluxo, sem depender de várias ferramentas ou assinaturas diferentes.",
      "Assim, você mantém todos os benefícios do Premium e amplia sua experiência com um conjunto mais completo de ferramentas de IA.",
      "Você gostaria de aceitar esta oferta?"
    ],
    "hi": [
      "US$ 29 की Premium खरीदारी का रिफ़ंड करने से पहले, हम आपके सामने एक एक्सक्लूसिव विकल्प रखना चाहते हैं, ताकि आपको {BRAND} से और भी ज़्यादा फ़ायदा मिल सके।",
      "Premium बनाए रखने पर, हम आपके प्लान में शामिल फ़ायदे के रूप में AI Pack चालू कर देंगे, जो आपका सब्सक्रिप्शन सक्रिय रहने तक उपलब्ध रहेगा।",
      "AI Pack के साथ, आप प्लेटफ़ॉर्म पर ही सीधे ChatGPT, Grok, Gemini, EDI और Nano Banana इस्तेमाल कर पाएँगे। साथ ही, आपको स्पेशलाइज़्ड असिस्टेंट, प्रॉम्प्ट लाइब्रेरी और इमेज जनरेशन भी एक ही वर्कफ़्लो में मिलेंगे — कई टूल्स या अलग-अलग सब्सक्रिप्शन पर निर्भर हुए बिना।",
      "इस तरह, आप Premium के सभी फ़ायदे बनाए रखते हैं और AI टूल्स के ज़्यादा पूरे सेट के साथ अपना अनुभव और बेहतर बनाते हैं।",
      "क्या आप यह ऑफ़र स्वीकार करना चाहेंगे?"
    ],
    "it": [
      "Prima di procedere con il rimborso dell'acquisto di Premium da US$ 29, vorremmo presentarti un'alternativa esclusiva per farti ottenere ancora più valore da {BRAND}.",
      "Se mantieni Premium, attiveremo l'AI Pack come vantaggio incluso nel tuo piano, disponibile finché il tuo abbonamento resta attivo.",
      "Con l'AI Pack potrai usare ChatGPT, Grok, Gemini, EDI e Nano Banana direttamente sulla piattaforma. Avrai anche assistenti specializzati, una libreria di prompt e la generazione di immagini integrate nello stesso flusso di lavoro, senza dipendere da più strumenti o da abbonamenti separati.",
      "In questo modo mantieni tutti i vantaggi di Premium e ampli la tua esperienza con un set più completo di strumenti di IA.",
      "Vuoi accettare questa offerta?"
    ],
    "ja": [
      "US$ 29のPremium購入分の返金手続きを進める前に、{BRAND}をさらにお得にご活用いただける限定のご提案をさせてください。",
      "Premiumを継続していただく場合、プランに含まれる特典としてAI Packを有効にいたします。サブスクリプションが有効な間は、いつでもご利用いただけます。",
      "AI Packでは、ChatGPT、Grok、Gemini、EDI、Nano Bananaをプラットフォーム上で直接ご利用いただけます。さらに、専門アシスタント、プロンプトライブラリ、画像生成も同じ流れの中で使えるため、複数のツールや別々のサブスクリプションに頼る必要はありません。",
      "これにより、Premiumの特典をすべて維持しながら、より充実したAIツールで体験を広げることができます。",
      "このオファーをお受けになりますか？"
    ],
    "pl": [
      "Zanim przejdziemy do zwrotu za zakup Premium za US$ 29, chcemy przedstawić Ci ekskluzywną alternatywę, dzięki której zyskasz w {BRAND} jeszcze więcej.",
      "Jeśli zachowasz Premium, aktywujemy AI Pack jako korzyść wliczoną w Twój plan, dostępną tak długo, jak Twoja subskrypcja pozostaje aktywna.",
      "Z AI Pack możesz korzystać z ChatGPT, Grok, Gemini, EDI i Nano Banana bezpośrednio na platformie. Zyskasz też wyspecjalizowanych asystentów, bibliotekę promptów i generowanie obrazów zintegrowane w jednym miejscu, bez polegania na wielu narzędziach czy osobnych subskrypcjach.",
      "W ten sposób zachowasz wszystkie korzyści Premium i poszerzysz swoje doświadczenie o pełniejszy zestaw narzędzi AI.",
      "Czy chcesz przyjąć tę ofertę?"
    ],
    "th": [
      "ก่อนที่เราจะดำเนินการคืนเงินสำหรับการซื้อ Premium ราคา US$ 29 เราขอนำเสนอทางเลือกพิเศษ เพื่อให้คุณได้รับความคุ้มค่าจาก {BRAND} มากยิ่งขึ้น",
      "หากคุณเก็บ Premium ไว้ เราจะเปิดใช้ AI Pack เป็นสิทธิประโยชน์ที่รวมอยู่ในแพ็กเกจของคุณ ใช้ได้ตลอดระยะเวลาที่การสมัครสมาชิกของคุณยังใช้งานอยู่",
      "ด้วย AI Pack คุณจะใช้ ChatGPT, Grok, Gemini, EDI และ Nano Banana ได้โดยตรงบนแพลตฟอร์ม นอกจากนี้ยังมีผู้ช่วยเฉพาะทาง คลังพรอมต์ และการสร้างภาพรวมอยู่ในขั้นตอนการทำงานเดียวกัน โดยไม่ต้องพึ่งเครื่องมือหลายตัวหรือสมัครสมาชิกแยกกัน",
      "ด้วยวิธีนี้ คุณจะยังได้รับสิทธิประโยชน์ทั้งหมดของ Premium และขยายประสบการณ์ของคุณด้วยชุดเครื่องมือ AI ที่ครบครันยิ่งขึ้น",
      "คุณต้องการรับข้อเสนอนี้หรือไม่"
    ],
    "ko": [
      "US$ 29 Premium 구매에 대한 환불을 진행하기 전에, {BRAND}에서 더 큰 가치를 누리실 수 있도록 전용 대안을 제안드리고 싶어요.",
      "Premium을 유지하시면, 구독이 활성 상태인 동안 요금제에 포함된 혜택으로 AI Pack을 활성화해 드려요.",
      "AI Pack으로 플랫폼에서 바로 ChatGPT, Grok, Gemini, EDI, Nano Banana를 사용하실 수 있어요. 또한 전문 어시스턴트, 프롬프트 라이브러리, 이미지 생성 기능이 하나의 작업 흐름에 통합되어 있어서, 여러 도구나 별도 구독에 의존하지 않으셔도 돼요.",
      "이렇게 하면 Premium의 모든 혜택을 그대로 유지하면서, 더 다양한 AI 도구로 경험을 넓히실 수 있어요.",
      "이 제안을 받으시겠어요?"
    ],
    "de": [
      "Bevor wir die Rückerstattung deines Premium-Kaufs über 29 US$ bearbeiten, möchten wir dir eine exklusive Alternative anbieten, damit du die {BRAND}-Ressourcen noch besser nutzen kannst.",
      "Wenn du Premium behältst, aktivieren wir das AI Pack als enthaltenen Vorteil. Es bleibt verfügbar, solange dein Abonnement aktiv ist.",
      "Mit dem AI Pack kannst du ChatGPT, Grok, Gemini, EDI und Nano Banana direkt auf der Plattform verwenden. Außerdem erhältst du spezialisierte Assistenten, eine Prompt-Bibliothek und integrierte Bildgenerierung in einem gemeinsamen Arbeitsablauf, ohne mehrere separate Tools oder Abonnements zu benötigen.",
      "So behältst du alle Premium-Vorteile und erweiterst deine Möglichkeiten mit einem umfassenderen Set an KI-Werkzeugen.",
      "Möchtest du dieses Angebot annehmen?"
    ]
  },
  "O4": {
    "es": [
      "Entendemos tu solicitud y queremos presentarte una alternativa especial totalmente GRATUITA para que puedas aprovechar al máximo {BRAND}.",
      "En lugar de procesar el reembolso, podemos activar estos beneficios exclusivos:",
      "🎓 {OFFER_MONTHS} meses de acceso completo — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiales de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valor total: US$ {OFFER_O4_TOTAL}\nTú pagas: US$ 0",
      "Podrás continuar tus estudios, aprovechar los recursos avanzados de Premium y las herramientas del AI Pack, obtener certificados que refuercen tu formación en IA y recibir el e-book exclusivo sin costo.",
      "¿Te gustaría aceptar esta oferta?"
    ],
    "en": [
      "We understand your request and would like to present a special, completely FREE alternative so you can get the most out of {BRAND}.",
      "Instead of processing the refund, we can activate these exclusive benefits:",
      "🎓 {OFFER_MONTHS} months of full access — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Official AI Certificates — US$ {OFFER_CERT_PRICE}\n📘 Exclusive e-book — US$ {OFFER_EBOOK_PRICE}",
      "Total value: US$ {OFFER_O4_TOTAL}\nYou pay: US$ 0",
      "You can continue your studies, enjoy Premium's advanced resources and AI Pack tools, earn certificates that strengthen your AI knowledge, and receive the exclusive e-book at no cost.",
      "Would you like to accept this offer?"
    ],
    "fr": [
      "Nous comprenons ta demande et souhaitons te proposer une alternative entièrement GRATUITE pour profiter au maximum d'{BRAND}.",
      "Au lieu de procéder au remboursement, nous pouvons activer ces avantages exclusifs :",
      "🎓 {OFFER_MONTHS} mois d'accès complet — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificats Officiels en IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusif — US$ {OFFER_EBOOK_PRICE}",
      "Valeur totale : US$ {OFFER_O4_TOTAL}\nTu paies : US$ 0",
      "Tu pourras poursuivre tes études, profiter des ressources avancées de Premium et des outils de l'AI Pack, obtenir des certificats renforçant ta formation en IA et recevoir l'e-book exclusif gratuitement.",
      "Souhaites-tu accepter cette offre ?"
    ],
    "pt": [
      "Entendemos a sua solicitação e queremos apresentar uma alternativa especial totalmente GRATUITA para que você aproveite ao máximo a {BRAND}.",
      "Em vez de processar o reembolso, podemos ativar estes benefícios exclusivos:",
      "🎓 {OFFER_MONTHS} meses de acesso completo — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiais de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valor total: US$ {OFFER_O4_TOTAL}\nVocê paga: US$ 0",
      "Você poderá continuar seus estudos, aproveitar os recursos avançados do Premium e as ferramentas do AI Pack, obter certificados que fortalecem sua formação em IA e receber o e-book exclusivo sem custo.",
      "Você gostaria de aceitar esta oferta?"
    ],
    "hi": [
      "हम आपका अनुरोध समझते हैं और आपके सामने एक खास, बिल्कुल मुफ़्त विकल्प रखना चाहते हैं, ताकि आप {BRAND} का पूरा फ़ायदा उठा सकें।",
      "रिफ़ंड प्रोसेस करने के बजाय, हम आपके लिए ये एक्सक्लूसिव फ़ायदे चालू कर सकते हैं:",
      "🎓 {OFFER_MONTHS} महीने का पूरा एक्सेस — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 AI के 12 आधिकारिक सर्टिफ़िकेट — US$ {OFFER_CERT_PRICE}\n📘 एक्सक्लूसिव ई-बुक — US$ {OFFER_EBOOK_PRICE}",
      "कुल मूल्य: US$ {OFFER_O4_TOTAL}\nआप चुकाएँगे: US$ 0",
      "आप अपनी पढ़ाई जारी रख सकते हैं, Premium के एडवांस्ड फ़ीचर्स और AI Pack के टूल्स का आनंद ले सकते हैं, AI में आपकी जानकारी को मज़बूत करने वाले सर्टिफ़िकेट पा सकते हैं, और एक्सक्लूसिव ई-बुक भी बिना किसी शुल्क के पा सकते हैं।",
      "क्या आप यह ऑफ़र स्वीकार करना चाहेंगे?"
    ],
    "it": [
      "Comprendiamo la tua richiesta e vorremmo presentarti un'alternativa speciale, completamente GRATUITA, per farti sfruttare al massimo {BRAND}.",
      "Invece di procedere con il rimborso, possiamo attivare questi vantaggi esclusivi:",
      "🎓 {OFFER_MONTHS} mesi di accesso completo — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificati ufficiali di IA — US$ {OFFER_CERT_PRICE}\n📘 E-book esclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valore totale: US$ {OFFER_O4_TOTAL}\nTu paghi: US$ 0",
      "Potrai continuare i tuoi studi, usare le risorse avanzate di Premium e gli strumenti dell'AI Pack, ottenere certificati che rafforzano le tue conoscenze di IA e ricevere l'e-book esclusivo senza alcun costo.",
      "Vuoi accettare questa offerta?"
    ],
    "ja": [
      "ご要望を承りました。{BRAND}を最大限にご活用いただけるよう、完全に無料の特別なご提案をさせてください。",
      "返金手続きの代わりに、以下の限定特典を有効にすることができます：",
      "🎓 {OFFER_MONTHS}か月間のフルアクセス — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT}種類のAI公式修了証 — US$ {OFFER_CERT_PRICE}\n📘 限定電子書籍 — US$ {OFFER_EBOOK_PRICE}",
      "合計価値：US$ {OFFER_O4_TOTAL}\nお支払い額：US$ 0",
      "学習を続けながら、Premiumの高度な機能とAI Packのツールをご利用いただき、AIの知識を高める修了証を獲得し、限定電子書籍も無料で受け取れます。",
      "このオファーをお受けになりますか？"
    ],
    "pl": [
      "Rozumiemy Twoją prośbę i chcemy przedstawić Ci specjalną, całkowicie DARMOWĄ alternatywę, dzięki której wyciągniesz z {BRAND} jak najwięcej.",
      "Zamiast dokonywać zwrotu, możemy aktywować te ekskluzywne korzyści:",
      "🎓 {OFFER_MONTHS} miesiące pełnego dostępu — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} oficjalnych certyfikatów AI — US$ {OFFER_CERT_PRICE}\n📘 Ekskluzywny e-book — US$ {OFFER_EBOOK_PRICE}",
      "Łączna wartość: US$ {OFFER_O4_TOTAL}\nPłacisz: US$ 0",
      "Możesz kontynuować naukę, korzystać z zaawansowanych funkcji Premium i narzędzi AI Pack, zdobyć certyfikaty, które wzmocnią Twoją wiedzę o AI, i otrzymać ekskluzywny e-book bez żadnych kosztów.",
      "Czy chcesz przyjąć tę ofertę?"
    ],
    "th": [
      "เราเข้าใจคำขอของคุณ และขอเสนอทางเลือกพิเศษที่ฟรีทั้งหมด เพื่อให้คุณได้รับประโยชน์จาก {BRAND} อย่างเต็มที่",
      "แทนที่จะดำเนินการคืนเงิน เราสามารถเปิดใช้สิทธิประโยชน์พิเศษเหล่านี้ให้คุณ:",
      "🎓 สิทธิ์เข้าใช้งานเต็มรูปแบบ {OFFER_MONTHS} เดือน — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 ใบรับรอง AI อย่างเป็นทางการ 12 ใบ — US$ {OFFER_CERT_PRICE}\n📘 อีบุ๊กสุดพิเศษ — US$ {OFFER_EBOOK_PRICE}",
      "มูลค่ารวม: US$ {OFFER_O4_TOTAL}\nคุณจ่าย: US$ 0",
      "คุณจะเรียนต่อได้ ใช้ฟีเจอร์ขั้นสูงของ Premium และเครื่องมือของ AI Pack ได้รับใบรับรองที่ช่วยเสริมความรู้ด้าน AI ของคุณ และได้รับอีบุ๊กสุดพิเศษโดยไม่มีค่าใช้จ่าย",
      "คุณต้องการรับข้อเสนอนี้หรือไม่"
    ],
    "ko": [
      "요청하신 내용을 잘 이해했어요. {BRAND}를 최대한 활용하실 수 있도록 완전히 무료인 특별한 대안을 제안드리고 싶어요.",
      "환불을 진행하는 대신, 다음 전용 혜택을 활성화해 드릴 수 있어요:",
      "🎓 {OFFER_MONTHS}개월 전체 이용 권한 — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 공식 AI 수료증 12개 — US$ {OFFER_CERT_PRICE}\n📘 전용 전자책 — US$ {OFFER_EBOOK_PRICE}",
      "총 가치: US$ {OFFER_O4_TOTAL}\n결제 금액: US$ 0",
      "학습을 계속 이어 가고, Premium의 고급 기능과 AI Pack 도구를 누리고, AI 지식을 높여 줄 수료증을 받고, 전용 전자책까지 무료로 받으실 수 있어요.",
      "이 제안을 받으시겠어요?"
    ],
    "de": [
      "Wir verstehen deine Anfrage und möchten dir eine besondere, vollständig KOSTENLOSE Alternative anbieten, damit du {BRAND} optimal nutzen kannst.",
      "Anstelle der Rückerstattung können wir diese exklusiven Vorteile freischalten:",
      "🎓 {OFFER_MONTHS} Monate vollständiger Zugang — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} offizielle KI-Zertifikate — US$ {OFFER_CERT_PRICE}\n📘 Exklusives E-Book — US$ {OFFER_EBOOK_PRICE}",
      "Gesamtwert: US$ {OFFER_O4_TOTAL}\nDu zahlst: US$ 0",
      "Du kannst deine Ausbildung fortsetzen, die erweiterten Premium-Ressourcen und AI-Pack-Werkzeuge nutzen, Zertifikate erwerben, die deine KI-Kenntnisse stärken, und das exklusive E-Book kostenlos erhalten.",
      "Möchtest du dieses Angebot annehmen?"
    ]
  }
};

export const PVENDAS_EXTRA: Record<'PC' | 'O1' | 'O2' | 'O3' | 'RS', Record<ExtraLang, string[]>> = {
  "PC": {
    "pt": [
      "Não conseguimos localizar uma compra associada ao e-mail usado para entrar em contato conosco. É possível que ela tenha sido registrada com outro e-mail ou que tenha ocorrido um erro de digitação.",
      "Para ajudar a localizar o seu pagamento, precisamos que você envie a imagem do comprovante de pagamento (print ou foto) junto com os seguintes dados:",
      "1- ID da transação ou recibo.\n2- Data e hora do pagamento.\n3- Valor pago e moeda.\n4- Últimos quatro dígitos do cartão usado.\n5- Possíveis e-mails usados na compra.\n6- Nome completo do titular.",
      "Com a imagem do comprovante e essas informações, poderemos analisar o seu caso."
    ],
    "hi": [
      "जिस ईमेल पते से आपने हमसे संपर्क किया है, उससे जुड़ी कोई खरीदारी हमें नहीं मिली। हो सकता है कि कोई दूसरा ईमेल इस्तेमाल हुआ हो या रजिस्ट्रेशन के समय टाइपिंग में कोई गलती हो गई हो।",
      "आपका पेमेंट ढूँढने में हमारी मदद के लिए, कृपया पेमेंट की रसीद की इमेज (स्क्रीनशॉट या फ़ोटो) के साथ ये जानकारी भेजें:",
      "1- ट्रांज़ैक्शन या रसीद की ID।\n2- पेमेंट की तारीख और समय।\n3- चुकाई गई राशि और मुद्रा (करेंसी)।\n4- इस्तेमाल किए गए कार्ड के आख़िरी चार अंक।\n5- खरीदारी के लिए इस्तेमाल किए गए संभावित ईमेल पते।\n6- अकाउंट होल्डर का पूरा नाम।",
      "रसीद की इमेज और इस जानकारी के साथ, हम आपके मामले की जाँच कर पाएँगे।"
    ],
    "it": [
      "Non siamo riusciti a trovare un acquisto associato all'indirizzo e-mail con cui ci hai contattato. È possibile che sia stato usato un indirizzo e-mail diverso o che ci sia stato un errore di battitura durante la registrazione.",
      "Per aiutarci a trovare il tuo pagamento, inviaci un'immagine della ricevuta di pagamento (screenshot o foto) insieme alle seguenti informazioni:",
      "1- ID della transazione o della ricevuta.\n2- Data e ora del pagamento.\n3- Importo pagato e valuta.\n4- Ultime quattro cifre della carta usata.\n5- Possibili indirizzi e-mail usati per l'acquisto.\n6- Nome completo del titolare dell'account.",
      "Con l'immagine della ricevuta e queste informazioni potremo esaminare il tuo caso."
    ],
    "ja": [
      "お問い合わせいただいたメールアドレスに紐づくご購入が見つかりませんでした。別のメールアドレスを使用された可能性や、登録時に入力ミスがあった可能性があります。",
      "お支払いを確認するため、お支払いの領収書の画像（スクリーンショットまたは写真）と、以下の情報をあわせてお送りください：",
      "1- 取引IDまたは領収書ID。\n2- お支払いの日時。\n3- お支払い金額と通貨。\n4- ご使用のカード番号の下4桁。\n5- ご購入に使用した可能性のあるメールアドレス。\n6- 名義人の氏名（フルネーム）。",
      "領収書の画像とこれらの情報をいただければ、お客様のケースを確認いたします。"
    ],
    "pl": [
      "Nie udało nam się znaleźć zakupu powiązanego z adresem e-mail, z którego do nas piszesz. Możliwe, że użyto innego adresu e-mail lub podczas rejestracji wystąpiła literówka.",
      "Aby pomóc nam odnaleźć Twoją płatność, prześlij nam zdjęcie potwierdzenia płatności (zrzut ekranu lub fotografię) wraz z następującymi informacjami:",
      "1- Identyfikator transakcji lub potwierdzenia.\n2- Data i godzina płatności.\n3- Zapłacona kwota i waluta.\n4- Ostatnie cztery cyfry użytej karty.\n5- Adresy e-mail, które mogły zostać użyte przy zakupie.\n6- Imię i nazwisko posiadacza konta.",
      "Dzięki zdjęciu potwierdzenia i tym informacjom będziemy mogli przeanalizować Twoją sprawę."
    ],
    "th": [
      "เราไม่พบการซื้อที่ผูกกับอีเมลที่คุณใช้ติดต่อเรา เป็นไปได้ว่ามีการใช้อีเมลอื่น หรือพิมพ์อีเมลผิดตอนลงทะเบียน",
      "เพื่อช่วยให้เราค้นหาการชำระเงินของคุณได้ โปรดส่งภาพใบเสร็จการชำระเงิน (ภาพหน้าจอหรือรูปถ่าย) พร้อมข้อมูลต่อไปนี้:",
      "1- รหัสธุรกรรมหรือหมายเลขใบเสร็จ\n2- วันที่และเวลาที่ชำระเงิน\n3- จำนวนเงินที่ชำระและสกุลเงิน\n4- เลข 4 หลักสุดท้ายของบัตรที่ใช้\n5- อีเมลที่อาจใช้ในการซื้อ\n6- ชื่อ-นามสกุลของเจ้าของบัญชี",
      "เมื่อได้รับภาพใบเสร็จและข้อมูลเหล่านี้ เราจะตรวจสอบกรณีของคุณได้"
    ],
    "ko": [
      "문의하신 이메일 주소로 연결된 구매 내역을 찾지 못했어요. 다른 이메일을 사용하셨거나 가입할 때 입력 오류가 있었을 수 있어요.",
      "결제 내역을 찾을 수 있도록, 결제 영수증 이미지(스크린샷 또는 사진)와 함께 다음 정보를 보내 주세요:",
      "1- 거래 번호 또는 영수증 번호.\n2- 결제 날짜와 시간.\n3- 결제 금액과 통화.\n4- 사용하신 카드의 마지막 4자리.\n5- 구매에 사용하셨을 수 있는 이메일 주소.\n6- 명의자의 성명.",
      "영수증 이미지와 이 정보를 받으면 고객님의 건을 검토해 드릴게요."
    ],
    "de": [
      "Wir konnten keinen Kauf finden, der mit der E-Mail-Adresse verknüpft ist, über die du uns kontaktiert hast. Möglicherweise wurde eine andere Adresse verwendet oder bei der Eingabe ist ein Fehler aufgetreten.",
      "Damit wir deine Zahlung finden können, schick uns bitte ein Bild des Zahlungsbelegs (Screenshot oder Foto) zusammen mit folgenden Angaben:",
      "1- Transaktions-ID oder Belegnummer.\n2- Datum und Uhrzeit der Zahlung.\n3- Gezahlter Betrag und Währung.\n4- Letzte vier Ziffern der verwendeten Karte.\n5- Mögliche E-Mail-Adressen, die beim Kauf verwendet wurden.\n6- Vollständiger Name des Kontoinhabers.",
      "Mit dem Bild des Belegs und diesen Angaben können wir deinen Fall prüfen."
    ]
  },
  "O1": {
    "pt": [
      "Entendemos a sua solicitação e queremos apresentar uma alternativa especial totalmente GRATUITA para que você aproveite ao máximo a {BRAND}.",
      "Em vez de processar o reembolso, podemos ativar estes benefícios exclusivos para você:",
      "🎓 {OFFER_MONTHS} meses de acesso completo — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiais de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valor total: US$ {OFFER_O1_TOTAL}\nVocê paga: US$ 0",
      "Você poderá continuar aprendendo por {OFFER_MONTHS} meses, aproveitar os recursos adicionais do Premium, obter certificados que fortalecem sua formação em IA e receber o e-book exclusivo sem nenhum custo.",
      "Você gostaria de aceitar esta oferta?"
    ],
    "hi": [
      "हम आपका अनुरोध समझते हैं और आपके सामने एक खास, बिल्कुल मुफ़्त विकल्प रखना चाहते हैं, ताकि आप {BRAND} का पूरा फ़ायदा उठा सकें।",
      "रिफ़ंड प्रोसेस करने के बजाय, हम आपके लिए ये एक्सक्लूसिव फ़ायदे चालू कर सकते हैं:",
      "🎓 {OFFER_MONTHS} महीने का पूरा एक्सेस — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 AI के 12 आधिकारिक सर्टिफ़िकेट — US$ {OFFER_CERT_PRICE}\n📘 एक्सक्लूसिव ई-बुक — US$ {OFFER_EBOOK_PRICE}",
      "कुल मूल्य: US$ {OFFER_O1_TOTAL}\nआप चुकाएँगे: US$ 0",
      "आप {OFFER_MONTHS} महीने तक सीखना जारी रख सकते हैं, Premium के अतिरिक्त फ़ीचर्स का आनंद ले सकते हैं, AI में आपकी जानकारी को मज़बूत करने वाले सर्टिफ़िकेट पा सकते हैं, और बिना किसी अतिरिक्त शुल्क के एक्सक्लूसिव ई-बुक भी पा सकते हैं।",
      "क्या आप यह ऑफ़र स्वीकार करना चाहेंगे?"
    ],
    "it": [
      "Comprendiamo la tua richiesta e vorremmo presentarti un'alternativa speciale, completamente GRATUITA, per farti sfruttare al massimo {BRAND}.",
      "Invece di procedere con il rimborso, possiamo attivare per te questi vantaggi esclusivi:",
      "🎓 {OFFER_MONTHS} mesi di accesso completo — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificati ufficiali di IA — US$ {OFFER_CERT_PRICE}\n📘 E-book esclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valore totale: US$ {OFFER_O1_TOTAL}\nTu paghi: US$ 0",
      "Potrai continuare a imparare per {OFFER_MONTHS} mesi, usare le risorse aggiuntive di Premium, ottenere certificati che rafforzano le tue conoscenze di IA e ricevere l'e-book esclusivo senza costi aggiuntivi.",
      "Vuoi accettare questa offerta?"
    ],
    "ja": [
      "ご要望を承りました。{BRAND}を最大限にご活用いただけるよう、完全に無料の特別なご提案をさせてください。",
      "返金手続きの代わりに、以下の限定特典を有効にすることができます：",
      "🎓 {OFFER_MONTHS}か月間のフルアクセス — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT}種類のAI公式修了証 — US$ {OFFER_CERT_PRICE}\n📘 限定電子書籍 — US$ {OFFER_EBOOK_PRICE}",
      "合計価値：US$ {OFFER_O1_TOTAL}\nお支払い額：US$ 0",
      "{OFFER_MONTHS}か月間学習を続けられるほか、Premiumの追加機能をご利用いただき、AIの知識を高める修了証を獲得し、限定電子書籍も追加料金なしで受け取れます。",
      "このオファーをお受けになりますか？"
    ],
    "pl": [
      "Rozumiemy Twoją prośbę i chcemy przedstawić Ci specjalną, całkowicie DARMOWĄ alternatywę, dzięki której wyciągniesz z {BRAND} jak najwięcej.",
      "Zamiast dokonywać zwrotu, możemy aktywować dla Ciebie te ekskluzywne korzyści:",
      "🎓 {OFFER_MONTHS} miesiące pełnego dostępu — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} oficjalnych certyfikatów AI — US$ {OFFER_CERT_PRICE}\n📘 Ekskluzywny e-book — US$ {OFFER_EBOOK_PRICE}",
      "Łączna wartość: US$ {OFFER_O1_TOTAL}\nPłacisz: US$ 0",
      "Możesz kontynuować naukę przez {OFFER_MONTHS} miesiące, korzystać z dodatkowych funkcji Premium, zdobyć certyfikaty, które wzmocnią Twoją wiedzę o AI, i otrzymać ekskluzywny e-book bez dodatkowych kosztów.",
      "Czy chcesz przyjąć tę ofertę?"
    ],
    "th": [
      "เราเข้าใจคำขอของคุณ และขอเสนอทางเลือกพิเศษที่ฟรีทั้งหมด เพื่อให้คุณได้รับประโยชน์จาก {BRAND} อย่างเต็มที่",
      "แทนที่จะดำเนินการคืนเงิน เราสามารถเปิดใช้สิทธิประโยชน์พิเศษเหล่านี้ให้คุณ:",
      "🎓 สิทธิ์เข้าใช้งานเต็มรูปแบบ {OFFER_MONTHS} เดือน — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 ใบรับรอง AI อย่างเป็นทางการ 12 ใบ — US$ {OFFER_CERT_PRICE}\n📘 อีบุ๊กสุดพิเศษ — US$ {OFFER_EBOOK_PRICE}",
      "มูลค่ารวม: US$ {OFFER_O1_TOTAL}\nคุณจ่าย: US$ 0",
      "คุณจะเรียนต่อได้อีก {OFFER_MONTHS} เดือน ใช้ฟีเจอร์เพิ่มเติมของ Premium ได้รับใบรับรองที่ช่วยเสริมความรู้ด้าน AI ของคุณ และได้รับอีบุ๊กสุดพิเศษโดยไม่มีค่าใช้จ่ายเพิ่มเติม",
      "คุณต้องการรับข้อเสนอนี้หรือไม่"
    ],
    "ko": [
      "요청하신 내용을 잘 이해했어요. {BRAND}를 최대한 활용하실 수 있도록 완전히 무료인 특별한 대안을 제안드리고 싶어요.",
      "환불을 진행하는 대신, 다음 전용 혜택을 활성화해 드릴 수 있어요:",
      "🎓 {OFFER_MONTHS}개월 전체 이용 권한 — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 공식 AI 수료증 12개 — US$ {OFFER_CERT_PRICE}\n📘 전용 전자책 — US$ {OFFER_EBOOK_PRICE}",
      "총 가치: US$ {OFFER_O1_TOTAL}\n결제 금액: US$ 0",
      "{OFFER_MONTHS}개월 동안 학습을 이어 가고, Premium의 추가 기능을 누리고, AI 지식을 높여 줄 수료증을 받고, 전용 전자책까지 추가 비용 없이 받으실 수 있어요.",
      "이 제안을 받으시겠어요?"
    ],
    "de": [
      "Wir verstehen deine Anfrage und möchten dir eine besondere, vollständig KOSTENLOSE Alternative anbieten, damit du {BRAND} optimal nutzen kannst.",
      "Anstelle der Rückerstattung können wir diese exklusiven Vorteile freischalten:",
      "🎓 {OFFER_MONTHS} Monate vollständiger Zugang — US$ {OFFER_ACCESS_PRICE}\n⭐ {BRAND} Premium — US$ {OFFER_PREMIUM_PRICE}\n🏆 {OFFER_CERT_COUNT} offizielle KI-Zertifikate — US$ {OFFER_CERT_PRICE}\n📘 Exklusives E-Book — US$ {OFFER_EBOOK_PRICE}",
      "Gesamtwert: US$ {OFFER_O1_TOTAL}\nDu zahlst: US$ 0",
      "Du kannst {OFFER_MONTHS} Monate weiterlernen, die zusätzlichen Premium-Ressourcen nutzen, Zertifikate erwerben, die deine KI-Kenntnisse stärken, und das exklusive E-Book kostenlos erhalten.",
      "Möchtest du dieses Angebot annehmen?"
    ]
  },
  "O2": {
    "pt": [
      "Entendemos a sua solicitação e queremos apresentar uma alternativa especial totalmente GRATUITA para que você aproveite ao máximo a {BRAND}.",
      "Em vez de processar o reembolso, podemos ativar estes benefícios exclusivos:",
      "🎓 {OFFER_MONTHS} meses de acesso completo — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiais de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valor total: US$ {OFFER_O2_TOTAL}\nVocê paga: US$ 0",
      "Você poderá continuar estudando por {OFFER_MONTHS} meses, usar as ferramentas integradas do AI Pack, obter certificados que fortalecem sua especialização em IA e receber o e-book exclusivo sem pagar nada por esses benefícios.",
      "Você gostaria de aceitar esta oferta?"
    ],
    "hi": [
      "हम आपका अनुरोध समझते हैं और आपके सामने एक खास, बिल्कुल मुफ़्त विकल्प रखना चाहते हैं, ताकि आप {BRAND} का पूरा फ़ायदा उठा सकें।",
      "रिफ़ंड प्रोसेस करने के बजाय, हम आपके लिए ये एक्सक्लूसिव फ़ायदे चालू कर सकते हैं:",
      "🎓 {OFFER_MONTHS} महीने का पूरा एक्सेस — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 AI के 12 आधिकारिक सर्टिफ़िकेट — US$ {OFFER_CERT_PRICE}\n📘 एक्सक्लूसिव ई-बुक — US$ {OFFER_EBOOK_PRICE}",
      "कुल मूल्य: US$ {OFFER_O2_TOTAL}\nआप चुकाएँगे: US$ 0",
      "आप {OFFER_MONTHS} महीने तक पढ़ाई जारी रख सकते हैं, AI Pack के इंटीग्रेटेड टूल्स इस्तेमाल कर सकते हैं, AI में आपकी विशेषज्ञता को मज़बूत करने वाले सर्टिफ़िकेट पा सकते हैं, और इन फ़ायदों के लिए बिना कुछ चुकाए एक्सक्लूसिव ई-बुक भी पा सकते हैं।",
      "क्या आप यह ऑफ़र स्वीकार करना चाहेंगे?"
    ],
    "it": [
      "Comprendiamo la tua richiesta e vorremmo presentarti un'alternativa speciale, completamente GRATUITA, per farti sfruttare al massimo {BRAND}.",
      "Invece di procedere con il rimborso, possiamo attivare questi vantaggi esclusivi:",
      "🎓 {OFFER_MONTHS} mesi di accesso completo — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificati ufficiali di IA — US$ {OFFER_CERT_PRICE}\n📘 E-book esclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valore totale: US$ {OFFER_O2_TOTAL}\nTu paghi: US$ 0",
      "Potrai continuare a studiare per {OFFER_MONTHS} mesi, usare gli strumenti integrati dell'AI Pack, ottenere certificati che rafforzano la tua specializzazione in IA e ricevere l'e-book esclusivo senza pagare nulla per questi vantaggi.",
      "Vuoi accettare questa offerta?"
    ],
    "ja": [
      "ご要望を承りました。{BRAND}を最大限にご活用いただけるよう、完全に無料の特別なご提案をさせてください。",
      "返金手続きの代わりに、以下の限定特典を有効にすることができます：",
      "🎓 {OFFER_MONTHS}か月間のフルアクセス — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT}種類のAI公式修了証 — US$ {OFFER_CERT_PRICE}\n📘 限定電子書籍 — US$ {OFFER_EBOOK_PRICE}",
      "合計価値：US$ {OFFER_O2_TOTAL}\nお支払い額：US$ 0",
      "{OFFER_MONTHS}か月間学習を続けられるほか、AI Packの統合ツールを使い、AI分野の専門性を高める修了証を獲得し、限定電子書籍も受け取れます。これらの特典に費用は一切かかりません。",
      "このオファーをお受けになりますか？"
    ],
    "pl": [
      "Rozumiemy Twoją prośbę i chcemy przedstawić Ci specjalną, całkowicie DARMOWĄ alternatywę, dzięki której wyciągniesz z {BRAND} jak najwięcej.",
      "Zamiast dokonywać zwrotu, możemy aktywować te ekskluzywne korzyści:",
      "🎓 {OFFER_MONTHS} miesiące pełnego dostępu — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} oficjalnych certyfikatów AI — US$ {OFFER_CERT_PRICE}\n📘 Ekskluzywny e-book — US$ {OFFER_EBOOK_PRICE}",
      "Łączna wartość: US$ {OFFER_O2_TOTAL}\nPłacisz: US$ 0",
      "Możesz kontynuować naukę przez {OFFER_MONTHS} miesiące, korzystać ze zintegrowanych narzędzi AI Pack, zdobyć certyfikaty, które wzmocnią Twoją specjalizację w AI, i otrzymać ekskluzywny e-book, nie płacąc nic za te korzyści.",
      "Czy chcesz przyjąć tę ofertę?"
    ],
    "th": [
      "เราเข้าใจคำขอของคุณ และขอเสนอทางเลือกพิเศษที่ฟรีทั้งหมด เพื่อให้คุณได้รับประโยชน์จาก {BRAND} อย่างเต็มที่",
      "แทนที่จะดำเนินการคืนเงิน เราสามารถเปิดใช้สิทธิประโยชน์พิเศษเหล่านี้ให้คุณ:",
      "🎓 สิทธิ์เข้าใช้งานเต็มรูปแบบ {OFFER_MONTHS} เดือน — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 ใบรับรอง AI อย่างเป็นทางการ 12 ใบ — US$ {OFFER_CERT_PRICE}\n📘 อีบุ๊กสุดพิเศษ — US$ {OFFER_EBOOK_PRICE}",
      "มูลค่ารวม: US$ {OFFER_O2_TOTAL}\nคุณจ่าย: US$ 0",
      "คุณจะเรียนต่อได้อีก {OFFER_MONTHS} เดือน ใช้เครื่องมือที่รวมอยู่ใน AI Pack ได้รับใบรับรองที่ช่วยเสริมความเชี่ยวชาญด้าน AI ของคุณ และได้รับอีบุ๊กสุดพิเศษ โดยไม่ต้องจ่ายอะไรเลยสำหรับสิทธิประโยชน์เหล่านี้",
      "คุณต้องการรับข้อเสนอนี้หรือไม่"
    ],
    "ko": [
      "요청하신 내용을 잘 이해했어요. {BRAND}를 최대한 활용하실 수 있도록 완전히 무료인 특별한 대안을 제안드리고 싶어요.",
      "환불을 진행하는 대신, 다음 전용 혜택을 활성화해 드릴 수 있어요:",
      "🎓 {OFFER_MONTHS}개월 전체 이용 권한 — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 공식 AI 수료증 12개 — US$ {OFFER_CERT_PRICE}\n📘 전용 전자책 — US$ {OFFER_EBOOK_PRICE}",
      "총 가치: US$ {OFFER_O2_TOTAL}\n결제 금액: US$ 0",
      "{OFFER_MONTHS}개월 동안 학습을 이어 가고, AI Pack의 통합 도구를 사용하고, AI 전문성을 높여 줄 수료증을 받고, 전용 전자책까지 받으실 수 있어요. 이 혜택에 대해서는 아무것도 결제하지 않으셔도 돼요.",
      "이 제안을 받으시겠어요?"
    ],
    "de": [
      "Wir verstehen deine Anfrage und möchten dir eine besondere, vollständig KOSTENLOSE Alternative anbieten, damit du {BRAND} optimal nutzen kannst.",
      "Anstelle der Rückerstattung können wir diese exklusiven Vorteile freischalten:",
      "🎓 {OFFER_MONTHS} Monate vollständiger Zugang — US$ {OFFER_ACCESS_PRICE}\n🤖 AI Pack — US$ {OFFER_AIPACK_PRICE}\n🏆 {OFFER_CERT_COUNT} offizielle KI-Zertifikate — US$ {OFFER_CERT_PRICE}\n📘 Exklusives E-Book — US$ {OFFER_EBOOK_PRICE}",
      "Gesamtwert: US$ {OFFER_O2_TOTAL}\nDu zahlst: US$ 0",
      "Du kannst {OFFER_MONTHS} Monate weiterlernen, die integrierten KI-Werkzeuge des AI Packs nutzen, Zertifikate erwerben, die deine Spezialisierung im Bereich KI stärken, und das exklusive E-Book kostenlos erhalten.",
      "Möchtest du dieses Angebot annehmen?"
    ]
  },
  "O3": {
    "pt": [
      "Entendemos a sua solicitação e queremos apresentar uma alternativa especial totalmente GRATUITA para que você aproveite ao máximo a {BRAND}.",
      "Em vez de processar o reembolso, podemos ativar estes benefícios exclusivos que preparamos especialmente para você:",
      "🎓 {OFFER_MONTHS} meses de acesso completo — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificados Oficiais de IA — US$ {OFFER_CERT_PRICE}\n📘 E-book exclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valor total: US$ {OFFER_O3_TOTAL}\nVocê paga: US$ 0",
      "Assim, você poderá continuar seus estudos por mais {OFFER_MONTHS} meses, obter certificados que fortalecem sua formação e especialização em inteligência artificial e receber um e-book exclusivo, sem pagar nada por esses benefícios.",
      "Queremos que você tenha a oportunidade de aproveitar ao máximo tudo o que a {BRAND} pode oferecer.",
      "Você gostaria de aceitar esta oferta especial totalmente GRATUITA?"
    ],
    "hi": [
      "हम आपका अनुरोध समझते हैं और आपके सामने एक खास, बिल्कुल मुफ़्त विकल्प रखना चाहते हैं, ताकि आप {BRAND} का पूरा फ़ायदा उठा सकें।",
      "रिफ़ंड प्रोसेस करने के बजाय, हम ये एक्सक्लूसिव फ़ायदे चालू कर सकते हैं, जो हमने ख़ास तौर पर आपके लिए तैयार किए हैं:",
      "🎓 {OFFER_MONTHS} महीने का पूरा एक्सेस — US$ {OFFER_ACCESS_PRICE}\n🏆 AI के 12 आधिकारिक सर्टिफ़िकेट — US$ {OFFER_CERT_PRICE}\n📘 एक्सक्लूसिव ई-बुक — US$ {OFFER_EBOOK_PRICE}",
      "कुल मूल्य: US$ {OFFER_O3_TOTAL}\nआप चुकाएँगे: US$ 0",
      "इस तरह, आप 3 और महीनों तक अपनी पढ़ाई जारी रख सकते हैं, ऐसे सर्टिफ़िकेट पा सकते हैं जो आर्टिफ़िशियल इंटेलिजेंस में आपकी ट्रेनिंग और विशेषज्ञता को मज़बूत करें, और एक एक्सक्लूसिव ई-बुक भी पा सकते हैं — इन फ़ायदों के लिए बिना कुछ चुकाए।",
      "हम चाहते हैं कि आपको {BRAND} की हर चीज़ का पूरा फ़ायदा उठाने का मौका मिले।",
      "क्या आप यह बिल्कुल मुफ़्त खास ऑफ़र स्वीकार करना चाहेंगे?"
    ],
    "it": [
      "Comprendiamo la tua richiesta e vorremmo presentarti un'alternativa speciale, completamente GRATUITA, per farti sfruttare al massimo {BRAND}.",
      "Invece di procedere con il rimborso, possiamo attivare questi vantaggi esclusivi che abbiamo preparato appositamente per te:",
      "🎓 {OFFER_MONTHS} mesi di accesso completo — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} Certificati ufficiali di IA — US$ {OFFER_CERT_PRICE}\n📘 E-book esclusivo — US$ {OFFER_EBOOK_PRICE}",
      "Valore totale: US$ {OFFER_O3_TOTAL}\nTu paghi: US$ 0",
      "In questo modo potrai continuare a studiare per altri {OFFER_MONTHS} mesi, ottenere certificati che rafforzano la tua formazione e la tua specializzazione nell'intelligenza artificiale e ricevere un e-book esclusivo, senza pagare nulla per questi vantaggi.",
      "Vogliamo che tu abbia l'opportunità di sfruttare al massimo tutto ciò che {BRAND} ha da offrirti.",
      "Vuoi accettare questa offerta speciale completamente GRATUITA?"
    ],
    "ja": [
      "ご要望を承りました。{BRAND}を最大限にご活用いただけるよう、完全に無料の特別なご提案をさせてください。",
      "返金手続きの代わりに、お客様のために特別にご用意した以下の限定特典を有効にすることができます：",
      "🎓 {OFFER_MONTHS}か月間のフルアクセス — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT}種類のAI公式修了証 — US$ {OFFER_CERT_PRICE}\n📘 限定電子書籍 — US$ {OFFER_EBOOK_PRICE}",
      "合計価値：US$ {OFFER_O3_TOTAL}\nお支払い額：US$ 0",
      "これにより、さらに{OFFER_MONTHS}か月間学習を続けられるほか、人工知能分野でのスキルと専門性を高める修了証を獲得し、限定電子書籍も受け取れます。これらの特典に費用は一切かかりません。",
      "{BRAND}が提供するすべてを存分に活用していただく機会を、ぜひお受け取りいただきたいと考えております。",
      "この完全無料の特別オファーをお受けになりますか？"
    ],
    "pl": [
      "Rozumiemy Twoją prośbę i chcemy przedstawić Ci specjalną, całkowicie DARMOWĄ alternatywę, dzięki której wyciągniesz z {BRAND} jak najwięcej.",
      "Zamiast dokonywać zwrotu, możemy aktywować te ekskluzywne korzyści, które przygotowaliśmy specjalnie dla Ciebie:",
      "🎓 {OFFER_MONTHS} miesiące pełnego dostępu — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} oficjalnych certyfikatów AI — US$ {OFFER_CERT_PRICE}\n📘 Ekskluzywny e-book — US$ {OFFER_EBOOK_PRICE}",
      "Łączna wartość: US$ {OFFER_O3_TOTAL}\nPłacisz: US$ 0",
      "Dzięki temu możesz kontynuować naukę przez kolejne {OFFER_MONTHS} miesiące, zdobyć certyfikaty, które wzmocnią Twoje kompetencje i specjalizację w dziedzinie sztucznej inteligencji, oraz otrzymać ekskluzywny e-book — nie płacąc nic za te korzyści.",
      "Chcemy dać Ci szansę, aby w pełni skorzystać ze wszystkiego, co oferuje {BRAND}.",
      "Czy chcesz przyjąć tę całkowicie DARMOWĄ ofertę specjalną?"
    ],
    "th": [
      "เราเข้าใจคำขอของคุณ และขอเสนอทางเลือกพิเศษที่ฟรีทั้งหมด เพื่อให้คุณได้รับประโยชน์จาก {BRAND} อย่างเต็มที่",
      "แทนที่จะดำเนินการคืนเงิน เราสามารถเปิดใช้สิทธิประโยชน์พิเศษเหล่านี้ที่เราเตรียมไว้เพื่อคุณโดยเฉพาะ:",
      "🎓 สิทธิ์เข้าใช้งานเต็มรูปแบบ {OFFER_MONTHS} เดือน — US$ {OFFER_ACCESS_PRICE}\n🏆 ใบรับรอง AI อย่างเป็นทางการ 12 ใบ — US$ {OFFER_CERT_PRICE}\n📘 อีบุ๊กสุดพิเศษ — US$ {OFFER_EBOOK_PRICE}",
      "มูลค่ารวม: US$ {OFFER_O3_TOTAL}\nคุณจ่าย: US$ 0",
      "ด้วยวิธีนี้ คุณจะเรียนต่อได้อีก {OFFER_MONTHS} เดือน ได้รับใบรับรองที่ช่วยเสริมการเรียนรู้และความเชี่ยวชาญด้านปัญญาประดิษฐ์ของคุณ และได้รับอีบุ๊กสุดพิเศษ โดยไม่ต้องจ่ายอะไรเลยสำหรับสิทธิประโยชน์เหล่านี้",
      "เราอยากให้คุณมีโอกาสใช้ทุกอย่างที่ {BRAND} มีให้ได้อย่างคุ้มค่าที่สุด",
      "คุณต้องการรับข้อเสนอพิเศษที่ฟรีทั้งหมดนี้หรือไม่"
    ],
    "ko": [
      "요청하신 내용을 잘 이해했어요. {BRAND}를 최대한 활용하실 수 있도록 완전히 무료인 특별한 대안을 제안드리고 싶어요.",
      "환불을 진행하는 대신, 고객님을 위해 특별히 준비한 다음 전용 혜택을 활성화해 드릴 수 있어요:",
      "🎓 {OFFER_MONTHS}개월 전체 이용 권한 — US$ {OFFER_ACCESS_PRICE}\n🏆 공식 AI 수료증 12개 — US$ {OFFER_CERT_PRICE}\n📘 전용 전자책 — US$ {OFFER_EBOOK_PRICE}",
      "총 가치: US$ {OFFER_O3_TOTAL}\n결제 금액: US$ 0",
      "이렇게 하면 {OFFER_MONTHS}개월 더 학습을 이어 가고, 인공지능 분야의 역량과 전문성을 높여 줄 수료증을 받고, 전용 전자책까지 받으실 수 있어요. 이 혜택에 대해서는 아무것도 결제하지 않으셔도 돼요.",
      "{BRAND}가 제공하는 모든 것을 충분히 누리실 기회를 드리고 싶어요.",
      "이 완전 무료 특별 제안을 받으시겠어요?"
    ],
    "de": [
      "Wir verstehen deine Anfrage und möchten dir eine besondere, vollständig KOSTENLOSE Alternative anbieten, damit du {BRAND} optimal nutzen kannst.",
      "Anstelle der Rückerstattung können wir diese exklusiven Vorteile freischalten, die wir speziell für dich vorbereitet haben:",
      "🎓 {OFFER_MONTHS} Monate vollständiger Zugang — US$ {OFFER_ACCESS_PRICE}\n🏆 {OFFER_CERT_COUNT} offizielle KI-Zertifikate — US$ {OFFER_CERT_PRICE}\n📘 Exklusives E-Book — US$ {OFFER_EBOOK_PRICE}",
      "Gesamtwert: US$ {OFFER_O3_TOTAL}\nDu zahlst: US$ 0",
      "So kannst du dein Studium 3 weitere Monate fortsetzen, Zertifikate erwerben, die deine Ausbildung und Spezialisierung im Bereich künstliche Intelligenz stärken, und ein exklusives E-Book erhalten – ohne für diese Vorteile etwas zu bezahlen.",
      "Wir möchten, dass du die Möglichkeit hast, alles, was {BRAND} dir bieten kann, optimal zu nutzen.",
      "Möchtest du dieses vollständig KOSTENLOSE Sonderangebot annehmen?"
    ]
  },
  "RS": {
    "pt": [
      "Entendemos a sua solicitação e queremos oferecer uma alternativa especial.",
      "Podemos fazer um reembolso de {RS_PERCENT}% do valor pago, para que você recupere a maior parte do seu investimento e, ao mesmo tempo, mantenha o acesso completo à {BRAND} até o fim do período que já pagou.",
      "Se você aceitar esta proposta, processaremos o reembolso de {RS_PERCENT}%. O valor será devolvido ao mesmo método de pagamento usado na compra em um prazo de {RS_BANK_MIN} a {RS_BANK_MAX} dias úteis. Esse prazo depende do seu banco e pode chegar a até {RS_BANK_LIMIT} dias.",
      "Você gostaria de aceitar esta solução?"
    ],
    "hi": [
      "हम आपका अनुरोध समझते हैं और आपको एक खास विकल्प देना चाहते हैं।",
      "हम आपकी चुकाई गई राशि का {RS_PERCENT}% रिफ़ंड कर सकते हैं, ताकि आप अपने निवेश का ज़्यादातर हिस्सा वापस पा सकें और जिस अवधि का भुगतान आप पहले ही कर चुके हैं, उसके अंत तक {BRAND} का पूरा एक्सेस बनाए रखें।",
      "अगर आप यह प्रस्ताव स्वीकार करते हैं, तो हम {RS_PERCENT}% रिफ़ंड प्रोसेस कर देंगे। राशि {RS_BANK_MIN} से {RS_BANK_MAX} कामकाजी दिनों के भीतर उसी पेमेंट तरीके पर लौटा दी जाएगी, जिससे खरीदारी की गई थी। यह समय आपके बैंक पर निर्भर करता है और इसमें {RS_BANK_LIMIT} दिन तक लग सकते हैं।",
      "क्या आप यह समाधान स्वीकार करना चाहेंगे?"
    ],
    "it": [
      "Comprendiamo la tua richiesta e vorremmo offrirti un'alternativa speciale.",
      "Possiamo rimborsarti il {RS_PERCENT}% dell'importo pagato, così recuperi la maggior parte del tuo investimento mantenendo l'accesso completo a {BRAND} fino alla fine del periodo che hai già pagato.",
      "Se accetti questa proposta, effettueremo il rimborso del {RS_PERCENT}%. L'importo verrà restituito sullo stesso metodo di pagamento usato per l'acquisto entro {RS_BANK_MIN}-{RS_BANK_MAX} giorni lavorativi. Questa tempistica dipende dalla tua banca e può richiedere fino a {RS_BANK_LIMIT} giorni.",
      "Vuoi accettare questa soluzione?"
    ],
    "ja": [
      "ご要望を承りました。特別なご提案がございます。",
      "お支払い金額の{RS_PERCENT}%を返金いたしますので、すでにお支払い済みの期間が終わるまで{BRAND}へのフルアクセスを維持したまま、金額の大部分を取り戻していただけます。",
      "このご提案をお受けいただける場合、{RS_PERCENT}%の返金手続きを行います。返金額は、{RS_BANK_MIN}〜{RS_BANK_MAX}営業日以内にご購入時と同じお支払い方法に戻ります。この期間はご利用の銀行によって異なり、最大{RS_BANK_LIMIT}日かかる場合があります。",
      "このご提案をお受けになりますか？"
    ],
    "pl": [
      "Rozumiemy Twoją prośbę i chcemy zaproponować Ci specjalną alternatywę.",
      "Możemy zwrócić {RS_PERCENT}% zapłaconej kwoty — odzyskasz większość swojej inwestycji i zachowasz pełny dostęp do {BRAND} do końca już opłaconego okresu.",
      "Jeśli przyjmiesz tę propozycję, zrealizujemy zwrot {RS_PERCENT}%. Kwota trafi na tę samą metodę płatności, której użyto przy zakupie, w terminie od {RS_BANK_MIN} do {RS_BANK_MAX} dni roboczych. Ten czas zależy od Twojego banku i może wynieść do {RS_BANK_LIMIT} dni.",
      "Czy chcesz przyjąć to rozwiązanie?"
    ],
    "th": [
      "เราเข้าใจคำขอของคุณ และขอเสนอทางเลือกพิเศษให้คุณ",
      "เราสามารถคืนเงินให้ {RS_PERCENT}% ของจำนวนที่คุณชำระ เพื่อให้คุณได้เงินที่ลงทุนไปคืนเป็นส่วนใหญ่ พร้อมคงสิทธิ์เข้าใช้งาน {BRAND} แบบเต็มรูปแบบไว้จนสิ้นสุดช่วงเวลาที่คุณชำระแล้ว",
      "หากคุณรับข้อเสนอนี้ เราจะดำเนินการคืนเงิน {RS_PERCENT}% โดยเงินจะคืนเข้าสู่วิธีชำระเงินเดียวกับที่ใช้ซื้อภายใน {RS_BANK_MIN} ถึง {RS_BANK_MAX} วันทำการ ระยะเวลานี้ขึ้นอยู่กับธนาคารของคุณ และอาจใช้เวลาสูงสุด {RS_BANK_LIMIT} วัน",
      "คุณต้องการรับทางเลือกนี้หรือไม่"
    ],
    "ko": [
      "요청하신 내용을 잘 이해했어요. 특별한 대안을 제안드리고 싶어요.",
      "결제하신 금액의 {RS_PERCENT}%를 환불해 드릴 수 있어요. 금액의 대부분을 돌려받으시면서, 이미 결제하신 기간이 끝날 때까지 {BRAND} 전체 이용 권한도 그대로 유지돼요.",
      "이 제안을 받아들이시면 {RS_PERCENT}% 환불을 진행해 드릴게요. 금액은 영업일 기준 {RS_BANK_MIN}~{RS_BANK_MAX}일 이내에 구매 시 사용하신 결제 수단으로 반환돼요. 이 기간은 은행에 따라 다르며 최대 {RS_BANK_LIMIT}일까지 걸릴 수 있어요.",
      "이 해결 방법을 받으시겠어요?"
    ],
    "de": [
      "Wir verstehen deine Anfrage und möchten dir eine besondere Alternative anbieten.",
      "Wir können dir {RS_PERCENT} % des gezahlten Betrags erstatten, sodass du den Großteil deiner Investition zurückerhältst und gleichzeitig deinen vollständigen Zugang zu {BRAND} bis zum Ende des bereits bezahlten Zeitraums behältst.",
      "Wenn du dieses Angebot annimmst, bearbeiten wir die Rückerstattung von {RS_PERCENT} %. Der Betrag wird innerhalb von {RS_BANK_MIN} bis {RS_BANK_MAX} Werktagen auf die beim Kauf verwendete Zahlungsmethode zurückerstattet. Die Dauer hängt von deiner Bank ab und kann bis zu {RS_BANK_LIMIT} Tage betragen.",
      "Möchtest du diese Lösung annehmen?"
    ]
  }
};
