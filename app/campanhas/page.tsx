'use client';

import { useState, useCallback, useRef } from 'react';
import type { LensBriefing, CopyOutput, PixelOutput, CreativeFormat } from '@/types';

// ── TYPES ─────────────────────────────────────────────────────────────────────

type Stage = 'idle' | 'uploading' | 'lens' | 'parallel' | 'done' | 'error';

interface CampaignResult {
  briefing: LensBriefing;
  copy: CopyOutput;
  pixel: PixelOutput;
  durations: { lens: number; parallel: number; total: number };
}

// ── HELPERS ───────────────────────────────────────────────────────────────────

const FORMAT_LABELS: Record<CreativeFormat, { label: string; dims: string; icon: string }> = {
  instagram_feed:    { label: 'Instagram Feed',    dims: '1080×1080',  icon: '🟣' },
  instagram_stories: { label: 'Stories / Reels',   dims: '1080×1920',  icon: '🔵' },
  tiktok:            { label: 'TikTok',             dims: '1080×1920',  icon: '⚫' },
  mercadolivre:      { label: 'Mercado Livre',      dims: '500×500',    icon: '🟡' },
  shopee:            { label: 'Shopee',             dims: '800×800',    icon: '🟠' },
};

const STAGE_LABELS: Record<Stage, string> = {
  idle:      '',
  uploading: 'Enviando imagem...',
  lens:      'LENS analisando produto...',
  parallel:  'COPY + PIXEL gerando em paralelo...',
  done:      'Campanha pronta!',
  error:     'Erro na geração',
};

const STAGE_STEPS = [
  { key: 'upload',   label: 'Upload',    agent: '',       done: (s: Stage) => ['lens','parallel','done'].includes(s) },
  { key: 'lens',     label: 'LENS',      agent: '👁️',     done: (s: Stage) => ['parallel','done'].includes(s) },
  { key: 'parallel', label: 'COPY+PIXEL',agent: '✍️🎨',   done: (s: Stage) => s === 'done' },
  { key: 'done',     label: 'Pronto',    agent: '✅',     done: (s: Stage) => s === 'done' },
];

// ── SUB-COMPONENTS ────────────────────────────────────────────────────────────

function ProgressBar({ stage }: { stage: Stage }) {
  const pct = { idle: 0, uploading: 15, lens: 40, parallel: 75, done: 100, error: 100 }[stage];
  const color = stage === 'error' ? '#EF4444' : stage === 'done' ? '#34D399' : '#00E5FF';

  return (
    <div style={{ height: 3, background: '#1a1a2e', borderRadius: 99, overflow: 'hidden', marginBottom: 20 }}>
      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)', boxShadow: `0 0 8px ${color}` }} />
    </div>
  );
}

