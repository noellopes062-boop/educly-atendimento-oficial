import { beforeEach, describe, expect, it } from 'vitest';
import { expandPayments } from '../src/content/panel';
import { identityOf, readScreen } from '../src/content/reader';
import { computeFacts } from '../src/shared/facts';
import { loadScreen, NOW } from './helpers';

/**
 * Leitura da TELA REAL: as fixtures saem do componente EmailDetail do PVendas (não são HTML inventado).
 * Cada teste trava um erro da versão 3.
 */
const read = (name: string) => {
  loadScreen(name);
  const s = readScreen(document);
  if (!s) throw new Error('não leu a tela');
  return s;
};

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('cabeçalho do ticket', () => {
  it('lê e-mail, nome, assunto, idioma e e-mail da compra', () => {
    const { ticket } = read('lead-sem-dinheiro');
    expect(ticket).toMatchObject({
      email: 'ana.prueba@example.org',
      name: 'Ana Prueba',
      subject: 'Re: tu pedido sigue trabado',
      language: 'es',
      purchaseEmail: 'ana.prueba@example.org',
      closed: false,
      botScheduled: false,
      specialTags: [],
      canReplyByEmail: true,
    });
  });

  it('percebe ticket fechado, Bot agendado, urgência e e-mail de compra diferente', () => {
    expect(read('finalizado').ticket.closed).toBe(true);
    expect(read('bot-agendado').ticket.botScheduled).toBe(true);
    expect(read('urgente').ticket.specialTags.length).toBeGreaterThan(0);
    expect(read('e-mail-de-compra-diferente').ticket.purchaseEmail).toBe('otro@example.org');
  });

  it('vê os outros tickets do cliente sem misturar com esta conversa', () => {
    const s = read('com-outro-ticket');
    expect(s.otherTickets).toHaveLength(1);
    expect(s.otherTickets[0]).toMatchObject({ subject: 'Reembolso', urgent: false });
    expect(s.otherTickets[0].at).toBeTypeOf('number');
    expect(s.messages).toHaveLength(1);
  });
});

describe('conversa', () => {
  it('lê as NOSSAS respostas (a v3 era 100% cega a elas) e sabe quem falou por último', () => {
    const s = read('conversa-com-resposta-nossa');
    expect(s.messages.map((m) => m.sender)).toEqual(['client', 'agent', 'client']);
    expect(s.messages[1].text).toContain('No podemos realizar el reembolso');
    expect(s.messages[1].text).not.toContain('color:red');
    expect(s.messages[1]).toMatchObject({ by: 'human', author: 'Arthur' });
    expect(s.messages[1].at).toBeTypeOf('number');
    expect(s.lastSender).toBe('client');
    expect(s.pendingText).toBe('Pero no lo usé');
  });

  it('reconhece resposta do Bot', () => {
    expect(read('respondida-pelo-bot').messages[1]).toMatchObject({ sender: 'agent', by: 'bot' });
  });

  it('lê o pedido que veio só no assunto', () => {
    const s = read('pedido-so-no-assunto');
    expect(s.ticket.subject).toBe('Quiero cancelar y mi reembolso');
    expect(s.messages).toHaveLength(1);
    expect(s.lastSender).toBe('client');
  });

  it('mantém as quebras de linha e tira a citação', () => {
    const { pendingText } = read('html-com-quebras-e-citacao');
    expect(pendingText).toContain('Hola\n');
    expect(pendingText).toContain('Quiero saber\ncómo empezar');
    expect(pendingText).not.toContain('Oferta 60%');
  });

  it('vê o anexo', () => {
    expect(read('com-anexo').pendingHasAttachment).toBe(true);
    expect(read('lead-sem-dinheiro').pendingHasAttachment).toBe(false);
  });

  it('usa o id real da mensagem: "Hola" de dois clientes não é a mesma conversa', () => {
    const a = read('lead-sem-dinheiro');
    const key = identityOf(a);
    expect(a.messages[0].id).toBe('m1');
    expect(identityOf({ ...a, ticket: { ...a.ticket, email: 'otra@example.org' } })).not.toBe(key);
    expect(identityOf({ ...a, messages: [...a.messages, { id: 'm9', sender: 'agent', text: 'x' }] })).not.toBe(key);
    expect(identityOf({ ...a, ticket: { ...a.ticket, email: '' } })).toBeNull();
  });
});

describe('cartão do cliente', () => {
  it('distingue não encontrado, carregando e indisponível', () => {
    expect(read('lead-sem-dinheiro').panel.state).toBe('not_found');
    expect(read('compra-carregando').panel.state).toBe('loading');
    expect(read('compra-indisponivel').panel.state).toBe('unavailable');
    expect(read('sem-dados-em-cache').panel.state).toBe('unavailable');
    document.querySelector('aside.m-cliente')?.remove();
    expect(readScreen(document)?.panel.state).toBe('absent');
  });

  it('lê assinatura com cancelamento agendado e os pagamentos', () => {
    const { panel } = read('conversa-com-resposta-nossa');
    expect(panel).toMatchObject({ state: 'loaded', status: 'active', scheduledCancelUntil: '18/12/2026', accountEmail: 'ana.prueba@example.org' });
    expect(panel.payments).toHaveLength(3);
    expect(panel.payments[0]).toEqual({ product: 'Educly.app Suscripcion', date: '18/11/2026', amount: '29.90', currency: 'USD' });
    const f = computeFacts(panel, NOW);
    expect(f.status).toBe('scheduled');
    expect(f.addonPayments.map((p) => p.product)).toEqual(['Educly3Day.AddOn']); // não é renovação
    expect(f).toMatchObject({ renewals: 1, lastChargeIsRenewal: true, possibleDuplicate: false });
  });

  it('lê reembolso total e parcial sem trocar o nome do produto', () => {
    const { panel } = read('com-reembolso-e-disputa');
    expect(panel.payments.map((p) => [p.product, p.refund])).toEqual([
      ['Educly.app Suscripcion', 'total'],
      ['Educly3Day.AddOn', 'partial'],
      ['Educly.app Suscripcion', undefined],
    ]);
  });

  it('vê as outras assinaturas, o "N assinaturas cobrando" e os pagamentos escondidos', () => {
    const { panel } = read('duas-assinaturas');
    expect(panel.chargingCount).toBe(2);
    expect(panel.otherSubscriptions).toEqual([{ status: 'active', scheduledCancel: false, charging: true }]);
    expect(panel.hiddenPayments).toBeGreaterThan(0);
    let clicks = 0;
    document.querySelectorAll('aside button').forEach((b) => b.addEventListener('click', () => clicks++));
    expect(expandPayments(document)).toBe(true);
    expect(clicks).toBe(1); // só o "ver mais", nunca os botões de enviar link
    expect(computeFacts(panel, NOW).multipleSubscriptions).toBe(true);
  });
});
