import { afterEach, describe, expect, it, vi } from 'vitest';
import { CASE_IDS, renderCase, START_LINK, type CaseId } from '../src/shared/cases';
import { JEV_MODEL } from '../src/shared/jev';
import { answer } from '../src/shared/llm';
import { evaluate, guessLanguage, overlap } from '../src/shared/policy';
import { FULL_LANGS, LANGS, normalizeLang, SIMPLE_CASES, triage, type Lang } from '../src/shared/triage';
import { agent, client, loaded, NOW, snap } from './helpers';

const OPTS = { allowAccountReplies: true };
const SEVEN_LANGS = ['hi', 'it', 'ja', 'pl', 'th', 'ko', 'de'] as const;
type SevenLang = (typeof SEVEN_LANGS)[number];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('links de inscrição oficiais nos 11 idiomas (PT sem link)', () => {
  const EXPECTED: Record<Lang, string> = {
    es: 'https://start.educly.app/esp-sm-controle-27-11',
    en: 'https://start.educly.app/ing-sm-controle-27-11',
    fr: 'https://start.educly.app/fra-sm-controle-27-11',
    pt: '',
    hi: 'https://start.educly.app/hin-sm-controle-27-11',
    it: 'https://start.educly.app/ita-sm-controle-27-11',
    ja: 'https://start.educly.app/jap-sm-controle-27-11',
    pl: 'https://start.educly.app/pol-sm-controle-09-12',
    th: 'https://start.educly.app/tha-sm-controle-09-12',
    ko: 'https://start.educly.app/kor-sm-controle-09-12',
    de: 'https://start.educly.app/ale-sm-controle-09-12',
  };

  it.each(LANGS)('%s usa o link exato no caso PAY (ou bloqueia sem link em PT) e não aparece nos demais casos', (lang) => {
    expect(START_LINK[lang]).toBe(EXPECTED[lang]);
    const s = snap('x', { panel: loaded(), t: { language: lang } });
    if (lang === 'pt') {
      expect(renderCase('PAY', lang, s, NOW)).toBeNull();
    } else {
      const payText = renderCase('PAY', lang, s, NOW)!;
      expect(payText).toContain(EXPECTED[lang]);
    }
    for (const id of SIMPLE_CASES) {
      if (id === 'PAY') continue;
      const text = renderCase(id, lang, s, NOW)!;
      expect(text).not.toContain('start.educly.app');
    }
  });
});

describe('normalização de códigos de idioma do PVendas/IA', () => {
  it.each([
    ['ES', 'es'],
    ['ESP', 'es'],
    ['EN', 'en'],
    ['ING', 'en'],
    ['FR', 'fr'],
    ['FRA', 'fr'],
    ['HI', 'hi'],
    ['HIN', 'hi'],
    ['IT', 'it'],
    ['ITA', 'it'],
    ['JA', 'ja'],
    ['JP', 'ja'],
    ['JAP', 'ja'],
    ['PL', 'pl'],
    ['POL', 'pl'],
    ['TH', 'th'],
    ['THA', 'th'],
    ['KO', 'ko'],
    ['KR', 'ko'],
    ['KOR', 'ko'],
    ['DE', 'de'],
    ['ALE', 'de'],
    ['GER', 'de'],
    ['en-US', 'en'],
  ])('%s → %s', (raw, expected) => {
    expect(normalizeLang(raw)).toBe(expected);
  });
});

