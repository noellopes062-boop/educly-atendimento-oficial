# EDUCLY • Atendimento Oficial 5.1 (Chrome MV3)

Lê o ticket aberto no PVendas (conversa inteira, assunto, outros tickets e cartão da compra), decide se existe um **texto aprovado** que atende o cliente, responde **no idioma em que ele escreveu** e, no resto, deixa com a equipe dizendo **por quê e o que fazer**. Sai de fábrica no **Atendimento Oficial** (responde sozinho), desligado até você clicar em **Ativar**.

## Instalar

1. `npm install` e `npm run build`.
2. Chrome → `chrome://extensions` → **Modo do desenvolvedor** → **Carregar sem compactação** → pasta `dist/` (ou **Atualizar**, se já tinha). Quem vem de versão anterior começa a v5 **desligado e no Atendimento Oficial**; provedor e chaves ficam.
3. **Opções** → chave da OpenRouter (o Jev usa a mesma) → **Testar conexão** → **Salvar**.
4. Abra a fila no PVendas **sem a tradução do Chrome** (se a aba estiver traduzida, o robô para e avisa) → ícone da extensão → **Ativar**.

Testes: `npm test` (as telas dos testes saem dos componentes reais do PVendas, com dados fictícios).

## Modos

| Modo | O que faz |
|---|---|
| **Atendimento Oficial** (padrão) | Percorre a fila e envia, sem pausas entre tickets. **Baixar relatório** gera um HTML (tem dado de cliente: não publicar). |
| **Aprovação manual** | Só a conversa aberta: mostra o rascunho para aprovar, inserir no campo ou descartar. |
| **Teste** | Percorre a fila e só mostra o que responderia (não escreve, não clica). |

## Como decide

1. **Lê a tela** (`src/content`): espera conversa e cartão terminarem de carregar e ficarem estáveis; abre o "ver mais" dos pagamentos. Cartão carregando, indisponível ou de outro e-mail nunca vira "não encontramos sua compra".
2. **Triagem sem IA** (`src/shared/triage.ts`): risco, histórico e conta. Ameaça, banco, golpe, anexo, encaminhado, dados enviados, atendente conduzindo, oferta/recusa anterior, dentro dos 14 dias, duas assinaturas, reembolso feito, produto novo, etiqueta especial, Bot agendado → equipe (com a ação) ou ninguém. Etiquetas que só repetem a situação da conta ("Cancelamento agendado", "Assinatura encerrada", "Aceitou novo valor") não barram: a conta decide.
3. **Jev escolhe** (`src/shared/jev.ts`): entre os casos que sobraram para aquela conta. Se nenhum texto serve ou ele fica em dúvida numa mensagem sem cobrança nem risco (sem nexo, só conta a situação), o robô **pergunta como podemos ajudar** (caso HELP). Com cobrança, reembolso ou idioma em dúvida, equipe.
4. **O código escreve** (`src/shared/cases.ts`): texto fixo, em es/en/fr, com os comandos da equipe (cpa, pc, emt...) e, quando cita cobrança, só o que está na tela.
5. **Jev revisa** o texto final contra a mensagem.
6. **Travas** (`src/shared/policy.ts`): links, promessas, ofertas, nomes, idioma, repetição, link de inscrição só para quem pediu e nunca para quem está sem dinheiro, cancelamento só se a conta mostrar.
7. **Envio** (`src/content/composer.ts`, no Atendimento Oficial ou na aprovação): confere o ticket antes de escrever e antes de clicar; não força botão desabilitado; não encosta em campo com texto; confirma a saída; para em dois erros seguidos. Sem pausa mínima nem teto por hora.

**Link de cancelamento** (`sendCancelLink` em `src/content/panel.ts`): quando o cliente quer cancelar (ou pede reembolso fora do prazo) com a assinatura ATIVA, o robô clica em "Enviar link de cancelamento" no cartão e confirma (diálogo da página ou `confirm()` do navegador, aprovado pelo `confirm-main.js` só nesse clique). Ele não escreve nada depois, porque o botão manda o e-mail e pode pular de ticket. Se o link já foi mandado a esse e-mail nos últimos 7 dias (pelo robô ou na conversa), ele **não manda outro** e responde avisando que o link já foi enviado (caso LINK_SENT). Sem confirmação visível, registra erro e não clica de novo. "Enviar link de acesso" ele não aperta. Não cancela, não reembolsa e não oferece nada. A assinatura é a do atendente logado no PVendas.

## Fluxo de reembolso (5.1)

| Situação (lida no cartão) | Resposta |
|---|---|
| Compra inicial dentro dos 14 dias, só o básico | O1 (3 meses + Premium + certificados + e-book; Premium US$ 29 em es, US$ 39 em en/fr) |
| Dentro dos 14 dias, básico + Premium | O2 (3 meses + AI Pack + certificados + e-book) |
| Dentro dos 14 dias, básico + Premium + AI Pack ou Combo | O3 (3 meses + certificados + e-book) |
| Recusou a O1/O2/O3 (a IA confirma a recusa) | RS (60% mantendo o acesso) |
| Aceitou a oferta, resposta ambígua ou resposta à RS | Equipe |
| Compra inicial fora dos 14 dias | RFP (prazo expirou, política, termos; link de cancelamento só se também pediu para cancelar) |
| Cobrança de renovação | RBR (não reembolsável, 28 dias = treinamento, renovação mensal, termos); com a assinatura ativa, envia o texto e depois clica em "Enviar link de cancelamento" |

Nunca pula etapa e nunca confirma reembolso. Ticket finalizado ou só agradecimento recebe o encerramento (ENC). "Não reconheço a cobrança" com compra na tela recebe a explicação das transações (EXP + UVP); sem compra, o pedido dos 6 dados (PC). Perguntas sobre a EDUCLY: HOW, METHODS, CONTACT, INVOICE.

**Ritmo:** a fila usa um relógio do background (`src/content/clock.ts`), então não para com a aba escondida; rola a lista para carregar mais e-mails; varredura a cada 10 s. Casos de passo fixo passam por uma revisão rápida (só barra texto que responde outra coisa).

## IA

| Provedor | Uso |
|---|---|
| **Jev** (`typesafe/jev-1.13-20260917`, pela OpenRouter) — **padrão** | Só decide (escolhe e revisa). ~US$ 0,00005 por chamada, ~0,35 s. Não escreve texto. |
| Claude, Gemini, OpenAI, OpenRouter, compatível | Alternativa. Também podem redigir o caso INFO (dúvida sobre o produto), só com os fatos oficiais. |

Os limites do Jev ficam em `JEV_LIMITS`. Mudou pergunta, limite ou texto? Rode o modo Teste antes de voltar ao Atendimento Oficial.

## Estrutura

```
src/background   chama a decisão
src/content      reader, extractor, ticket, panel (leitura) · queue, composer, index (fila e envio) · overlay
src/shared       signals, triage, facts, cases, policy · jev, llm, http, providers, schema · skill, knowledge, report, storage
src/popup|options  interface
skills/          educly-resposta-email/SKILL.md (entra no prompt dos LLMs)
tests/           fixtures da tela real + leitura, triagem, textos, travas, Jev, envio, fila
```
