'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Order, OrderStatus, OrderChannel, RadarAlert } from '@/types';

// ── MOCK DATA para desenvolvimento sem Supabase ──────────────────────────────
const MOCK_ORDERS: Order[] = [
  { id: '1', canal: 'mercadolivre', canal_order_id: 'ML-2024-001', produto_nome: 'Organizador de Cabos USB', quantidade: 2, valor_total: 47.80, status: 'imprimindo', prazo_envio: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(), criado_em: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(), endereco_cidade: 'São Paulo', endereco_uf: 'SP', comprador_nome: 'Carlos M.' },
  { id: '2', canal: 'shopee', canal_order_id: 'SPE-88291', produto_nome: 'Suporte Celular Mesa', quantidade: 1, valor_total: 29.90, status: 'aguardando_producao', prazo_envio: new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString(), criado_em: new Date(Date.now() - 30 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(), endereco_cidade: 'Curitiba', endereco_uf: 'PR', comprador_nome: 'Ana L.' },
  { id: '3', canal: 'mercadolivre', canal_order_id: 'ML-2024-002', produto_nome: 'Porta Temperos Magnético', quantidade: 3, valor_total: 89.70, status: 'pronto', prazo_envio: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(), criado_em: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(), endereco_cidade: 'Belo Horizonte', endereco_uf: 'MG', comprador_nome: 'Paulo R.' },
  { id: '4', canal: 'instagram', canal_order_id: 'IG-0042', produto_nome: 'Miniatura Personagem Custom', quantidade: 1, valor_total: 120.00, status: 'novo', prazo_envio: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(), criado_em: new Date(Date.now() - 10 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(), endereco_cidade: 'Rio de Janeiro', endereco_uf: 'RJ', comprador_nome: 'Juliana T.' },
  { id: '5', canal: 'shopee', canal_order_id: 'SPE-88305', produto_nome: 'Clipe Fone Ouvido', quantidade: 4, valor_total: 55.60, status: 'enviado', prazo_envio: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), criado_em: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(), endereco_cidade: 'Porto Alegre', endereco_uf: 'RS', comprador_nome: 'Marcos S.' },
  { id: '6', canal: 'mercadolivre', canal_order_id: 'ML-2024-003', produto_nome: 'Suporte Óculos de Sol', quantidade: 2, valor_total: 38.00, status: 'aguardando_producao', prazo_envio: new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString(), criado_em: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(), endereco_cidade: 'Fortaleza', endereco_uf: 'CE', comprador_nome: 'Beatriz N.' },
];

// ── HELPERS ──────────────────────────────────────────────────────────────────

function getHoursLeft(prazo: string) {
  return (new Date(prazo).getTime() - Date.now()) / 3_600_000;
}

function getUrgency(order: Order): 'critico' | 'urgente' | 'normal' | 'done' {
  if (order.status === 'enviado' || order.status === 'entregue' || order.status === 'cancelado') return 'done';
  const h = getHoursLeft(order.prazo_envio);
  if (h <= 4) return 'critico';
  if (h <= 24) return 'urgente';
  return 'normal';
}

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bg: string; dot: string }> = {
  novo:               { label: 'Novo',        color: '#60A5FA', bg: '#1e3a5f', dot: '#60A5FA' },
  aguardando_producao:{ label: 'Na fila',     color: '#F59E0B', bg: '#3d2e0a', dot: '#F59E0B' },
  imprimindo:         { label: 'Imprimindo',  color: '#A78BFA', bg: '#2e1f5e', dot: '#A78BFA' },
  pronto:             { label: 'Pronto',      color: '#34D399', bg: '#0d3322', dot: '#34D399' },
  enviado:            { label: 'Enviado',     color: '#10B981', bg: '#0a2419', dot: '#10B981' },
  entregue:           { label: 'Entregue',    color: '#6B7280', bg: '#1a1a2e', dot: '#6B7280' },
  cancelado:          { label: 'Cancelado',   color: '#EF4444', bg: '#3b0a0a', dot: '#EF4444' },
};

