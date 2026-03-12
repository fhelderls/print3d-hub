'use client';

import { useState, useEffect } from 'react';

const modules = [
  { href: '/pedidos',    icon: '📦', label: 'Central de Pedidos',  sub: 'RADAR — tempo real',       color: '#00E5FF', stat: '4 ativos' },
  { href: '/campanhas',  icon: '🎨', label: 'Gerar Campanha',      sub: 'LENS + COPY + PIXEL',      color: '#FF6B35', stat: '< 5 min' },
  { href: '/pesquisa',   icon: '🔍', label: 'Pesquisa Produtos',   sub: 'SCOUT — validar demanda',  color: '#7C3AED', stat: 'Top 5/sem' },
  { href: '/producao',   icon: '🏭', label: 'Fila de Produção',    sub: 'STOCK — impressoras',      color: '#10B981', stat: '3 na fila' },
  { href: '/relatorios', icon: '📊', label: 'Relatórios',          sub: 'ANALYST — métricas',       color: '#F59E0B', stat: 'Semanal' },
];

export default function Home() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const t = setInterval(() => setTime(new Date().toLocaleTimeString('pt-BR')), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ fontFamily: "'Outfit','DM Sans',sans-serif", background: '#06060F', minHeight: '100vh', color: '#E2E8F0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&display=swap'); *{box-sizing:border-box;margin:0;padding:0;} .mod-card{transition:all 0.2s cubic-bezier(0.4,0,0.2,1);cursor:pointer;text-decoration:none;} .mod-card:hover{transform:translateY(-4px);}`}</style>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🖨️</div>
        <div style={{ fontSize: 36, fontWeight: 800, color: '#fff', letterSpacing: '-1px', marginBottom: 8 }}>Print3D Hub</div>
        <div style={{ fontSize: 15, color: '#475569' }}>Sistema multi-agente · {time}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 260px)', gap: 16, maxWidth: 840 }}>
        {modules.map(m => (
          <a key={m.href} href={m.href} className="mod-card" style={{ background: '#0d0d1c', border: `1px solid ${m.color}25`, borderRadius: 16, padding: '22px 20px', display: 'block', boxShadow: `0 4px 24px ${m.color}10` }}>
            <div style={{ fontSize: 28, marginBottom: 12 }}>{m.icon}</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 4 }}>{m.label}</div>
            <div style={{ fontSize: 12, color: '#475569', marginBottom: 12 }}>{m.sub}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: m.color }}>{m.stat}</div>
          </a>
        ))}
      </div>
    </div>
  );
}
