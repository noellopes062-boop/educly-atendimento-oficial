# EDUCLY • Atendimento Oficial 5.1.4 (Chrome MV3)

Extensão do Chrome para atendimento oficial da EDUCLY no PVendas. Lê o ticket completo (conversa inteira, assunto, outros tickets e cartão de compra), responde **no idioma em que o cliente escreveu** com os **textos aprovados** e deixa com a equipe tudo que tiver risco, explicando **por quê e o que fazer**.

Sai configurada de fábrica no modo **Atendimento Oficial** (desligada até você clicar em **Ativar**).

---

## Instalação rápida (1 minuto — sem precisar programar nem instalar nada)

A extensão **já vem compilada e pronta** na pasta `dist/`. Você **não precisa** instalar Node.js, rodar comandos no terminal nem pedir ajuda para nenhuma IA.

### Passo 1 — Baixar o arquivo
1. Clique no botão verde **Code** no topo desta página e depois em **Download ZIP** (ou baixe direto por [este link](https://github.com/noellopes062-boop/educly-atendimento-oficial/archive/refs/heads/main.zip)).
2. Extraia (descompacte) o arquivo `.zip` em qualquer pasta.

### Passo 2 — Rodar o instalador automático
- **Windows:** dê dois cliques em **`INSTALAR-WINDOWS.bat`**.
- **Mac / Linux:** dê dois cliques em **`instalar-mac-linux.command`** (no Linux, execute `./instalar-mac-linux.command`).

O instalador faz tudo sozinho:
- Copia a extensão pronta para uma pasta permanente no seu computador (assim você pode apagar o ZIP de Downloads depois sem quebrar a extensão);
- Copia o caminho da pasta automaticamente para o seu **Ctrl + V**;
- Abre o Google Chrome direto em **`chrome://extensions`**.

### Passo 3 — Carregar no Chrome (3 cliques)
1. No Chrome que abriu, ative o botão **Modo do desenvolvedor** (canto superior direito).
2. Clique em **Carregar sem compactação** (canto superior esquerdo).
3. Na janela que abrir, cole o caminho já copiado (**Ctrl + V** no Windows / **Cmd + Shift + G** e **Cmd + V** no Mac), aperte **Enter** e clique em **Selecionar pasta**.

### Passo 4 — Colar a chave e ativar
1. Assim que carregar pela primeira vez, a tela de **Opções** da extensão **abre automaticamente**.
2. Cole a chave da **OpenRouter** (`sk-or-...` — o Jev usa a mesma chave), clique em **Testar conexão** e depois em **Salvar**.
3. Abra a fila no PVendas **sem a tradução automática do Chrome ligada** (se a aba estiver traduzida, o robô para e avisa) → clique no ícone da extensão → **Ativar**.

### Como atualizar para uma versão nova depois
1. Baixe o novo ZIP, extraia e dê dois cliques em **`INSTALAR-WINDOWS.bat`** (ou **`instalar-mac-linux.command`**).
2. Em `chrome://extensions`, clique no ícone de atualizar (**↻**) no cartão da extensão **EDUCLY • Atendimento Oficial**. Suas chaves e configurações continuam salvas.

---

## Personalização e Manutenção (sem mexer em código)

Na tela de **Opções** da extensão existem 4 abas:
- **Geral:** provedor de IA, chave, modelo, modo de operação e notas extras.
- **Variáveis e Links:** centraliza marca (`{BRAND}`), links oficiais (`{AUTH_URL}`, `{RESET_CACHE_URL}`, `{TERMS_LINKS}`), os **10 links de inscrição (`{START_LINK}`)**, prazos (`{PATH_DAYS}`, `{DAILY_MINUTES}`, `{GUARANTEE_DAYS}`, `{CANCEL_LINK_DAYS}`), valores das ofertas O1/O2/O3 (com cálculo automático do valor total), percentual da RS e saudações por idioma. Alterou uma variável → todas as respostas, links autorizados e regras de prazo atualizam juntas.
- **Banco de Respostas:** editor visual por idioma e caso, com busca, inserção rápida de variáveis (`{START_LINK}`, `{AUTH_URL}`, `{OFFER_O1_TOTAL}`, `{EMAIL}`, etc.), **pré-visualização ao vivo** e **validação imediata das travas de segurança**.
- **Ativar / Backup:** liga/desliga idiomas ou casos específicos e permite **Exportar / Importar JSON** (sem chaves de API) para replicar as respostas da equipe em outros computadores em 1 clique.

No código-fonte, todas as variáveis padrão ficam centralizadas em `src/shared/variables.ts`.

---

## Idiomas suportados (10 idiomas)

- **Fluxo completo** (perguntas simples + conta, cobrança, cancelamento e fluxo de reembolso O1/O2/O3/RS/RFP/RBR): **Espanhol (`es`)**, **Inglês (`en`)** e **Francês (`fr`)**.
- **Perguntas simples** (saudação, encerramento, dúvidas sobre o curso, acesso, aplicativo, duração, certificado, aulas ao vivo, idioma da plataforma, preço, país, formas de pagamento, contato, fatura, lembrete, sem compra, vulnerabilidade/emprego e link de inscrição): **todos os 10 idiomas abaixo**. Nos 7 idiomas extras, qualquer pedido financeiro, de reembolso, cancelamento ou cobrança vai automaticamente para a equipe.

| Idioma | Código | Link oficial de inscrição (`PAY`) |
|---|---|---|
| Espanhol | `es` | `https://start.educly.app/esp-sm-controle-27-11` |
| Inglês | `en` | `https://start.educly.app/ing-sm-controle-27-11` |
| Francês | `fr` | `https://start.educly.app/fra-sm-controle-27-11` |
| Hindi | `hi` | `https://start.educly.app/hin-sm-controle-27-11` |
| Italiano | `it` | `https://start.educly.app/ita-sm-controle-27-11` |
| Japonês | `ja` | `https://start.educly.app/jap-sm-controle-27-11` |
| Polonês | `pl` | `https://start.educly.app/pol-sm-controle-09-12` |
| Tailandês | `th` | `https://start.educly.app/tha-sm-controle-09-12` |
| Coreano | `ko` | `https://start.educly.app/kor-sm-controle-09-12` |
| Alemão | `de` | `https://start.educly.app/ale-sm-controle-09-12` |

---

## Modos

| Modo | O que faz |
|---|---|
| **Atendimento Oficial** (padrão) | Percorre a fila e envia, sem pausas entre tickets. **Baixar relatório** gera um HTML (tem dado de cliente: não publicar). |
| **Aprovação manual** | Só a conversa aberta: mostra o rascunho para aprovar, inserir no campo ou descartar. |
| **Teste** | Percorre a fila e só mostra o que responderia (não escreve, não clica). Recomendado para validar mudanças. |

## Como decide

1. **Lê a tela** (`src/content`): espera conversa e cartão terminarem de carregar e ficarem estáveis; abre o "ver mais" dos pagamentos. Cartão carregando, indisponível ou de outro e-mail nunca vira "não encontramos sua compra".
2. **Triagem sem IA** (`src/shared/triage.ts`): risco, histórico e conta. Ameaça, banco, golpe, anexo, encaminhado, dados enviados, atendente conduzindo, oferta/recusa anterior, dentro dos 14 dias, duas assinaturas, reembolso feito, produto novo, etiqueta especial, Bot agendado → equipe (com a ação) ou ninguém. Etiquetas que só repetem a situação da conta ("Cancelamento agendado", "Assinatura encerrada", "Aceitou novo valor") não barram: a conta decide.
3. **Jev escolhe** (`src/shared/jev.ts`): entre os casos que sobraram para aquela conta. Se nenhum texto serve ou ele fica em dúvida numa mensagem sem cobrança nem risco (sem nexo, só conta a situação), o robô **pergunta como podemos ajudar** (caso `HELP`). Com cobrança, reembolso ou idioma em dúvida, equipe.
4. **O código escreve** (`src/shared/cases.ts` e `src/shared/cases-multilang.ts`): texto fixo aprovado nos 10 idiomas (com fluxo completo em `es`/`en`/`fr`), e quando cita cobrança, só o que está na tela.
5. **Jev revisa** o texto final contra a mensagem.
6. **Travas** (`src/shared/policy.ts`): links, promessas, ofertas, nomes, idioma, repetição, link de inscrição só para quem pediu e nunca para quem está sem dinheiro, cancelamento só se a conta mostrar.
7. **Envio** (`src/content/composer.ts`, no Atendimento Oficial ou na aprovação): confere o ticket antes de escrever e antes de clicar; não força botão desabilitado; não encosta em campo com texto; confirma a saída; para em dois erros seguidos.

**Link de cancelamento** (`sendCancelLink` em `src/content/panel.ts`): quando o cliente quer cancelar (ou pede reembolso fora do prazo) com a assinatura ATIVA, o robô clica em "Enviar link de cancelamento" no cartão e confirma (diálogo da página ou `confirm()` do navegador, aprovado pelo `confirm-main.js` só nesse clique). Se o link já foi mandado a esse e-mail nos últimos 7 dias (pelo robô ou na conversa), ele **não manda outro** e responde avisando que o link já foi enviado (`LINK_SENT`). "Enviar link de acesso" ele não aperta.

## Fluxo de reembolso (5.1 — `es`, `en`, `fr`)

| Situação (lida no cartão) | Resposta |
|---|---|
| Compra inicial dentro dos 14 dias, só o básico | `O1` (3 meses + Premium + certificados + e-book; Premium US$ 29 em es, US$ 39 em en/fr) |
| Dentro dos 14 dias, básico + Premium | `O2` (3 meses + AI Pack + certificados + e-book) |
| Dentro dos 14 dias, básico + Premium + AI Pack ou Combo | `O3` (3 meses + certificados + e-book) |
| Recusou a O1/O2/O3 (a IA confirma a recusa) | `RS` (60% mantendo o acesso) |
| Aceitou a oferta, resposta ambígua ou resposta à RS | Equipe |
| Compra inicial fora dos 14 dias | `RFP` (prazo expirou, política, termos; link de cancelamento só se também pediu para cancelar) |
| Cobrança de renovação | `RBR` (não reembolsável, 28 dias = treinamento, renovação mensal, termos); com a assinatura ativa, envia o texto e depois clica em "Enviar link de cancelamento" |

## Provedores de IA

| Provedor | Uso |
|---|---|
| **Jev** (`typesafe/jev-1.13-20260917`, pela OpenRouter) — **padrão** | Só decide (escolhe e revisa). ~US$ 0,00005 por chamada, ~0,35 s. Não escreve texto. |
| Claude, Gemini, OpenAI, OpenRouter, compatível | Alternativa. Também podem redigir o caso `INFO` (dúvida sobre o produto), só com os fatos oficiais. |

---

## Para desenvolvedores (editar o código e recompilar)

```bash
npm install
npm run typecheck
npm test
npm run build
```

Ou no Windows: `INSTALAR-WINDOWS.bat --rebuild` (também instala o Node.js automaticamente via `winget` caso não exista na máquina).

Sempre que alterar algo em `src/` ou `public/`, rode `npm run build` antes de dar `git commit` para manter a pasta `dist/` pronta para qualquer usuário que baixar o repositório.

### Estrutura

```text
INSTALAR-WINDOWS.bat        instalador automático 1 clique (Windows)
instalar-mac-linux.command  instalador automático 1 clique (Mac/Linux)
dist/                       extensão compilada e pronta para carregar no Chrome
src/background              service worker (decisão de IA, badge, relógio)
src/content                 reader, extractor, ticket, panel · queue, composer, index · overlay
src/shared                  signals, triage, facts, cases, cases-multilang, policy · jev, llm, http, storage
src/popup | src/options     interface da extensão
skills/                     educly-resposta-email/SKILL.md (entra no prompt dos LLMs)
tests/                      fixtures da tela real + bateria completa de testes (Vitest)
```
