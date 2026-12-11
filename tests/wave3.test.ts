import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import confirmMain from '../public/confirm-main.js?raw';
import { readPanel, sendAccessLink } from '../src/content/panel';
import { readTicket } from '../src/content/ticket';
import { renderCase } from '../src/shared/cases';
import { choiceQuestions, reviewQuestions } from '../src/shared/jev';
import { evaluate, guessLanguage, unknownLinks } from '../src/shared/policy';
import { agentSaid } from '../src/shared/signals';
import { accessLinkSentRecently, KEYS, recordAccessLink } from '../src/shared/storage';
import { classifyTicketTag, isNonBlockingTicketTag, LANGS, triage } from '../src/shared/triage';
import type { ActivityEntry, GenerateResponse, Settings } from '../src/shared/types';
import { agent, client, loaded, loadScreen, notFound, NOW, snap } from './helpers';
import { installChromeMock, type ChromeMockHandle } from './helpers/chromeMock';

const OPTS = { allowAccountReplies: true };

describe('Onda 3 — Botão "Enviar link de acesso" (/LA) e classificação fail-closed de etiquetas', () => {
  let mock: ChromeMockHandle;

  beforeEach(() => {
    document.body.innerHTML = '';
    delete document.documentElement.dataset.educlyAutoconfirm;
    delete document.documentElement.dataset.educlyConfirmed;
    mock = installChromeMock();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    delete document.documentElement.dataset.educlyAutoconfirm;
    delete document.documentElement.dataset.educlyConfirmed;
  });

  it('1. readPanel detecta botão "Enviar link de acesso" na fixture real, desabilitado e já enviado', () => {
    loadScreen('conversa-com-resposta-nossa');
    const panel = readPanel(document);
    expect(panel.hasAccessLinkButton).toBe(true);
    expect(panel.accessLinkSent).toBe(false);

    const btn = Array.from(document.querySelectorAll<HTMLButtonElement>('aside.m-cliente .cartao-cliente button')).find((b) =>
      b.textContent?.includes('Enviar link de acesso'),
    )!;
    btn.disabled = true;
    expect(readPanel(document).hasAccessLinkButton).toBe(false);

    btn.disabled = false;
    btn.querySelector('span')!.textContent = 'Enviar link de acesso (já enviado antes)';
    const afterSent = readPanel(document);
    expect(afterSent.accessLinkSent).toBe(true);
    expect(afterSent.hasAccessLinkButton).toBe(false);
  });

  it('2. sendAccessLink: confirma no diálogo, aprova confirm() só com a marca, detecta nova mensagem e bloqueia casos inseguros', async () => {
    let clicks = 0;
    const mountCard = (onClick: () => void) => {
      clicks = 0;
      document.body.innerHTML = `
        <div class="m-ticket">
          <div class="m-ticket-email"><span>ana@x.com</span></div>
          <div class="m-conversa"><div class="m-msg">cliente</div></div>
          <aside class="m-cliente"><div class="cartao-cliente">
            <button type="button"><span>Enviar link de acesso</span><span>magic link · es</span></button>
          </div></aside>
        </div>`;
      const btn = document.querySelector<HTMLButtonElement>('.cartao-cliente button')!;
      btn.addEventListener('click', () => {
        clicks++;
        onClick();
      });
      return btn;
    };

    // a) Diálogo modal (clica em Enviar, nunca em Cancelar)
    let confirmed = false;
    let cancelled = false;
    mountCard(() => {
      const dialog = document.createElement('div');
      dialog.setAttribute('role', 'dialog');
      dialog.innerHTML = '<p>Enviar link de acesso?</p><button>Cancelar</button><button>Enviar</button>';
      dialog.querySelectorAll('button')[0].addEventListener('click', () => (cancelled = true));
      dialog.querySelectorAll('button')[1].addEventListener('click', () => (confirmed = true));
      document.body.append(dialog);
    });
    expect(await sendAccessLink({ stillSame: () => true, email: 'ana@x.com' })).toEqual({ ok: true });
    expect([clicks, confirmed, cancelled]).toEqual([1, true, false]);

    // b) window.confirm() aprovado pelo confirm-main.js (somente com marca ligada)
    window.confirm = () => false;
    // eslint-disable-next-line no-new-func
    new Function(confirmMain)();
    expect(window.confirm('Enviar e-mail de acesso para ana@x.com?')).toBe(false);
    let answer: boolean | undefined;
    mountCard(() => {
      answer = window.confirm('Enviar e-mail de acesso para ana@x.com?');
    });
    expect(await sendAccessLink({ stillSame: () => true, email: 'ana@x.com' })).toEqual({ ok: true });
    expect(answer).toBe(true);
    expect(window.confirm('Enviar e-mail de acesso para ana@x.com?')).toBe(false);

    // c) PVendas insere automaticamente a resposta /LA na conversa (sem diálogo)
    mountCard(() => {
      const m = document.createElement('div');
      m.className = 'm-msg';
      m.textContent = 'Hemos reenviado el correo de acceso';
      document.querySelector('.m-conversa')!.append(m);
    });
    expect(await sendAccessLink({ stillSame: () => true, email: 'ana@x.com' })).toEqual({ ok: true });

    // d) Ticket mudou antes do clique → não clica
    mountCard(() => undefined);
    expect(await sendAccessLink({ stillSame: () => false, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/ticket mudou/) });
    expect(clicks).toBe(0);

    // e) Botão desabilitado → não clica
    const btnDisabled = mountCard(() => undefined);
    btnDisabled.disabled = true;
    expect(await sendAccessLink({ stillSame: () => true, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/desabilitado/) });
    expect(clicks).toBe(0);

    // f) Botão já enviado → não clica
    const btnSent = mountCard(() => undefined);
    btnSent.querySelector('span')!.textContent = 'Enviar link de acesso (já enviado antes)';
    expect(await sendAccessLink({ stillSame: () => true, email: 'ana@x.com' })).toMatchObject({ ok: false, error: expect.stringMatching(/já diz/) });
    expect(clicks).toBe(0);

    // g) Timeout sem confirmação → erro, clica no máximo 1 vez
    mountCard(() => undefined);
    expect(await sendAccessLink({ stillSame: () => true, email: 'ana@x.com', timeoutMs: 350 })).toMatchObject({ ok: false, error: expect.stringMatching(/não confirmou/) });
    expect(clicks).toBe(1);
  });

  it('3. /LA renderiza limpo nos 11 idiomas e agentSaid("accessLink") reconhece todos os 11 idiomas', () => {
    for (const lang of LANGS) {
      const s = snap('No recibí el correo de acceso', {
        panel: loaded({ status: 'active', hasAccessLinkButton: true }),
        t: { language: lang, subject: 'Acceso' },
      });
      const text = renderCase('LA', lang, s, NOW);
      expect(text, `LA em ${lang}`).toBeTruthy();
      expect(text!).toContain('https://educly.app/auth');
      expect(text!).not.toMatch(/\{|\}/);
      expect(unknownLinks(text!)).toEqual([]);
      expect([lang, null]).toContain(guessLanguage(text!));
      expect(agentSaid('accessLink', text!), `agentSaid.accessLink em ${lang}`).toBe(true);
    }
  });

  it('4. Triagem e policy liberam LA só com conta ativa/agendada + botão disponível + não enviado recentemente', () => {
    const activeWithBtn = snap('No recibí el enlace de acceso a mi cuenta', {
      panel: loaded({ status: 'active', hasAccessLinkButton: true }),
      t: { language: 'es', subject: 'Acceso' },
    });
    const tri = triage(activeWithBtn, NOW);
    expect(tri.outcome).toBe('ai');
    expect(tri.allowed).toContain('LA');
    const laText = renderCase('LA', 'es', activeWithBtn, NOW)!;
    expect(evaluate({ language: 'es', case_id: 'LA', source: 'template', summary: '', reason: '', response: laText }, activeWithBtn, OPTS, NOW)).toEqual({
      blocked: false,
      reasons: [],
    });

    // Sem botão no cartão → LA não liberado (cai em ACCESS)
    const noBtn = snap('No recibí el enlace de acceso', {
      panel: loaded({ status: 'active', hasAccessLinkButton: false }),
      t: { language: 'es', subject: 'Acceso' },
    });
    expect(triage(noBtn, NOW).allowed).not.toContain('LA');
    expect(triage(noBtn, NOW).allowed).toContain('ACCESS');
    expect(evaluate({ language: 'es', case_id: 'LA', source: 'template', summary: '', reason: '', response: laText }, noBtn, OPTS, NOW).blocked).toBe(true);

    // Já enviado nas últimas 24h (storage) → LA bloqueado
    const recentStorage = { ...activeWithBtn, accessLinkSent: true };
    expect(triage(recentStorage, NOW).allowed).not.toContain('LA');
    expect(evaluate({ language: 'es', case_id: 'LA', source: 'template', summary: '', reason: '', response: laText }, recentStorage, OPTS, NOW).blocked).toBe(true);

    // Já enviado na conversa (/LA anterior) → LA bloqueado
    const sentInConv = snap(
      [client('No recibí el enlace'), agent(laText, { at: NOW.getTime() - 2 * 3_600_000 }), client('Sigue sin llegar')],
      { panel: loaded({ status: 'active', hasAccessLinkButton: true }), t: { language: 'es', subject: 'Acceso' } },
    );
    expect(triage(sentInConv, NOW).allowed).not.toContain('LA');

    // Conta past_due, cancelled ou not_found → LA nunca liberado
    const pastDue = snap('No puedo entrar', { panel: loaded({ status: 'past_due', hasAccessLinkButton: true }), t: { language: 'es' } });
    const cancelled = snap('No puedo entrar', { panel: loaded({ status: 'cancelled', hasAccessLinkButton: true }), t: { language: 'es' } });
    const noAccount = snap('No puedo entrar', { panel: notFound(), t: { language: 'es' } });
    expect(triage(pastDue, NOW).allowed).not.toContain('LA');
    expect(triage(cancelled, NOW).allowed).not.toContain('LA');
    expect(triage(noAccount, NOW).allowed).not.toContain('LA');

    // Erro técnico (tela branca) → RESET_CACHE, não LA
    const techBug = snap('La página se queda en pantalla blanca cuando entro', {
      panel: loaded({ status: 'active', hasAccessLinkButton: true }),
      t: { language: 'es', subject: 'Error' },
    });
    expect(triage(techBug, NOW).allowed).toContain('RESET_CACHE');
    expect(triage(techBug, NOW).allowed).not.toContain('LA');

    // Prompts do Jev incluem orientação para LA
    expect(choiceQuestions(['LA', 'ACCESS']).person.criteria?.yes).toContain('when LA is offered');
    expect(reviewQuestions('LA').verdict.instructions).toContain('For LA');
  });

  it('5. Storage deduplica envio de link de acesso com janela de 24h', async () => {
    const t0 = NOW.getTime();
    expect(await accessLinkSentRecently('ana@x.com', t0)).toBe(false);
    await recordAccessLink('ana@x.com', t0);
    expect(await accessLinkSentRecently('ANA@X.COM', t0 + 12 * 3_600_000)).toBe(true);
    expect(await accessLinkSentRecently('ana@x.com', t0 + 25 * 3_600_000)).toBe(false);
  });

  it('6. Classificação fail-closed de etiquetas: libera rotina e badges informativos, bloqueia risco e desconhecidas', () => {
    const routineTags = [
      'Ticket aberto',
      'Ticket fechado',
      '1º ticket',
      '2 e-mails novos',
      'Formulário',
      '1d esperando',
      '12h esperando',
      '0 resposta(s) nossa(s)',
      '1 resposta(s) nossa(s)',
      'Cancelamento agendado · até 24/12/2026',
      'Assinatura encerrada',
      'Aceitou pausa',
      'Aceitou novo valor',
    ];
    for (const tag of routineTags) {
      expect(classifyTicketTag(tag), tag).toBe('routine');
      expect(isNonBlockingTicketTag(tag), tag).toBe(true);
    }

    const informativeTags = [
      'FUNIL',
      'AUTO A1',
      'PITCH $344',
      'PITCH $381',
      'FORA PRAZO',
      'EXPLICA PRODUTOS',
      'EXPLICA ASSINATURA',
      'EXPLICA UPSELLS',
      'ATUALIZAR PAGTO',
      'PRÉ-VENDA',
      'AULA',
      'SEM INTERESSE',
      'PEDIU EMAIL CORRETO',
      'DV',
      'OUTROS',
    ];
    for (const tag of informativeTags) {
      expect(classifyTicketTag(tag), tag).toBe('informative');
      expect(isNonBlockingTicketTag(tag), tag).toBe(true);
    }

    const riskTags = [
      'Urgência alta: urgência',
      'Urgência jurídica',
      'Chat de acesso',
      'ABRIU FRAUDE',
      'CONTESTA',
      'HUMANO',
      'MANUAL',
      'CANCELAR',
      'ALTERAR $1',
      'ATIVAR PACOTE $344',
      'OFERECER 60%',
      'REEMB 60% + CANCEL',
      'REEMB TOTAL + CANCEL',
      'UPSELL',
      'ACEITOU',
      'Chargeback Banco',
      'VAMP Visa',
      'Etiqueta Nova Desconhecida',
    ];
    for (const tag of riskTags) {
      expect(classifyTicketTag(tag), tag).toBe('risk');
      expect(isNonBlockingTicketTag(tag), tag).toBe(false);
    }

    // Na leitura do DOM (readTicket): badge informativo não cai em specialTags; urgência/fraude cai em specialTags
    loadScreen('lead-sem-dinheiro');
    const meta = document.querySelector('.m-ticket-meta')!;
    meta.insertAdjacentHTML('beforeend', '<span class="m-etiqueta">PRÉ-VENDA</span><span class="m-etiqueta">2h esperando</span>');
    expect(readTicket(document)?.specialTags).toEqual([]);

    meta.insertAdjacentHTML('beforeend', '<span class="m-etiqueta">ABRIU FRAUDE</span>');
    expect(readTicket(document)?.specialTags).toEqual(['ABRIU FRAUDE']);

    // Na triagem: badge informativo não bloqueia, mas risco bloqueia imediatamente
    expect(triage(snap('¿Cuánto dura?', { t: { specialTags: ['PRÉ-VENDA', 'AUTO A1'] } }), NOW).outcome).toBe('ai');
    expect(triage(snap('¿Cuánto dura?', { t: { specialTags: ['ABRIU FRAUDE'] } }), NOW)).toMatchObject({
      outcome: 'operator',
      reason: expect.stringMatching(/Etiqueta que pede pessoa: ABRIU FRAUDE/),
    });
  });

  it('7. Content script com LA: Atendimento Oficial clica no botão sem digitar no composer; Modo Teste só simula', async () => {
    const ROW = `<button type="button" class="m-linha"><span class="m-linha-idioma">ES</span><span class="m-linha-nome">Ana Prueba</span><span class="m-linha-assunto-texto">Re: acceso</span><span class="m-linha-sinais"><span class="m-etiqueta">Ticket aberto</span></span></button>`;
    const LA_RES: GenerateResponse = {
      ok: true,
      reply: {
        language: 'es',
        case_id: 'LA',
        source: 'template',
        summary: 'Reenvio de acesso',
        reason: '',
        response: '¡Hola! 😊\n\nHemos reenviado el correo de acceso a EDUCLY.',
      },
      decision: { blocked: false, reasons: [] },
    };
    const settle = async (done: () => boolean, ms = 9000): Promise<void> => {
      const end = Date.now() + ms;
      while (Date.now() < end && !done()) await new Promise((r) => setTimeout(r, 50));
    };

    const runMode = async (mode: 'auto_queue' | 'simulate') => {
      vi.resetModules();
      loadScreen('conversa-com-resposta-nossa');
      // Ajusta fixture para cliente ativo sem resposta nossa e assunto "Re: acceso"
      document.querySelector('.m-ticket-assunto')!.textContent = 'Re: acceso';
      document.querySelector('.m-ticket-assunto')!.setAttribute('title', 'Re: acceso');
      document.querySelectorAll('.m-msg').forEach((el, i) => {
        if (i > 0) el.remove();
      });
      document.querySelector('.m-msg .m-msg-corpo')!.textContent = 'No recibí el enlace de acceso';
      document.body.insertAdjacentHTML('afterbegin', `<div>${ROW}</div>`);
      Element.prototype.scrollIntoView = () => undefined;

      let accessClicks = 0;
      let composerWrites = 0;
      const accessBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('aside.m-cliente .cartao-cliente button')).find((b) =>
        b.textContent?.includes('Enviar link de acesso'),
      )!;
      accessBtn.addEventListener('click', () => {
        accessClicks++;
        accessBtn.querySelector('span')!.textContent = 'Enviar link de acesso (já enviado antes)';
      });
      const field = document.querySelector<HTMLTextAreaElement>('.m-compor-campo textarea')!;
      field.addEventListener('input', () => composerWrites++);

      mock = installChromeMock({
        [KEYS.settings]: { provider: 'jev', apiKeys: { jev: 'k' }, status: 'activated', mode, scanIntervalSec: 10 },
      });
      mock.sendMessageMock.mockImplementation(async () => LA_RES as never);
      await import('../src/content/index');

      const activity = () => (mock.store[KEYS.activity] as ActivityEntry[] | undefined) ?? [];
      await settle(() => activity().length > 0);
      await chrome.storage.local.set({ [KEYS.settings]: { ...(mock.store[KEYS.settings] as Settings), status: 'deactivated' } });
      await new Promise((r) => setTimeout(r, 100));
      return { accessClicks, composerWrites, activity: activity(), accessLinks: mock.store[KEYS.accessLinks] };
    };

    const sim = await runMode('simulate');
    expect(sim.accessClicks).toBe(0);
    expect(sim.composerWrites).toBe(0);
    expect(sim.activity[0]).toMatchObject({ action: 'would_send', detail: expect.stringMatching(/Enviar link de acesso/) });

    const real = await runMode('auto_queue');
    expect(real.accessClicks).toBe(1);
    expect(real.composerWrites).toBe(0);
    expect(real.activity[0]).toMatchObject({ action: 'sent', detail: expect.stringMatching(/link de acesso enviado/) });
    expect(real.accessLinks).toHaveProperty('ana.prueba@example.org');
  });
});
