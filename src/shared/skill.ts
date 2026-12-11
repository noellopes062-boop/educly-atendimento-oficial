import raw from '../../skills/educly-resposta-email/SKILL.md?raw';

/**
 * Skill "educly-resposta-email": padrão de leitura, decisão, redação e conferência do helpdesk.
 * A fonte é o .md; aqui só sai o cabeçalho. É texto fixo: entra no bloco estático (Prompt Caching).
 */
export const RESPONSE_SKILL: string = raw.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').trim();