describe('fluxo completo nos 7 idiomas adicionados (Onda 2: simples + conta/retenção)', () => {
  const SAMPLES: Record<
    SevenLang,
    { greeting: string; thanks: string; pay: string; vuln: string; faq: string; refund: string; cancel: string; legal: string }
  > = {
    hi: {
      greeting: 'नमस्ते',
      thanks: 'बहुत धन्यवाद',
      pay: 'मैं शुरू करना चाहता हूँ, भुगतान कैसे करें?',
      vuln: 'मेरे पास पैसे नहीं हैं, मैं बेरोजगार हूँ',
      faq: 'क्या इस कोर्स के लिए कोई ऐप है और यह कितने दिन का है?',
      refund: 'मुझे रिफंड चाहिए, मेरे पैसे वापस करें',
      cancel: 'कृपया मेरी सदस्यता रद्द करें',
      legal: 'मैं पुलिस और वकील से शिकायत दर्ज करूंगा',
    },
    it: {
      greeting: 'Ciao buongiorno',
      thanks: 'Grazie mille',
      pay: 'Vorrei iniziare il corso, come posso pagare?',
      vuln: 'Non ho soldi e sono senza lavoro in questo momento',
      faq: 'Quanto dura il corso e c’è un certificato alla fine?',
      refund: 'Voglio il rimborso dei miei soldi subito',
      cancel: 'Voglio disdire il mio abbonamento',
      legal: 'Parlerò con il mio avvocato e la polizia',
    },
    ja: {
      greeting: 'こんにちは',
      thanks: 'ありがとうございます',
      pay: 'コースを始めたいのですが、支払い方法を教えてください。',
      vuln: '今はお金がありませんし、無職なので払えません。',
      faq: 'このコースはアプリがありますか？期間はどのくらいですか？',
      refund: '返金をお願いします。',
      cancel: 'サブスクリプションを解約したいです。',
      legal: '弁護士と消費者センターに相談します。',
    },
    pl: {
      greeting: 'Cześć dzień dobry',
      thanks: 'Dziękuję bardzo',
      pay: 'Chcę zacząć kurs, jak mogę zapłacić?',
      vuln: 'Nie mam pieniędzy i jestem bezrobotny, to za drogie',
      faq: 'Ile trwa ten kurs i czy otrzymam certyfikat?',
      refund: 'Chcę zwrot pieniędzy za subskrypcję',
      cancel: 'Proszę anulować moją subskrypcję i rezygnacja',
      legal: 'Zgłoszę sprawę do UOKiK i mojego prawnika',
    },
    th: {
      greeting: 'สวัสดีครับ',
      thanks: 'ขอบคุณมากครับ',
      pay: 'อยากเริ่มเรียนคอร์สนี้ ต้องชำระเงินอย่างไรครับ',
      vuln: 'ตอนนี้ไม่มีเงินและตกงานครับ แพงเกินไป',
      faq: 'คอร์สนี้มีแอปไหมและเรียนนานกี่วันครับ',
      refund: 'ขอคืนเงินค่าสมัครครับ',
      cancel: 'ต้องการยกเลิกการสมัครสมาชิกครับ',
      legal: 'จะแจ้งความตำรวจและปรึกษาทนายครับ',
    },
    ko: {
      greeting: '안녕하세요',
      thanks: '정말 감사합니다',
      pay: '코스를 시작하고 싶은데 결제 방법이 어떻게 되나요?',
      vuln: '지금 돈이 없고 실직 상태라 너무 비싸요',
      faq: '이 코스는 앱이 있나요? 기간은 얼마나 되나요?',
      refund: '구독 환불해 주세요',
      cancel: '구독을 해지하고 싶습니다',
      legal: '변호사와 경찰에 신고하겠습니다',
    },
    de: {
      greeting: 'Hallo guten Tag',
      thanks: 'Vielen Dank',
      pay: 'Ich möchte starten, wie kann ich bezahlen?',
      vuln: 'Ich habe kein Geld und bin arbeitslos, das ist zu teuer',
      faq: 'Wie lange dauert der Kurs und gibt es ein Zertifikat?',
      refund: 'Ich möchte eine Rückerstattung und mein Geld zurück',
      cancel: 'Ich möchte mein Abonnement kündigen',
      legal: 'Ich gehe damit zu meinem Anwalt und zur Polizei',
    },
  };

  for (const lang of SEVEN_LANGS) {
    const m = SAMPLES[lang];

    it(`${lang}: saudação → CPA; agradecimento → ENC (e não repete depois do encerramento)`, () => {
      expect(triage(snap(m.greeting, { t: { language: lang, subject: m.greeting } }), NOW)).toMatchObject({ outcome: 'template', allowed: ['CPA'] });
      const encTri = triage(snap([client(m.faq), agent('...'), client(m.thanks)], { t: { language: lang, subject: 'Info' } }), NOW);
      expect(encTri).toMatchObject({ outcome: 'template', allowed: ['ENC'] });
      const encText = renderCase('ENC', lang, snap(m.thanks, { t: { language: lang } }), NOW)!;
      expect(triage(snap([client(m.faq), agent(encText), client(m.thanks)], { t: { language: lang, subject: 'Info' } }), NOW).outcome).toBe('ignore');
    });

    it(`${lang}: pergunta simples (lead e aluno) funciona e passa nas travas`, () => {
      const leadSnap = snap(m.faq, { t: { language: lang, subject: 'Info' } });
      const leadTri = triage(leadSnap, NOW);
      expect(leadTri.outcome).toBe('ai');
      expect(leadTri.allowed).toContain('APP');
      const appText = renderCase('APP', lang, leadSnap, NOW)!;
      expect(guessLanguage(appText)).toBe(lang);
      expect(evaluate({ language: lang, case_id: 'APP', source: 'template', summary: '', reason: '', response: appText }, leadSnap, OPTS, NOW)).toEqual({
        blocked: false,
        reasons: [],
      });

      const buyerSnap = snap(m.faq, { panel: loaded(), t: { language: lang, subject: 'Info' } });
      const buyerTri = triage(buyerSnap, NOW);
      expect(buyerTri.outcome).toBe('ai');
      expect(buyerTri.allowed).toContain('ACCESS');
      expect(buyerTri.allowed).toContain('EXP');
      expect(buyerTri.allowed).toContain('RENEW');
      const accessText = renderCase('ACCESS', lang, buyerSnap, NOW)!;
      expect(evaluate({ language: lang, case_id: 'ACCESS', source: 'template', summary: '', reason: '', response: accessText }, buyerSnap, OPTS, NOW)).toEqual({
        blocked: false,
        reasons: [],
      });
    });

    it(`${lang}: PAY sai com o link certo quando o cliente pede para começar, e barra vulnerável`, () => {
      const paySnap = snap(m.pay, { t: { language: lang, subject: 'Info' } });
      const payText = renderCase('PAY', lang, paySnap, NOW)!;
      expect(payText).toContain(START_LINK[lang]);
      expect(evaluate({ language: lang, case_id: 'PAY', source: 'template', summary: '', reason: '', response: payText }, paySnap, OPTS, NOW)).toEqual({
        blocked: false,
        reasons: [],
      });

      const vulnSnap = snap(m.vuln, { t: { language: lang, subject: 'Info' } });
      expect(triage(vulnSnap, NOW)).toMatchObject({ outcome: 'ai', vulnerable: true });
      expect(triage(vulnSnap, NOW).allowed).not.toContain('PAY');
      expect(evaluate({ language: lang, case_id: 'PAY', source: 'template', summary: '', reason: '', response: payText }, vulnSnap, OPTS, NOW).blocked).toBe(true);
    });

    it(`${lang}: reembolso de renovação → RBR + cancelLink; cancelamento ativo → cancel_link; ameaça legal → equipe`, () => {
      expect(triage(snap(m.refund, { panel: loaded(), t: { language: lang, subject: 'Help' } }), NOW)).toMatchObject({
        outcome: 'template',
        allowed: ['RBR'],
        cancelLink: 'send',
      });
      expect(triage(snap(m.cancel, { panel: loaded(), t: { language: lang, subject: 'Help' } }), NOW)).toMatchObject({
        outcome: 'cancel_link',
      });
      expect(triage(snap(m.legal, { t: { language: lang, subject: 'Help' } }), NOW).outcome).toBe('operator');
    });

    it(`${lang}: todos os casos do catálogo (exceto INFO) renderizam texto válido`, () => {
      const s = snap('x', { panel: loaded({ status: 'cancelled' }), t: { language: lang } });
      expect(FULL_LANGS).toContain(lang);
      for (const id of CASE_IDS) {
        if (id === 'INFO') continue;
        expect(renderCase(id, lang, s, NOW)).toBeTruthy();
      }
    });

    it(`${lang}: anti-repetição (overlap) detecta resposta repetida mesmo em scripts não latinos`, () => {
      const text = renderCase('ABOUT', lang, snap('x', { t: { language: lang } }), NOW)!;
      expect(overlap(text, text)).toBeGreaterThan(0.9);
      const other = renderCase('COUNTRY', lang, snap('x', { t: { language: lang } }), NOW)!;
      expect(overlap(text, other)).toBeLessThan(0.45);
    });
  }

  it('fluxo completo com Jev em japonês: escolhe PAY, insere link jap-sm-controle-27-11 e aprova', async () => {
    const pick = (choice: string, p: number, rest: Record<string, number> = {}) => ({ type: 'choice', choice, probabilities: { [choice]: p, ...rest } });
    const responses = [
      { answers: { case: pick('PAY', 0.96), person: pick('no', 0.95, { yes: 0.05 }), language: pick('ja', 0.99) } },
      { answers: { verdict: pick('ready', 0.94) } },
    ];
    let i = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(responses[Math.min(i++, 1)]), { status: 200 }));

    const s = snap('コースを始めたいのですが、支払い方法を教えてください。', { t: { language: 'jp', subject: 'お支払いについて' } });
    const { reply, decision } = await answer({
      config: { provider: 'jev', apiKey: 'sk-or-test', model: JEV_MODEL },
      knowledgeBase: '',
      snapshot: s,
      allowAccountReplies: true,
      now: NOW,
    });
    expect(decision).toEqual({ blocked: false, reasons: [] });
    expect(reply.case_id).toBe('PAY');
    expect(reply.language).toBe('ja');
    expect(reply.response).toContain('https://start.educly.app/jap-sm-controle-27-11');
  });
});
