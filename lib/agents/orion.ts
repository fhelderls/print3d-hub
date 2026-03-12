import OpenAI from 'openai';
import type { OrionInput, OrionPlan, OrionIntent, AgentName } from '@/types';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const ORION_SYSTEM_PROMPT = `Você é ORION, o agente coordenador central do Print3D Hub.

Sua função exclusiva nesta chamada é: analisar o input do usuário e retornar um plano de execução em JSON.

Agentes disponíveis:
- SCOUT: pesquisa e validação de produtos nos marketplaces
- LENS: análise visual de foto de produto
- PIXEL: geração de criativos visuais
- COPY: geração de textos e copywriting
- SCHEDULER: agendamento e publicação de conteúdo
- RADAR: consulta de pedidos e vendas
- STOCK: gestão de fila de produção e estoque de filamento
- ANALYST: relatórios e análise de performance

Retorne SOMENTE JSON válido no formato:
{
  "intent": "PRODUCT_RESEARCH" | "GENERATE_CAMPAIGN" | "CHECK_ORDERS" | "UPDATE_PRODUCTION" | "GET_REPORT" | "MANAGE_STOCK" | "SCHEDULE_POST" | "GENERAL_QUERY",
  "agentsToCall": ["AGENTE1", "AGENTE2"],
  "parallel": true | false,
  "reasoning": "explicação curta em português de por que esses agentes foram escolhidos"
}

Regras de roteamento:
- Foto de produto → LENS primeiro, depois PIXEL + COPY em paralelo (parallel: true para PIXEL+COPY)
- "pesquisar produto" / "o que imprimir" → SCOUT
- "pedidos" / "vendas" / "quanto vendi" → RADAR
- "relatório" / "performance" / "margem" → ANALYST
- "fila" / "produção" / "filamento" → STOCK
- "publicar" / "postar" / "agendar" → SCHEDULER
- Campanha completa → LENS → [PIXEL, COPY] paralelo → SCHEDULER`;

export async function runOrion(input: OrionInput): Promise<OrionPlan> {
  const userContent = input.imageUrl
    ? [
        { type: 'text' as const, text: input.userMessage },
        { type: 'image_url' as const, image_url: { url: input.imageUrl } },
      ]
    : input.userMessage;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 300,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: ORION_SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';

  try {
    const plan = JSON.parse(raw) as OrionPlan;
    return plan;
  } catch {
    return {
      intent: 'GENERAL_QUERY' as OrionIntent,
      agentsToCall: [] as AgentName[],
      parallel: false,
      reasoning: 'Falha ao interpretar resposta do ORION.',
    };
  }
}