function StepIndicator({ stage }: { stage: Stage }) {
  const activeIdx = { idle: -1, uploading: 0, lens: 1, parallel: 2, done: 3, error: -1 }[stage];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 32 }}>
      {STAGE_STEPS.map((step, i) => {
        const isDone = step.done(stage);
        const isActive = i === activeIdx;
        return (
          <div key={step.key} style={{ display: 'flex', alignItems: 'center', flex: i < STAGE_STEPS.length - 1 ? 1 : undefined }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isDone ? '#0d3322' : isActive ? '#0d1f3d' : '#13131f',
                border: `2px solid ${isDone ? '#34D399' : isActive ? '#00E5FF' : '#1e1e35'}`,
                fontSize: 14, transition: 'all 0.4s',
                boxShadow: isActive ? '0 0 14px #00E5FF40' : 'none',
              }}>
                {isDone ? '✓' : isActive ? <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>◌</span> : step.agent || (i + 1)}
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: isDone ? '#34D399' : isActive ? '#00E5FF' : '#374151', whiteSpace: 'nowrap' }}>
                {step.label}
              </div>
            </div>
            {i < STAGE_STEPS.length - 1 && (
              <div style={{ flex: 1, height: 2, background: isDone ? '#34D39940' : '#1a1a2e', marginTop: -18, transition: 'background 0.6s' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function DropZone({ onFile, preview, disabled }: { onFile: (f: File) => void; preview: string | null; disabled: boolean }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) onFile(file);
  }, [onFile]);

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
      style={{
        border: `2px dashed ${dragging ? '#00E5FF' : preview ? '#34D399' : '#2a2a45'}`,
        borderRadius: 16, padding: 0, cursor: disabled ? 'default' : 'pointer',
        overflow: 'hidden', transition: 'all 0.2s', position: 'relative',
        background: dragging ? '#0d1f3d' : '#0d0d1c',
        minHeight: 220,
        boxShadow: dragging ? '0 0 24px #00E5FF20' : preview ? '0 0 20px #34D39918' : 'none',
      }}
    >
      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
      {preview ? (
        <div style={{ position: 'relative', width: '100%', height: 220 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="produto" style={{ width: '100%', height: 220, objectFit: 'contain', padding: 12 }} />
          {!disabled && (
            <div style={{ position: 'absolute', bottom: 12, right: 12, background: '#13131f', border: '1px solid #2a2a45', borderRadius: 8, padding: '5px 12px', fontSize: 12, color: '#94A3B8' }}>
              Clique para trocar
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 220, gap: 12 }}>
          <div style={{ fontSize: 40, opacity: 0.5 }}>📷</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#475569' }}>Arraste a foto do produto aqui</div>
          <div style={{ fontSize: 13, color: '#374151' }}>ou clique para selecionar · JPG, PNG, WEBP · máx 10MB</div>
        </div>
      )}
    </div>
  );
}

function BriefingCard({ briefing }: { briefing: LensBriefing }) {
  const qualityColor = { boa: '#34D399', media: '#F59E0B', ruim: '#EF4444' }[briefing.qualidade_foto];
  return (
    <div style={{ background: '#0d0d1c', borderRadius: 14, padding: 20, border: '1px solid #00E5FF20' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 20 }}>👁️</span>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#00E5FF' }}>Análise LENS</div>
        <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 99, background: `${qualityColor}15`, color: qualityColor, border: `1px solid ${qualityColor}30` }}>
          Foto {briefing.qualidade_foto}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Produto identificado</div>
          <div style={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>{briefing.produto_identificado}</div>
          <div style={{ fontSize: 13, color: '#64748B', marginTop: 2 }}>{briefing.categoria}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Público-alvo</div>
          <div style={{ fontSize: 13, color: '#94A3B8' }}>{briefing.publico_alvo}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Tom</div>
          <div style={{ fontSize: 13, color: '#94A3B8' }}>{briefing.tom_comunicacao}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Paleta sugerida</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {briefing.paleta_sugerida.map((c, i) => (
              <div key={i} title={c} style={{ width: 24, height: 24, borderRadius: 6, background: c, border: '1px solid #2a2a45' }} />
            ))}
          </div>
        </div>
      </div>

      {briefing.pontos_fortes_visuais.length > 0 && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #1a1a2e' }}>
          <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Pontos fortes</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {briefing.pontos_fortes_visuais.map((p, i) => (
              <span key={i} style={{ fontSize: 12, padding: '3px 10px', background: '#0d2219', border: '1px solid #34D39930', borderRadius: 99, color: '#86EFAC' }}>✓ {p}</span>
            ))}
          </div>
        </div>
      )}

      {briefing.sugestoes_foto && briefing.sugestoes_foto.length > 0 && (
        <div style={{ marginTop: 12, padding: '10px 14px', background: '#2a1a00', border: '1px solid #F59E0B30', borderRadius: 10 }}>
          <div style={{ fontSize: 12, color: '#FCD34D', fontWeight: 600, marginBottom: 4 }}>💡 Melhore a foto:</div>
          {briefing.sugestoes_foto.map((s, i) => <div key={i} style={{ fontSize: 12, color: '#D97706' }}>→ {s}</div>)}
        </div>
      )}
    </div>
  );
}

function CopyCard({ copy }: { copy: CopyOutput }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'marketplace' | 'social' | 'ab'>('marketplace');

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const CopyBtn = ({ text, id }: { text: string; id: string }) => (
    <button onClick={() => copyToClipboard(text, id)} style={{ padding: '4px 10px', background: copiedKey === id ? '#0d3322' : '#13131f', border: `1px solid ${copiedKey === id ? '#34D399' : '#1e1e35'}`, borderRadius: 6, fontSize: 11, color: copiedKey === id ? '#34D399' : '#475569', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'inherit' }}>
      {copiedKey === id ? '✓ Copiado' : 'Copiar'}
    </button>
  );

  const TextField = ({ label, value, id, rows = 3 }: { label: string; value: string; id: string; rows?: number }) => (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
        <CopyBtn text={value} id={id} />
      </div>
      <textarea readOnly value={value} rows={rows} style={{ width: '100%', background: '#13131f', border: '1px solid #1e1e35', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#CBD5E1', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }} />
    </div>
  );

  return (
    <div style={{ background: '#0d0d1c', borderRadius: 14, padding: 20, border: '1px solid #10B98120' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <span style={{ fontSize: 20 }}>✍️</span>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#10B981' }}>Textos COPY</div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: '#13131f', borderRadius: 8, padding: 4, marginBottom: 20, border: '1px solid #1a1a2e' }}>
        {(['marketplace', 'social', 'ab'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{ flex: 1, padding: '6px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', background: activeTab === t ? '#1e1e35' : 'transparent', color: activeTab === t ? '#fff' : '#475569', fontFamily: 'inherit', transition: 'all 0.15s' }}>
            {t === 'marketplace' ? 'Marketplace' : t === 'social' ? 'Redes Sociais' : 'Variações A/B'}
          </button>
        ))}
      </div>

      {activeTab === 'marketplace' && (
        <>
          <TextField label="Título Mercado Livre" value={copy.titulo_ml} id="titulo_ml" rows={2} />
          <TextField label="Título Shopee" value={copy.titulo_shopee} id="titulo_shopee" rows={2} />
          <TextField label="Descrição Completa" value={copy.descricao_marketplace} id="descricao" rows={8} />
        </>
      )}

      {activeTab === 'social' && (
        <>
          <TextField label="Legenda Instagram" value={copy.legenda_instagram} id="legenda_ig" rows={4} />
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Hashtags</div>
              <CopyBtn text={copy.hashtags_instagram.map(h => `#${h}`).join(' ')} id="hashtags" />
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {copy.hashtags_instagram.map((h, i) => (
                <span key={i} style={{ fontSize: 13, padding: '4px 10px', background: '#0d1f3d', border: '1px solid #00E5FF20', borderRadius: 99, color: '#60A5FA' }}>#{h}</span>
              ))}
            </div>
          </div>
          <TextField label="Script TikTok (narração)" value={copy.script_tiktok} id="script_tiktok" rows={6} />
        </>
      )}

      {activeTab === 'ab' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'Headline Funcional', value: copy.variacoes_ab.headline_funcional, id: 'hl_func' },
              { label: 'Headline Emocional', value: copy.variacoes_ab.headline_emocional, id: 'hl_emoc' },
              { label: 'CTA — Urgência', value: copy.variacoes_ab.cta_urgencia, id: 'cta_urg' },
              { label: 'CTA — Benefício', value: copy.variacoes_ab.cta_beneficio, id: 'cta_ben' },
            ].map(({ label, value, id }) => (
              <div key={id} style={{ background: '#13131f', borderRadius: 10, padding: '12px 14px', border: '1px solid #1e1e35' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{label}</span>
                  <CopyBtn text={value} id={id} />
                </div>
                <div style={{ fontSize: 14, color: '#CBD5E1', lineHeight: 1.5 }}>{value}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CreativesCard({ pixel }: { pixel: PixelOutput }) {
  const [selected, setSelected] = useState<number>(0);
  const criativo = pixel.criativos[selected];

  return (
    <div style={{ background: '#0d0d1c', borderRadius: 14, padding: 20, border: '1px solid #FF6B3520' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <span style={{ fontSize: 20 }}>🎨</span>
        <div style={{ fontSize: 15, fontWeight: 700, color: '#FF6B35' }}>Criativos PIXEL</div>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#475569' }}>{pixel.criativos.length} formatos</span>
      </div>

      {/* Format selector */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
        {pixel.criativos.map((c, i) => {
          const fmt = FORMAT_LABELS[c.format];
          const isActive = i === selected;
          return (
            <button key={i} onClick={() => setSelected(i)} style={{ padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', background: isActive ? '#1e1535' : '#13131f', color: isActive ? '#FF6B35' : '#475569', outline: isActive ? '1px solid #FF6B3540' : '1px solid #1e1e35', fontFamily: 'inherit', transition: 'all 0.15s' }}>
              {fmt.icon} {fmt.label}
            </button>
          );
        })}
      </div>

      {criativo && (
        <div>
          {/* Creative preview area */}
          {criativo.url_gerado ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={criativo.url_gerado} alt="criativo" style={{ width: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 10, background: '#13131f', padding: 8 }} />
          ) : (
            <div style={{ width: '100%', height: 220, background: '#13131f', borderRadius: 10, border: '1px dashed #2a2a45', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 }}>
              <div style={{ fontSize: 13, color: '#374151' }}>🎨 Preview gerado ao ativar DALL-E 3</div>
              <div style={{ fontSize: 12, color: '#2a2a45' }}>{FORMAT_LABELS[criativo.format].dims}px</div>
            </div>
          )}

          {/* Overlay texts */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
            <div style={{ background: '#13131f', borderRadius: 10, padding: '12px 14px', border: '1px solid #1e1e35' }}>
              <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Textos do criativo</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                  <span style={{ fontSize: 11, color: '#FF6B35', fontWeight: 700, minWidth: 70 }}>HEADLINE</span>
                  <span style={{ fontSize: 14, color: '#fff', fontWeight: 600 }}>{criativo.texto_overlay.headline}</span>
                </div>
                {criativo.texto_overlay.subtitulo && (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                    <span style={{ fontSize: 11, color: '#475569', fontWeight: 700, minWidth: 70 }}>SUBTÍTULO</span>
                    <span style={{ fontSize: 13, color: '#94A3B8' }}>{criativo.texto_overlay.subtitulo}</span>
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                  <span style={{ fontSize: 11, color: '#475569', fontWeight: 700, minWidth: 70 }}>CTA</span>
                  <span style={{ fontSize: 13, color: '#60A5FA' }}>{criativo.texto_overlay.cta}</span>
                </div>
              </div>
            </div>

            {/* Prompt */}
            <div style={{ background: '#13131f', borderRadius: 10, padding: '12px 14px', border: '1px solid #1e1e35' }}>
              <div style={{ fontSize: 11, color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>Prompt de geração (DALL-E 3)</div>
              <div style={{ fontSize: 12, color: '#64748B', lineHeight: 1.6, fontStyle: 'italic' }}>{criativo.prompt_geracao}</div>
            </div>

            {/* Color palette */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#475569', fontWeight: 700 }}>PALETA</span>
              {criativo.paleta_cores.map((c, i) => (
                <div key={i} title={c} style={{ width: 28, height: 28, borderRadius: 7, background: c, border: '1px solid #2a2a45', cursor: 'help' }} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function CampanhasPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [extraContext, setExtraContext] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [result, setResult] = useState<CampaignResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generateImages, setGenerateImages] = useState(false);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setError(null);
    setStage('idle');
  }, []);

  const handleGenerate = async () => {
    if (!file) return;
    setStage('uploading');
    setError(null);
    setResult(null);

    try {
      // 1. Upload image
      const fd = new FormData();
      fd.append('file', file);
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadData.ok) throw new Error(uploadData.error || 'Falha no upload');
      const imageUrl: string = uploadData.url;

      // 2. LENS
      setStage('lens');

      // 3. COPY + PIXEL (paralelo)
      setStage('parallel');
      const genRes = await fetch('/api/campanhas/gerar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl, extraContext: extraContext || undefined, generateImages }),
      });
      const genData = await genRes.json();
      if (!genData.ok) throw new Error(genData.error || 'Falha na geração');

      setResult(genData);
      setStage('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      setStage('error');
    }
  };

  const isRunning = ['uploading', 'lens', 'parallel'].includes(stage);

  return (
    <div style={{ fontFamily: "'Outfit', 'DM Sans', sans-serif", background: '#06060F', minHeight: '100vh', color: '#E2E8F0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #06060F; } ::-webkit-scrollbar-thumb { background: #222; border-radius: 4px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        .fade-up { animation: fadeUp 0.4s ease forwards; }
        textarea:focus { border-color: #2a2a45 !important; }
        button { font-family: inherit; }
      `}</style>

      {/* ── TOP BAR ── */}
      <div style={{ background: '#09090f', borderBottom: '1px solid #1a1a2e', padding: '16px 28px', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <a href="/" style={{ fontSize: 20, textDecoration: 'none' }}>🖨️</a>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>Gerador de Campanhas</div>
              <div style={{ fontSize: 12, color: '#475569' }}>LENS → COPY + PIXEL → pronto em {'<'} 5 min</div>
            </div>
          </div>
          <a href="/pedidos" style={{ padding: '7px 16px', borderRadius: 8, background: '#1e1e35', border: '1px solid #2a2a45', fontSize: 13, fontWeight: 600, color: '#94A3B8', textDecoration: 'none' }}>
            📦 Ver Pedidos
          </a>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px' }}>

        {/* ── INPUT PANEL ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', gap: 24, marginBottom: 32 }}>

          {/* Left: upload + controls */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 12 }}>1. Foto do produto</div>
            <DropZone onFile={handleFile} preview={preview} disabled={isRunning} />

            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 8 }}>2. Contexto adicional <span style={{ color: '#374151', fontWeight: 400 }}>(opcional)</span></div>
              <textarea
                value={extraContext}
                onChange={e => setExtraContext(e.target.value)}
                disabled={isRunning}
                placeholder="Ex: produto destinado a presentear, preço de venda R$49, concorrentes cobram R$60..."
                rows={3}
                style={{ width: '100%', background: '#0d0d1c', border: '1px solid #1a1a2e', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#E2E8F0', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }}
              />
            </div>

            {/* Options */}
            <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#0d0d1c', borderRadius: 10, border: '1px solid #1a1a2e' }}>
              <input type="checkbox" id="genImages" checked={generateImages} onChange={e => setGenerateImages(e.target.checked)} disabled={isRunning} style={{ accentColor: '#FF6B35', width: 16, height: 16, cursor: 'pointer' }} />
              <label htmlFor="genImages" style={{ fontSize: 13, color: '#94A3B8', cursor: 'pointer', flex: 1 }}>
                Gerar imagens com DALL-E 3 <span style={{ color: '#475569', fontSize: 11 }}>(+60s · usa créditos OpenAI)</span>
              </label>
            </div>

            <button
              onClick={handleGenerate}
              disabled={!file || isRunning}
              style={{
                width: '100%', marginTop: 16, padding: '14px 24px', borderRadius: 12, border: 'none', cursor: !file || isRunning ? 'not-allowed' : 'pointer',
                background: !file ? '#13131f' : isRunning ? '#13131f' : 'linear-gradient(135deg, #FF6B35, #FF4500)',
                color: !file ? '#374151' : isRunning ? '#94A3B8' : '#fff',
                fontSize: 15, fontWeight: 800, transition: 'all 0.2s',
                boxShadow: file && !isRunning ? '0 4px 20px #FF6B3530' : 'none',
              }}
            >
              {isRunning ? `⏳ ${STAGE_LABELS[stage]}` : !file ? 'Selecione uma foto para começar' : '🚀 Gerar Campanha Completa'}
            </button>
          </div>

          {/* Right: progress / intro */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {stage !== 'idle' && (
              <div className="fade-up" style={{ background: '#0d0d1c', borderRadius: 14, padding: 24, border: '1px solid #1e1e35', flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 20 }}>Pipeline de execução</div>
                <StepIndicator stage={stage} />
                <ProgressBar stage={stage} />
                <div style={{ fontSize: 14, color: stage === 'done' ? '#34D399' : stage === 'error' ? '#EF4444' : '#00E5FF', fontWeight: 600, textAlign: 'center' }}>
                  {STAGE_LABELS[stage]}
                </div>
                {result && stage === 'done' && (
                  <div style={{ marginTop: 16, padding: '12px 16px', background: '#0d2219', border: '1px solid #34D39930', borderRadius: 10, fontSize: 13, color: '#86EFAC' }}>
                    ✅ Gerado em {(result.durations.total / 1000).toFixed(1)}s · LENS: {(result.durations.lens / 1000).toFixed(1)}s · COPY+PIXEL: {(result.durations.parallel / 1000).toFixed(1)}s
                  </div>
                )}
                {error && (
                  <div style={{ marginTop: 16, padding: '12px 16px', background: '#3b0a0a', border: '1px solid #EF444430', borderRadius: 10, fontSize: 13, color: '#FCA5A5' }}>
                    ❌ {error}
                  </div>
                )}
              </div>
            )}

            {stage === 'idle' && (
              <div style={{ background: '#0d0d1c', borderRadius: 14, padding: 24, border: '1px solid #1e1e35', flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 20 }}>Como funciona</div>
                {[
                  { agent: '👁️ LENS', desc: 'Analisa a foto: identifica produto, paleta de cores, público-alvo e gera briefing completo' },
                  { agent: '✍️ COPY', desc: 'Gera títulos ML/Shopee, descrição, legenda Instagram, script TikTok e variações A/B em paralelo' },
                  { agent: '🎨 PIXEL', desc: 'Cria especificações visuais para 5 formatos com prompts prontos para DALL-E 3' },
                ].map(({ agent, desc }, i) => (
                  <div key={i} style={{ display: 'flex', gap: 14, padding: '14px 0', borderBottom: i < 2 ? '1px solid #1a1a2e' : 'none' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#FF6B35', minWidth: 100 }}>{agent}</div>
                    <div style={{ fontSize: 13, color: '#64748B', lineHeight: 1.6 }}>{desc}</div>
                  </div>
                ))}
                <div style={{ marginTop: 16, padding: '10px 14px', background: '#13131f', borderRadius: 8, fontSize: 13, color: '#34D399', fontWeight: 600 }}>
                  ⚡ Tempo médio: 90–120 segundos do upload à campanha completa
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RESULTS ── */}
        {result && stage === 'done' && (
          <div className="fade-up">
            <div style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#34D399', display: 'inline-block', boxShadow: '0 0 8px #34D399' }} />
              Campanha gerada para: {result.briefing.produto_identificado}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
              <BriefingCard briefing={result.briefing} />
              <CreativesCard pixel={result.pixel} />
            </div>

            <CopyCard copy={result.copy} />

            {/* Actions */}
            <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
              <button style={{ flex: 1, padding: '12px 24px', borderRadius: 10, border: '1px solid #34D39940', background: '#0d2219', color: '#34D399', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                ✅ Aprovar e Agendar Publicação
              </button>
              <button onClick={() => { setResult(null); setStage('idle'); setFile(null); setPreview(null); }} style={{ padding: '12px 20px', borderRadius: 10, border: '1px solid #1e1e35', background: '#13131f', color: '#64748B', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                Nova Campanha
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
