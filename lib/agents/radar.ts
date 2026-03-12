import type { Order, RadarAlert, OrderChannel } from '@/types';

// Formata a mensagem WhatsApp de nova venda
export function formatOrderWhatsApp(order: Order): string {
  const prioridade = getOrderUrgency(order);
  const emoji = prioridade === 'critico' ? '🚨' : prioridade === 'urgente' ? '⚡' : '🛍️';
  const canalLabel: Record<OrderChannel, string> = {
    mercadolivre: 'Mercado Livre',
    shopee: 'Shopee',
    tiktokshop: 'TikTok Shop',
    instagram: 'Instagram',
  };
  const prazoDate = new Date(order.prazo_envio);
  const hoje = new Date();
  const diasRestantes = Math.ceil((prazoDate.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

  return `${emoji} *NOVA VENDA — ${canalLabel[order.canal]}*

📦 Produto: ${order.produto_nome}${order.produto_variacao ? ` (${order.produto_variacao})` : ''}
🔢 Quantidade: ${order.quantidade}x
💰 Valor: R$ ${order.valor_total.toFixed(2)}
📍 Local: ${order.endereco_cidade ?? '—'}/${order.endereco_uf ?? '—'}
📅 Prazo envio: ${prazoDate.toLocaleDateString('pt-BR')} (${diasRestantes}d restantes)

${diasRestantes <= 1 ? '🔴 *URGENTE: despachar hoje!*' : diasRestantes <= 2 ? '🟡 Iniciar impressão em breve' : '🟢 Prazo confortável'}

ID Pedido: ${order.canal_order_id}`;
}

export function getOrderUrgency(order: Order): 'critico' | 'urgente' | 'normal' {
  const prazoDate = new Date(order.prazo_envio);
  const hoje = new Date();
  const horasRestantes = (prazoDate.getTime() - hoje.getTime()) / (1000 * 60 * 60);

  if (horasRestantes <= 4) return 'critico';
  if (horasRestantes <= 24) return 'urgente';
  return 'normal';
}

export function generateAlerts(orders: Order[]): RadarAlert[] {
  const alerts: RadarAlert[] = [];
  const agora = new Date().toISOString();

  for (const order of orders) {
    const urgency = getOrderUrgency(order);

    if (urgency === 'critico') {
      alerts.push({
        tipo: 'sla_risco',
        urgencia: 'critico',
        mensagem: `Pedido ${order.canal_order_id} expira em menos de 4h! Produto: ${order.produto_nome}`,
        order_id: order.id,
        canal: order.canal,
        criado_em: agora,
      });
    } else if (urgency === 'urgente') {
      alerts.push({
        tipo: 'sla_risco',
        urgencia: 'urgente',
        mensagem: `Pedido ${order.canal_order_id} deve ser despachado hoje. Produto: ${order.produto_nome}`,
        order_id: order.id,
        canal: order.canal,
        criado_em: agora,
      });
    }
  }

  return alerts;
}

// Parseia payload de webhook do Mercado Livre para Order
export function parseMLWebhook(payload: Record<string, unknown>): Partial<Order> {
  return {
    canal: 'mercadolivre',
    canal_order_id: String(payload.id ?? ''),
    status: 'novo',
    criado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
  };
}

// Parseia payload de webhook da Shopee para Order
export function parseShopeeWebhook(payload: Record<string, unknown>): Partial<Order> {
  return {
    canal: 'shopee',
    canal_order_id: String(payload.ordersn ?? ''),
    status: 'novo',
    criado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
  };
}
