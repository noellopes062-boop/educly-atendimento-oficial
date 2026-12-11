import { DEFAULT_VARS, type BotVariables } from './variables';

/**
 * Fatos oficiais do produto: os ÚNICOS que a IA pode usar no caso INFO.
 * Casos com dinheiro, conta ou cancelamento não usam isto: o texto deles é fixo (cases.ts).
 */
export { ALLOWED_LINKS } from './cases';

export function buildProductFacts(vars: BotVariables = DEFAULT_VARS): string {
  return `- ${vars.brand} é um curso em linha, pago, para aprender a usar Inteligência Artificial. Suscripción/assinatura mensal que se renova sozinha a cada ${vars.billingCycleDays} dias até ser cancelada. NÃO é grátis.
- 100% digital: sem envio físico. Atendimento só por e-mail (sem telefone e sem WhatsApp). Funciona em qualquer país.
- Trilha principal: ${vars.pathDays} dias, cerca de ${vars.dailyMinutes} minutos por dia, no ritmo do aluno, sem experiência prévia. A trilha de ${vars.pathDays} dias não limita a assinatura, que continua mensal.
- 4 módulos e 7 trilhas (Gemini, ChatGPT, DeepSeek, Lovable, Midjourney...). Vários idiomas na plataforma, entre eles espanhol, francês, inglês, português e alemão (troca nas configurações).
- Sem aulas ao vivo nem horário fixo; as aulas podem ser revistas e o progresso fica salvo.
- Acesso só pelo navegador (celular, computador ou Mac): ${vars.authUrl}, com o mesmo e-mail da compra. NÃO há aplicativo na App Store nem na Play Store.
- Certificados: aba "Certificados", ao concluir.
- EDI é o assistente de IA dentro da plataforma; pedir cancelamento ou reembolso ao EDI não vale: só por e-mail ao suporte.
- Pacotes opcionais (Premium, AI Pack, Combo, Desafio de 3 Dias) são pagamento único e não são obrigatórios.
- O valor e as formas de pagamento aparecem na página de pagamento antes de confirmar. Não confirme nem negue uma forma específica (Pix, Yape, transferência, dinheiro...).
- NÃO é emprego, não tem vagas, não é fonte de renda, não paga alunos, não é pirâmide. Os anúncios são exemplos, sem garantia de resultado.
- As cobranças podem aparecer no extrato como "paddle*EDUCLY", "educly.app" ou "AD EDUCLY".`;
}

export const PRODUCT_FACTS = buildProductFacts(DEFAULT_VARS);
