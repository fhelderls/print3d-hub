import { NextRequest, NextResponse } from 'next/server';
import { runLens } from '@/lib/agents/lens';
import { runCopy } from '@/lib/agents/copy';
import { runPixel, generateCreativeImage } from '@/lib/agents/pixel';

export const maxDuration = 300; // 5 min timeout (Vercel)

export async function POST(req: NextRequest) {
  const start = Date.now();

  try {
    const { imageUrl, extraContext, generateImages = false } = await req.json();

    if (!imageUrl) {
      return NextResponse.json({ error: 'imageUrl é obrigatório' }, { status: 400 });
    }

    // ── ETAPA 1: LENS analisa a imagem ──────────────────────────────
    console.log('[Campaign] Iniciando LENS...');
    const lensStart = Date.now();
    const briefing = await runLens(imageUrl);
    const lensDuration = Date.now() - lensStart;
    console.log(`[Campaign] LENS concluído em ${lensDuration}ms`);

    // ── ETAPA 2: COPY + PIXEL em paralelo ────────────────────────────
    console.log('[Campaign] Iniciando COPY + PIXEL em paralelo...');
    const parallelStart = Date.now();

    const [copy, pixelOutput] = await Promise.all([
      runCopy(briefing, extraContext),
      runPixel(briefing, { variacoes_ab: { headline_funcional: '', headline_emocional: '', cta_urgencia: '', cta_beneficio: '' }, titulo_ml: '', titulo_shopee: '', descricao_marketplace: '', legenda_instagram: '', hashtags_instagram: [], script_tiktok: '' }),
    ]);

    // Re-run pixel com copy real após paralelo inicial
    const pixelFinal = await runPixel(briefing, copy);
    const parallelDuration = Date.now() - parallelStart;
    console.log(`[Campaign] COPY + PIXEL concluídos em ${parallelDuration}ms`);

    // ── ETAPA 3: Gerar imagens reais (opcional, mais lento) ──────────
    let creativosComImagem = pixelFinal.criativos;
    if (generateImages) {
      console.log('[Campaign] Gerando imagens com DALL-E 3...');
      const imageResults = await Promise.allSettled(
        pixelFinal.criativos.map(c => generateCreativeImage(c))
      );
      creativosComImagem = pixelFinal.criativos.map((c, i) => ({
        ...c,
        url_gerado: imageResults[i].status === 'fulfilled' ? (imageResults[i] as PromiseFulfilledResult<string | null>).value ?? undefined : undefined,
      }));
    }

    const totalDuration = Date.now() - start;
    console.log(`[Campaign] Pipeline completo em ${totalDuration}ms`);

    return NextResponse.json({
      ok: true,
      durations: { lens: lensDuration, parallel: parallelDuration, total: totalDuration },
      briefing,
      copy,
      pixel: { ...pixelFinal, criativos: creativosComImagem },
    });

  } catch (err) {
    console.error('[Campaign API] Erro:', err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro interno' },
      { status: 500 }
    );
  }
}
