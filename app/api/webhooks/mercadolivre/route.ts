import { NextRequest, NextResponse } from 'next/server';
import { parseMLWebhook, formatOrderWhatsApp, getOrderUrgency } from '@/lib/agents/radar';
import { sendWhatsApp } from '@/lib/integrations/whatsapp';
import type { Order } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();

    // ML envia notificações de vários tipos — filtramos apenas orders
    const topic = payload?.topic ?? payload?.type ?? '';
    if (!['orders', 'payments'].includes(topic)) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    // Parseia payload para Order parcial
    const partial = parseMLWebhook(payload);

    // TODO: buscar detalhes completos do pedido via ML API
    // Por ora, constrói objeto mínimo para notificação imediata
    const order: Order = {
      id: crypto.randomUUID(),
      canal: 'mercadolivre',
      canal_order_id: partial.canal_order_id ?? '',
      produto_nome: payload?.order_items?.[0]?.item?.title ?? 'Produto ML',
      quantidade: payload?.order_items?.[0]?.quantity ?? 1,
      valor_total: payload?.total_amount ?? 0,
      status: 'novo',
      prazo_envio: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // +2 dias padrão ML
      criado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
      endereco_cidade: payload?.shipping?.receiver_address?.city?.name,
      endereco_uf: payload?.shipping?.receiver_address?.state?.name,
      comprador_nome: payload?.buyer?.first_name,
    };

    // Notificação WhatsApp imediata
    const ownerPhone = process.env.OWNER_WHATSAPP ?? '';
    if (ownerPhone) {
      const message = formatOrderWhatsApp(order);
      await sendWhatsApp(ownerPhone, message);
    }

    // TODO: salvar order no Supabase
    // TODO: acionar STOCK para adicionar à fila de produção
    // TODO: acionar ANALYST para registrar venda

    console.log(`[ML Webhook] Pedido processado: ${order.canal_order_id}`, {
      urgencia: getOrderUrgency(order),
    });

    return NextResponse.json({ ok: true, order_id: order.id });
  } catch (err) {
    console.error('[ML Webhook] Erro:', err);
    return NextResponse.json({ ok: false, error: 'Erro interno' }, { status: 500 });
  }
}

// ML faz GET para validar o endpoint durante configuração
export async function GET() {
  return NextResponse.json({ ok: true, service: 'print3d-hub-ml-webhook' });
}
