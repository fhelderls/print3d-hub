import OpenAI from 'openai';
import type { ScoutInput, ScoutOutput, ScoutProductResult } from '@/types';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SCOUT_SYSTEM_PROMPT = `Você é SCOUT, especialista em pesquisa e validação de produtos para loja de impressão 3D no Brasil.

Sua missão: identificar produtos com demanda real, margem viável e baixa concorrência nos marketplaces brasileiros (Mercado Livre, Shopee, TikTok Shop).

Para cada produto analisado, retorne dados no formato JSON especificado.

Score de oportunidade (0–100):
- Volume de busca alto (30 pts)
- Concorrência baixa (25 pts)  
- Margem > 60% (25 pts)
- Tendência de alta (20 pts)

Priorize: organizadores, utilidades domésticas, peças técnicas, gifts personalizáveis, decoração minimalista.
Evite: produtos com custo de impressão > 40% do preço de venda ou com grandes lojistas dominando.

Retorne JSON com: { "top_produtos": [...], "resumo": "texto", "gerado_em": "ISO date" }`;

export async function runScout(input: ScoutInput): Promise<ScoutOutput> {
  const userPrompt = `
Pesquise produtos de impressão 3D para vender nos marketplaces brasileiros.
${input.categoria ? `Categoria foco: ${input.categoria}` : 'Todas as categorias'}
${input.nicho ? `Nicho específico: ${input.nicho}` : ''}
${input.filamento_disponivel_gramas ? `Filamento disponível: ${input.filamento_disponivel_gramas}g` : ''}
${input.horas_impressora_disponiveis ? `Horas disponíveis de impressora: ${input.horas_impressora_disponiveis}h` : ''}

Retorne um Top 5 de produtos com maior score de oportunidade agora.
Use dados reais do mercado brasileiro de 2024–2025.

Formato obrigatório por produto:
{
  "produto": string,
  "categoria": string,
  "score_oportunidade": number (0-100),
  "preco_medio_mercado": number (reais),
  "estimativa_custo_impressao": number (reais),
  "margem_estimada_pct": number,
  "concorrentes_ativos": number,
  "tendencia": "subindo" | "estavel" | "caindo",
  "principais_reclamacoes_concorrentes": string[],
  "angulo_diferenciacao": string,
  "recomendacao": "imprimir" | "aguardar" | "descartar",
  "fontes": string[]
}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 2000,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SCOUT_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';

  try {
    const result = JSON.parse(raw);
    return {
      top_produtos: (result.top_produtos ?? []) as ScoutProductResult[],
      resumo: result.resumo ?? '',
      gerado_em: new Date().toISOString(),
    };
  } catch {
    return { top_produtos: [], resumo: 'Erro ao processar pesquisa.', gerado_em: new Date().toISOString() };
  }
}
