import OpenAI from 'openai';
import type { LensBriefing } from '@/types';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const LENS_SYSTEM_PROMPT = `Você é LENS, especialista em análise visual de produtos para e-commerce de impressão 3D.

Ao receber uma imagem de produto, analise e retorne um briefing estruturado em JSON.
Seja preciso e objetivo — entregue insights acionáveis, não descreva o óbvio.

Retorne SOMENTE JSON válido no formato LensBriefing.`;

export async function runLens(imageUrl: string): Promise<LensBriefing> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 1000,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: LENS_SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: imageUrl, detail: 'high' },
          },
          {
            type: 'text',
            text: `Analise este produto impresso em 3D e retorne o briefing completo em JSON com os campos:
{
  "produto_identificado": string,
  "categoria": string,
  "material_aparente": string,
  "qualidade_foto": "boa" | "media" | "ruim",
  "sugestoes_foto": string[],
  "pontos_fortes_visuais": string[],
  "pontos_fracos_visuais": string[],
  "cor_dominante": string (nome da cor),
  "paleta_sugerida": string[] (4 cores HEX para criativos),
  "estilo_visual_recomendado": string,
  "publico_alvo": string,
  "tom_comunicacao": string,
  "cenarios_de_uso": string[] (3 cenários),
  "keywords_seo": string[] (8-10 keywords em português)
}`,
          },
        ],
      },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';

  try {
    return JSON.parse(raw) as LensBriefing;
  } catch {
    throw new Error('LENS: falha ao processar análise de imagem');
  }
}