const CANAL_CONFIG: Record<OrderChannel, { label: string; color: string; icon: string }> = {
  mercadolivre: { label: 'Mercado Livre', color: '#FFE600', icon: '🟡' },
  shopee:       { label: 'Shopee',        color: '#FF5722', icon: '🟠' },
  tiktokshop:   { label: 'TikTok Shop',   color: '#00F2EA', icon: '🎵' },
  instagram:    { label: 'Instagram',     color: '#E1306C', icon: '📸' },
};

const STATUS_ORDER: OrderStatus[] = ['novo', 'aguardando_producao', 'imprimindo', 'pronto', 'enviado', 'entregue', 'cancelado'];

// ── COMPONENTS ───────────────────────────────────────────────────────────────

function UrgencyBadge({ order }: { order: Order }) {
  const urg = getUrgency(order);
  const h = getHoursLeft(order.prazo_envio);
  if (urg === 'done') return null;

  const cfg = {
    critico: { bg: '#3b0a0a', color: '#FCA5A5', border: '#EF4444', text: `${Math.ceil(h)}h CRÍTICO` },
    urgente: { bg: '#3d2000', color: '#FCD34D', border: '#F59E0B', text: `${Math.ceil(h)}h restantes` },
    normal:  { bg: '#0d1f10', color: '#86EFAC', border: '#22C55E', text: `${Math.ceil(h)}h` },
  }[urg];

  return (
    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, letterSpacing: '0.3px' }}>
      ⏱ {cfg.text}
    </span>
  );
}

function OrderCard({ order, onStatusChange }: { order: Order; onStatusChange: (id: string, status: OrderStatus) => void }) {
  const [expanded, setExpanded] = useState(false);
  const urg = getUrgency(order);
  const sc = STATUS_CONFIG[order.status];
  const cc = CANAL_CONFIG[order.canal];

  const urgBorder = urg === 'critico' ? '#EF4444' : urg === 'urgente' ? '#F59E0B' : '#1e1e35';
  const urgGlow = urg === 'critico' ? '0 0 20px #EF444430' : urg === 'urgente' ? '0 0 16px #F59E0B20' : 'none';

  return (
    <div style={{ background: '#0d0d1c', border: `1px solid ${urgBorder}`, borderRadius: 14, padding: 18, boxShadow: urgGlow, transition: 'all 0.2s', cursor: 'pointer' }} onClick={() => setExpanded(e => !e)}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/* Canal dot */}
        <div style={{ width: 36, height: 36, borderRadius: 10, background: '#13131f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0, border: '1px solid #1e1e35' }}>
          {cc.icon}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#fff', fontFamily: "'Outfit', sans-serif" }}>{order.produto_nome}</span>
            {order.quantidade > 1 && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 99, background: '#1e1e35', color: '#94A3B8' }}>×{order.quantidade}</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#475569' }}>{cc.label}</span>
            <span style={{ color: '#2a2a45', fontSize: 12 }}>·</span>
            <span style={{ fontSize: 12, color: '#475569' }}>{order.comprador_nome}</span>
            <span style={{ color: '#2a2a45', fontSize: 12 }}>·</span>
            <span style={{ fontSize: 12, color: '#475569' }}>{order.endereco_cidade}/{order.endereco_uf}</span>
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#fff', fontFamily: "'Outfit', sans-serif", marginBottom: 4 }}>
            R$ {order.valor_total.toFixed(2)}
          </div>
          <UrgencyBadge order={order} />
        </div>
      </div>

      {/* Status badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '1px solid #1a1a2e' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: sc.dot, display: 'inline-block', boxShadow: `0 0 6px ${sc.dot}` }} />
          <span style={{ fontSize: 13, color: sc.color, fontWeight: 600 }}>{sc.label}</span>
        </div>
        <span style={{ fontSize: 12, color: '#374151', transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', display: 'inline-block' }}>▾</span>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #1a1a2e' }} onClick={e => e.stopPropagation()}>
          <div style={{ fontSize: 12, color: '#475569', marginBottom: 10 }}>
            Pedido #{order.canal_order_id} · Criado {new Date(order.criado_em).toLocaleString('pt-BR')}
          </div>

          {/* Status flow */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Atualizar status</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {STATUS_ORDER.filter(s => s !== 'cancelado').map(s => {
                const cfg = STATUS_CONFIG[s];
                const isActive = order.status === s;
                return (
                  <button key={s} onClick={() => onStatusChange(order.id, s)} style={{
                    padding: '5px 12px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none',
                    background: isActive ? cfg.bg : '#13131f',
                    color: isActive ? cfg.color : '#475569',
                    outline: isActive ? `1px solid ${cfg.dot}` : '1px solid #1e1e35',
                    transition: 'all 0.15s',
                  }}>{cfg.label}</button>
                );
              })}
            </div>
          </div>

          {order.tempo_impressao_estimado_min && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 12px', background: '#13131f', borderRadius: 8, fontSize: 13, color: '#94A3B8' }}>
              🖨️ Tempo estimado de impressão: <strong style={{ color: '#fff' }}>{Math.floor(order.tempo_impressao_estimado_min / 60)}h {order.tempo_impressao_estimado_min % 60}min</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, color = '#00E5FF' }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ background: '#0d0d1c', border: `1px solid ${color}20`, borderRadius: 14, padding: '18px 20px' }}>
      <div style={{ fontSize: 12, color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', fontFamily: "'Outfit', sans-serif", lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: color, marginTop: 6, fontWeight: 500 }}>{sub}</div>}
    </div>
  );
}

function AlertBanner({ alerts }: { alerts: RadarAlert[] }) {
  if (!alerts.length) return null;
  const critical = alerts.filter(a => a.urgencia === 'critico');
  const urgent = alerts.filter(a => a.urgencia === 'urgente');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
      {critical.map((a, i) => (
        <div key={i} style={{ background: '#3b0a0a', border: '1px solid #EF4444', borderRadius: 10, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16 }}>🚨</span>
          <span style={{ fontSize: 13, color: '#FCA5A5', fontWeight: 600 }}>{a.mensagem}</span>
        </div>
      ))}
      {urgent.map((a, i) => (
        <div key={i} style={{ background: '#3d2000', border: '1px solid #F59E0B', borderRadius: 10, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16 }}>⚡</span>
          <span style={{ fontSize: 13, color: '#FCD34D', fontWeight: 600 }}>{a.mensagem}</span>
        </div>
      ))}
    </div>
  );
}

