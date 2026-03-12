import { NextRequest, NextResponse } from 'next/server';
import { runOrion } from '@/lib/agents/orion';
import { runScout } from '@/lib/agents/scout';
import { runLens } from '@/lib/agents/lens';
import { runCopy } from '@/lib/agents/copy';
import type { AgentResult } from '@/types';

export async function POST(req: NextRequest) {
  const start = Date.now();

  try {
    const body = await req.json();
    const { userMessage, imageUrl, context } = body;

    if (!userMessage) {
      return NextResponse.json({ error: 'userMessage é obrigatório' }, { status: 400 });
    }

    // 1. ORION interpreta e monta o plano
    const plan = await runOrion({ userMessage, imageUrl, context });

    const results: AgentResult[] = [];

    // 2. Executa agentes conforme o plano
    for (const agentName of plan.agentsToCall) {
      const agentStart = Date.now();

      try {
        switch (agentName) {
          case 'SCOUT': {
            const data = await runScout(context?.scoutInput ?? {});
            results.push({ agent: 'SCOUT', success: true, data, durationMs: Date.now() - agentStart });
            break;
          }

          case 'LENS': {
            if (!imageUrl) throw new Error('LENS requer imageUrl');
            const data = await runLens(imageUrl);
            results.push({ agent: 'LENS', success: true, data, durationMs: Date.now() - agentStart });
            break;
          }

          case 'COPY': {
            // COPY depende do output do LENS
            const lensResult = results.find(r => r.agent === 'LENS');
            if (!lensResult?.data) throw new Error('COPY requer briefing do LENS');
            const data = await runCopy(lensResult.data as Parameters<typeof runCopy>[0]);
            results.push({ agent: 'COPY', success: true, data, durationMs: Date.now() - agentStart });
            break;
          }

          case 'PIXEL': {
            // PIXEL: por enquanto retorna specs (geração de imagem via API externa na próxima sprint)
            const lensResult = results.find(r => r.agent === 'LENS');
            results.push({
              agent: 'PIXEL',
              success: true,
              data: { message: 'PIXEL: geração de criativos configurada para Sprint 2', briefing: lensResult?.data },
              durationMs: Date.now() - agentStart,
            });
            break;
          }

          case 'RADAR': {
            results.push({
              agent: 'RADAR',
              success: true,
              data: { message: 'RADAR: consulte o painel de pedidos em /pedidos' },
              durationMs: Date.now() - agentStart,
            });
            break;
          }

          default:
            results.push({
              agent: agentName,
              success: false,
              error: `Agente ${agentName} ainda não implementado nesta rota`,
              durationMs: Date.now() - agentStart,
            });
        }
      } catch (err) {
        results.push({
          agent: agentName,
          success: false,
          error: err instanceof Error ? err.message : 'Erro desconhecido',
          durationMs: Date.now() - agentStart,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      plan,
      results,
      totalDurationMs: Date.now() - start,
    });
  } catch (err) {
    console.error('[ORION API] Erro:', err);
    return NextResponse.json({ ok: false, error: 'Erro interno do coordenador' }, { status: 500 });
  }
}
