# 🖨️ Print3D Hub

Plataforma de gestão end-to-end para lojistas de produtos impressos em 3D.
Ciclo completo: Pesquisa → Criativo → Publicação → Notificação de Vendas.

## Agentes de IA

| Agente | Função | Sprint |
|--------|--------|--------|
| ORION (coordenador) | Interpreta input e roteia para agentes | MVP |
| SCOUT | Pesquisa e validação de produtos | Sprint 1 |
| LENS | Análise visual de foto do produto | Sprint 1 |
| COPY | Copywriting multi-canal | Sprint 1 |
| PIXEL | Geração de criativos visuais | Sprint 2 |
| SCHEDULER | Agendamento e publicação | Sprint 2 |
| RADAR | Monitoramento de vendas em tempo real | Sprint 1 |
| STOCK | Fila de produção + estoque de filamento | Sprint 1 |
| ANALYST | Relatórios e métricas de performance | Sprint 3 |

## Setup

```bash
npm install
cp .env.example .env.local   # preencher todas as variáveis
# Executar lib/db/schema.sql no Supabase SQL Editor
npm run dev
```

## Endpoint Principal

`POST /api/agents/orion` — ponto de entrada único para todos os agentes.

## Webhooks

- `POST /api/webhooks/mercadolivre` — pedidos ML em tempo real
- `POST /api/webhooks/shopee` — pedidos Shopee em tempo real
