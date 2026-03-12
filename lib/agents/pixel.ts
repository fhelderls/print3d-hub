import OpenAI from 'openai';
import type { LensBriefing, CopyOutput, PixelOutput, CreativeSpec, CreativeFormat } from '@/types';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const FORMATS: { format: CreativeFormat; width: number; height: number; label: string }[] = [
  { format: 'instagram_feed',    width: 1080, height: 1080, label: 'Instagram Feed (quadrado)' },
  { format: 'instagram_stories', width: 1080, height: 1920, label: 'Instagram Stories / Reels' },
  { format: 'tiktok',            width: 1080, height: 1920, label: 'TikTok' },
  { format: 'mercadolivre',      width: 500,  height: 500,  label: 'Mercado Livre thumbnail' },
  { format: 'shopee',            width: 800,  height: 800,  label: 'Shopee banner' },
];

export async function runPixel(
  briefing: LensBriefing,
  copy: CopyOutput,
  imageUrl?: string
): Promise<PixelOutput> {
  const prompt = `Você é PIXEL, especialista em geração de criativos para e-commerce 3D.

Dado este briefing de produto, gere especificações detalhadas de criativo para 5 formatos.
Retorne SOMENTE JSON válido.

BRIEFING:
- Produto: ${briefing.produto_identificado}
- Paleta sugerida: ${briefing.paleta_sugerida.join(', ')}
- Estilo visual: ${briefing.estilo_visual_recomendado}
- Público: ${briefing.publico_alvo}
- Tom: ${briefing.tom_comunicacao}

COPY DISPONÍVEL:
- Headline funcional: ${copy.variacoes_ab.headline_funcional}
- Headline emocional: ${copy.variacoes_ab.headline_emocional}
- CTA urgência: ${copy.variacoes_ab.cta_urgencia}
- CTA benefício: ${copy.variacoes_ab.cta_beneficio}

Para cada formato, retorne no JSON:
{
  "criativos": [
    {
      "format": "instagram_feed" | "instagram_stories" | "tiktok" | "mercadolivre" | "shopee",
      "prompt_geracao": "prompt detalhado em inglês para DALL-E 3 gerar imagem de fundo/contexto do produto — SEM texto na imagem, apenas cenário/ambiente. Seja específico sobre luz, textura, ambiente, estilo fotográfico.",
      "texto_overlay": {
        "headline": "texto principal do criativo",
        "subtitulo": "texto secundário (opcional)",
        "cta": "call to action"
      },
      "paleta_cores": ["#HEX1", "#HEX2", "#HEX3"]
    }
  ]
}

REGRAS por formato:
- instagram_feed: cenário lifestyle limpo, headline curta, impacto visual
- instagram_stories: fundo bold, texto grande legível, CTA claro no final
- tiktok: cores saturadas, headline que para o scroll em 2 segundos
- mercadolivre: fundo BRANCO puro, produto em destaque sem distrações
- shopee: fundo colorido vivo, preço e benefício visíveis`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 1500,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: prompt }],
  });

  const raw = response.choices[0].message.content ?? '{}';
  const parsed = JSON.parse(raw);
  const specs: CreativeSpec[] = (parsed.criativos ?? []).map((c: Partial<CreativeSpec & { format: CreativeFormat }>) => {
    const fmt = FORMATS.find(f => f.format === c.format) ?? FORMATS[0];
    return {
      format: c.format ?? 'instagram_feed',
      width: fmt.width,
      height: fmt.height,
      prompt_geracao: (c as Record<string, unknown>).prompt_geracao as string ?? '',
      texto_overlay: (c as Record<string, unknown>).texto_overlay as CreativeSpec['texto_overlay'] ?? { headline: '', cta: '' },
      paleta_cores: (c as Record<string, unknown>).paleta_cores as string[] ?? briefing.paleta_sugerida,
    } satisfies CreativeSpec;
  });

  return {
    criativos: specs,
    produto: briefing.produto_identificado,
    gerado_em: new Date().toISOString(),
  };
}

// Gera imagem real via DALL-E 3 para um criativo específico
export async function generateCreativeImage(spec: CreativeSpec): Promise<string | null> {
  try {
    const size = spec.format === 'instagram_feed' || spec.format === 'mercadolivre' || spec.format === 'shopee'
      ? '1024x1024'
      : '1024x1792';

    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: spec.prompt_geracao,
      size,
      quality: 'standard',
      n: 1,
    });

    return response.data?.[0]?.url ?? null;
  } catch (err) {
    console.error('[PIXEL] Erro ao gerar imagem:', err);
    return null;
  }
}
