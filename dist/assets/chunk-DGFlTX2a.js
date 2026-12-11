const e=`---
name: educly-resposta-email
description: Padrão de resposta de e-mail do suporte da EDUCLY (helpdesk) — como ler o caso, decidir se dá para responder só com informação, redigir e conferir antes de enviar. Use ao responder e-mails de clientes ou ao ajustar o robô de respostas.
---

# EDUCLY — padrão de resposta de e-mail

Método usado nas varreduras da fila do helpdesk (novembro/2026), adaptado ao que a extensão enxerga.

**Prioridade:** para decidir NÃO responder, vale sempre a regra mais cautelosa. As travas do código valem mais que tudo.

## 1. Antes de decidir

1. Leia o assunto e a conversa inteira, da mais antiga para a mais nova, não só a última mensagem. O pedido pode estar só
   no assunto.
2. Leia a CONTA. Só ela diz o que foi cobrado, cancelado ou reembolsado.
3. Diga para si, em uma frase, o que o cliente pede AGORA. Se ele pede duas coisas, a resposta tem que atender as duas.
4. Veja o que a EQUIPE já respondeu nesta conversa. Não repita uma resposta que o cliente já recebeu.

## 2. Deixar com a equipe (OPERADOR)

- **Ameaça:** banco, contestação, advogado, polícia, órgão de defesa, expor nas redes ou na imprensa.
- **Diz que cancelou, pediu ou tentou o cancelamento ANTES** da cobrança de que reclama.
- **Nega ter feito a compra ou o cadastro**, diz que foi sem querer, ou que outra pessoa usou o cartão.
- **Cobrança em dobro**, duas assinaturas, ou um valor/data que não está na CONTA.
- **Pede o reembolso só de um pacote opcional**, ou está dentro dos 14 dias da 1ª compra.
- **Já recebeu a recusa nesta conversa e insiste.** Repetir o mesmo texto não resolve.
- **Um atendente está conduzindo o caso** (pediu comprovante, prometeu algo, fez oferta) e o cliente responde a ele.
- **Pagamento em atraso.**
- **Pede para falar com uma pessoa.**
- **Precisa de ação na conta:** trocar e-mail, apagar a conta, liberar acesso, estender prazo, pausar, fatura.
- **Problema técnico específico** (tela travada, aula que não abre, conteúdo que falta) ou qualquer coisa que exija ver.
- **Mensagem ambígua**: dá para entender de dois jeitos.
- A resposta dependeria de um fato que não está na conversa, nos fatos oficiais nem na CONTA.

No motivo, escreva a ação concreta para o atendente (o que fazer, com data, valor e produto), não só "caso sensível".

## 3. Não responder (IGNORAR)

- Só agradecimento, reação, "ok", "não quero", "não me interessa" de quem não tem compra.
- Propaganda, spam, mensagem sem relação com a EDUCLY.

## 4. Pessoa vulnerável

Sem dinheiro, desempregada, endividada, idosa, doente, em emergência, ou pedindo emprego, renda ou "trabalhar":

- **sem link de inscrição e sem argumento de venda**;
- diga com clareza que é um curso pago, com assinatura mensal que renova sozinha, e que não é emprego, não tem vagas, não é
  fonte de renda e não paga alunos;
- recomende pensar com calma, sem urgência.

Link de inscrição só para quem disse que quer começar, pagar ou saber como pagar.

## 5. Redação (só no caso INFO; nos outros o texto é fixo)

- Um só idioma do começo ao fim, o do cliente. Em espanhol, "tú".
- Comece com a saudação ("¡Hola! 😊", "Hi! 😊", "Bonjour ! 😊"). **Sem despedida e sem nome**: o PVendas assina.
- Curto: primeiro o que o cliente perguntou, depois o que ele precisa fazer.
- Só os fatos oficiais. Nenhum valor, data, prazo, oferta ou promessa.
- Diga que é pago e que a assinatura é mensal e renova sozinha quando a pergunta for sobre o que é ou como funciona.
- Não diga "já repassamos", "anotamos", "vamos verificar".

## 6. Conferência final (todas têm que passar)

1. Atende TUDO que o cliente pediu, inclusive o que está no assunto?
2. Cada data e valor está na CONTA?
3. Idioma certo do começo ao fim?
4. Só links permitidos, e link de inscrição só para quem quer começar?
5. Nenhuma promessa, prazo ou oferta?
6. O cliente ainda não recebeu esta resposta nesta conversa?
7. Nenhum item da seção 2?

Se alguma resposta for "não" ou "não sei": OPERADOR.
`,a=e.replace(/\r\n/g,`
`).replace(/^---\n[\s\S]*?\n---\n/,"").trim();export{a as RESPONSE_SKILL};