// ── PAGE ─────────────────────────────────────────────────────────────────────

type FilterStatus = 'ativos' | 'enviados' | 'todos';

export default function PedidosPage() {
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [filter, setFilter] = useState<FilterStatus>('ativos');
  const [canalFilter, setCanalFilter] = useState<OrderChannel | 'todos'>('todos');
  const [searchQ, setSearchQ] = useState('');
  const [newOrderAnim, setNewOrderAnim] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // Simula Realtime: novo pedido a cada 30s em dev
  useEffect(() => {
    const timer = setInterval(() => {
      const fake: Order = {
        id: crypto.randomUUID(),
        canal: (['mercadolivre', 'shopee'] as OrderChannel[])[Math.floor(Math.random() * 2)],
        canal_order_id: `NEW-${Date.now()}`,
        produto_nome: ['Suporte Notebook', 'Porta Cartão', 'Clipe Monitor'][Math.floor(Math.random() * 3)],
        quantidade: 1,
        valor_total: 35 + Math.random() * 80,
        status: 'novo',
        prazo_envio: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        criado_em: new Date().toISOString(),
        atualizado_em: new Date().toISOString(),
        endereco_cidade: 'São Paulo',
        endereco_uf: 'SP',
        comprador_nome: 'Cliente Novo',
      };
      setOrders(prev => [fake, ...prev]);
      setNewOrderAnim(fake.id);
      setLastUpdate(new Date());
      setTimeout(() => setNewOrderAnim(null), 3000);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const handleStatusChange = useCallback((id: string, status: OrderStatus) => {
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status, atualizado_em: new Date().toISOString() } : o));
  }, []);

  // Derived state
  const filteredOrders = orders.filter(o => {
    const statusMatch = filter === 'todos' ? true : filter === 'enviados' ? ['enviado', 'entregue'].includes(o.status) : !['enviado', 'entregue', 'cancelado'].includes(o.status);
    const canalMatch = canalFilter === 'todos' || o.canal === canalFilter;
    const searchMatch = !searchQ || o.produto_nome.toLowerCase().includes(searchQ.toLowerCase()) || o.canal_order_id.toLowerCase().includes(searchQ.toLowerCase()) || (o.comprador_nome ?? '').toLowerCase().includes(searchQ.toLowerCase());
    return statusMatch && canalMatch && searchMatch;
  }).sort((a, b) => {
    // Críticos primeiro, depois urgentes, depois por prazo
    const ua = getUrgency(a), ub = getUrgency(b);
    const urgScore = { critico: 0, urgente: 1, normal: 2, done: 3 };
    if (urgScore[ua] !== urgScore[ub]) return urgScore[ua] - urgScore[ub];
    return new Date(a.prazo_envio).getTime() - new Date(b.prazo_envio).getTime();
  });

  const activeOrders = orders.filter(o => !['enviado', 'entregue', 'cancelado'].includes(o.status));
  const criticalOrders = activeOrders.filter(o => getUrgency(o) === 'critico');
  const urgentOrders = activeOrders.filter(o => getUrgency(o) === 'urgente');
  const todayRevenue = orders.filter(o => {
    const created = new Date(o.criado_em);
    const today = new Date();
    return created.getDate() === today.getDate() && created.getMonth() === today.getMonth();
  }).reduce((s, o) => s + o.valor_total, 0);

  const alerts: RadarAlert[] = [
    ...criticalOrders.map(o => ({ tipo: 'sla_risco' as const, urgencia: 'critico' as const, mensagem: `${o.produto_nome} (${o.canal_order_id}) — prazo em ${Math.ceil(getHoursLeft(o.prazo_envio))}h!`, order_id: o.id, canal: o.canal, criado_em: new Date().toISOString() })),
    ...urgentOrders.map(o => ({ tipo: 'sla_risco' as const, urgencia: 'urgente' as const, mensagem: `${o.produto_nome} — enviar hoje (${Math.ceil(getHoursLeft(o.prazo_envio))}h restantes)`, order_id: o.id, canal: o.canal, criado_em: new Date().toISOString() })),
  ];

  const canais: (OrderChannel | 'todos')[] = ['todos', 'mercadolivre', 'shopee', 'instagram', 'tiktokshop'];

  return (
    <div style={{ fontFamily: "'Outfit', 'DM Sans', sans-serif", background: '#06060F', minHeight: '100vh', color: '#E2E8F0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #06060F; } ::-webkit-scrollbar-thumb { background: #222; border-radius: 4px; }
        @keyframes slideDown { from { opacity:0; transform:translateY(-16px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .new-order { animation: slideDown 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .live-dot { animation: pulse 1.5s infinite; }
        .filter-btn { border:none; cursor:pointer; transition:all 0.15s; font-family:inherit; }
        input { font-family:inherit; outline:none; }
      `}</style>

      {/* ── TOP BAR ── */}
      <div style={{ background: '#09090f', borderBottom: '1px solid #1a1a2e', padding: '16px 28px', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <a href="/" style={{ fontSize: 20, textDecoration: 'none' }}>🖨️</a>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>Central de Pedidos</div>
              <div style={{ fontSize: 12, color: '#475569' }}>RADAR — monitoramento em tempo real</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#34D399' }}>
              <span className="live-dot" style={{ width: 7, height: 7, borderRadius: '50%', background: '#34D399', display: 'inline-block' }} />
              Tempo real · {lastUpdate.toLocaleTimeString('pt-BR')}
            </div>
            <a href="/campanhas" style={{ padding: '7px 16px', borderRadius: 8, background: '#1e1e35', border: '1px solid #2a2a45', fontSize: 13, fontWeight: 600, color: '#94A3B8', textDecoration: 'none' }}>
              + Nova Campanha
            </a>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px' }}>

        {/* ── ALERTS ── */}
        <AlertBanner alerts={alerts} />

        {/* ── STATS ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
          <StatCard label="Pedidos Ativos" value={activeOrders.length} sub={`${filteredOrders.length} exibidos`} color="#00E5FF" />
          <StatCard label="Críticos" value={criticalOrders.length} sub="prazo < 4h" color="#EF4444" />
          <StatCard label="Urgentes" value={urgentOrders.length} sub="prazo < 24h" color="#F59E0B" />
          <StatCard label="Receita Hoje" value={`R$ ${todayRevenue.toFixed(0)}`} sub={`${orders.filter(o => { const d = new Date(o.criado_em); const t = new Date(); return d.getDate() === t.getDate(); }).length} pedidos`} color="#34D399" />
        </div>

        {/* ── FILTERS ── */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Status filter */}
          <div style={{ display: 'flex', gap: 4, background: '#0d0d1c', borderRadius: 10, padding: 4, border: '1px solid #1a1a2e' }}>
            {(['ativos', 'enviados', 'todos'] as FilterStatus[]).map(f => (
              <button key={f} className="filter-btn" onClick={() => setFilter(f)} style={{ padding: '6px 14px', borderRadius: 7, fontSize: 13, fontWeight: 600, background: filter === f ? '#1e1e35' : 'transparent', color: filter === f ? '#fff' : '#475569', outline: filter === f ? '1px solid #2a2a45' : 'none' }}>
                {f === 'ativos' ? 'Ativos' : f === 'enviados' ? 'Enviados' : 'Todos'}
              </button>
            ))}
          </div>

          {/* Canal filter */}
          <div style={{ display: 'flex', gap: 4, background: '#0d0d1c', borderRadius: 10, padding: 4, border: '1px solid #1a1a2e' }}>
            {canais.map(c => (
              <button key={c} className="filter-btn" onClick={() => setCanalFilter(c)} style={{ padding: '6px 14px', borderRadius: 7, fontSize: 13, fontWeight: 600, background: canalFilter === c ? '#1e1e35' : 'transparent', color: canalFilter === c ? (c === 'todos' ? '#fff' : CANAL_CONFIG[c as OrderChannel]?.color ?? '#fff') : '#475569', outline: canalFilter === c ? '1px solid #2a2a45' : 'none' }}>
                {c === 'todos' ? 'Todos' : CANAL_CONFIG[c as OrderChannel].label}
              </button>
            ))}
          </div>

          {/* Search */}
          <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Buscar produto, pedido, comprador..." style={{ flex: 1, minWidth: 200, padding: '9px 16px', background: '#0d0d1c', border: '1px solid #1a1a2e', borderRadius: 10, fontSize: 13, color: '#E2E8F0', '::placeholder': { color: '#475569' } } as React.CSSProperties} />
        </div>

        {/* ── ORDER LIST ── */}
        {filteredOrders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#374151' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
            <div style={{ fontSize: 15 }}>Nenhum pedido encontrado com esses filtros</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredOrders.map(order => (
              <div key={order.id} className={order.id === newOrderAnim ? 'new-order' : ''}>
                {order.id === newOrderAnim && (
                  <div style={{ background: '#0a2419', border: '1px solid #34D399', borderRadius: 8, padding: '8px 14px', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#34D399', fontWeight: 600 }}>
                    🔔 Nova venda recebida!
                  </div>
                )}
                <OrderCard order={order} onStatusChange={handleStatusChange} />
              </div>
            ))}
          </div>
        )}

        {/* ── PRODUCTION QUEUE SUMMARY ── */}
        <div style={{ marginTop: 32, background: '#0d0d1c', borderRadius: 14, padding: 24, border: '1px solid #1e1e35' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 16 }}>🏭 Fila de Produção</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {(['aguardando_producao', 'imprimindo', 'pronto', 'enviado'] as OrderStatus[]).map(s => {
              const cnt = orders.filter(o => o.status === s).length;
              const cfg = STATUS_CONFIG[s];
              return (
                <div key={s} style={{ background: '#13131f', borderRadius: 10, padding: '14px 16px', border: `1px solid ${cfg.dot}20` }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: cfg.color, fontFamily: "'Outfit', sans-serif" }}>{cnt}</div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{cfg.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
