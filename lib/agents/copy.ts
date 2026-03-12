import OpenAI from 'openai';
import type { LensBriefing, CopyOutput } from '@/types';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const COPY_SYSTEM_PROMPT = `Você é COPY, especialista em copywriting para e-commerce de produtos impressos em 3D no Brasil.

REGRAS ABSOLUTAS:
- PROIBIDO: "produto incrível", "qualidade premium", "não perca", "aproveite", clichês genéricos
- OBRIGATÓRIO: especificidade, benefício real e concreto, linguagem direta
- Tom: confiante, direto, como um artesão que conhece profundamente seu produto
- Textos em português brasileiro

Retorne SOMENTE JSON válido.`;

export async function runCopy(briefing: LensBriefing, extraContext?: string): Promise<CopyOutput> {
  const prompt = `
Crie o pacote completo de copywriting para este produto:

BRIEFING DO PRODUTO:
- Produto: ${briefing.produto_identificado}
- Categoria: ${briefing.categoria}
- Público-alvo: ${briefing.publico_alvo}
- Tom de comunicação: ${briefing.tom_comunicacao}
- Pontos fortes: ${briefing.pontos_fortes_visuais.join(', ')}
- Cenários de uso: ${briefing.cenarios_de_uso.join(', ')}
- Keywords SEO: ${briefing.keywords_seo.join(', ')}
${extraContext ? `- Contexto adicional: ${extraContext}` : ''}

Retorne JSON com todos os campos:
{
  "titulo_ml": string (máx 60 chars, inclua produto + benefício + material),
  "titulo_shopee": string (máx 60 chars, ligeiramente diferente do ML),
  "descricao_marketplace": string (300-500 palavras: problema → características → diferenciais → bullets → CTA),
  "legenda_instagram": string (150-200 chars, gancho forte na 1ª linha, sem emojis excessivos),
  "hashtags_instagram": string[] (6-8 hashtags relevantes sem #),
  "script_tiktok": string (roteiro 30-60s: gancho 0-3s / desenvolvimento / CTA),
  "variacoes_ab": {
    "headline_funcional": string (foca no que resolve),
    "headline_emocional": string (foca em como faz sentir),
    "cta_urgencia": string (cria urgência real, não fake),
    "cta_beneficio": string (destaca o benefício de agir agora)
  }
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 1500,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: COPY_SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';

  try {
    return JSON.parse(raw) as CopyOutput;
  } catch {
    throw new Error('COPY: falha ao gerar textos');
  }
}
