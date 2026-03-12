// ─── AGENTES ──────────────────────────────────────────────────────────────────

export type AgentName = 'ORION' | 'SCOUT' | 'LENS' | 'PIXEL' | 'COPY' | 'SCHEDULER' | 'RADAR' | 'STOCK' | 'ANALYST';

export interface AgentMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AgentResult<T = unknown> {
  agent: AgentName;
  success: boolean;
  data?: T;
  error?: string;
  durationMs?: number;
}

// ─── ORION (COORDENADOR) ──────────────────────────────────────────────────────

export type OrionIntent =
  | 'PRODUCT_RESEARCH'
  | 'GENERATE_CAMPAIGN'
  | 'CHECK_ORDERS'
  | 'UPDATE_PRODUCTION'
  | 'GET_REPORT'
  | 'MANAGE_STOCK'
  | 'SCHEDULE_POST'
  | 'GENERAL_QUERY';

export interface OrionInput {
  userMessage: string;
  imageUrl?: string;
  context?: Record<string, unknown>;
}

export interface OrionPlan {
  intent: OrionIntent;
  agentsToCall: AgentName[];
  parallel: boolean;
  reasoning: string;
}

// ─── SCOUT ────────────────────────────────────────────────────────────────────

export type ProductTrend = 'subindo' | 'estavel' | 'caindo';
export type ProductRecommendation = 'imprimir' | 'aguardar' | 'descartar';

export interface ScoutProductResult {
  produto: string;
  categoria: string;
  score_oportunidade: number;
  preco_medio_mercado: number;
  estimativa_custo_impressao: number;
  margem_estimada_pct: number;
  concorrentes_ativos: number;
  tendencia: ProductTrend;
  principais_reclamacoes_concorrentes: string[];
  angulo_diferenciacao: string;
  recomendacao: ProductRecommendation;
  fontes: string[];
}

export interface ScoutInput {
  categoria?: string;
  nicho?: string;
  filamento_disponivel_gramas?: number;
  horas_impressora_disponiveis?: number;
}

export interface ScoutOutput {
  top_produtos: ScoutProductResult[];
  gerado_em: string;
  resumo: string;
}

// ─── LENS ─────────────────────────────────────────────────────────────────────

export interface LensBriefing {
  produto_identificado: string;
  categoria: string;
  material_aparente: string;
  qualidade_foto: 'boa' | 'media' | 'ruim';
  sugestoes_foto?: string[];
  pontos_fortes_visuais: string[];
  pontos_fracos_visuais: string[];
  cor_dominante: string;
  paleta_sugerida: string[];
  estilo_visual_recomendado: string;
  publico_alvo: string;
  tom_comunicacao: string;
  cenarios_de_uso: string[];
  keywords_seo: string[];
}

// ─── PIXEL ────────────────────────────────────────────────────────────────────

export type CreativeFormat = 'instagram_feed' | 'instagram_stories' | 'tiktok' | 'mercadolivre' | 'shopee';

export interface CreativeSpec {
  format: CreativeFormat;
  width: number;
  height: number;
  prompt_geracao: string;
  texto_overlay: {
    headline: string;
    subtitulo?: string;
    cta: string;
  };
  paleta_cores: string[];
  url_gerado?: string;
}

export interface PixelOutput {
  criativos: CreativeSpec[];
  produto: string;
  gerado_em: string;
}

// ─── COPY ─────────────────────────────────────────────────────────────────────

export interface CopyOutput {
  titulo_ml: string;
  titulo_shopee: string;
  descricao_marketplace: string;
  legenda_instagram: string;
  hashtags_instagram: string[];
  script_tiktok: string;
  variacoes_ab: {
    headline_funcional: string;
    headline_emocional: string;
    cta_urgencia: string;
    cta_beneficio: string;
  };
}

// ─── PEDIDOS / RADAR ──────────────────────────────────────────────────────────

export type OrderChannel = 'mercadolivre' | 'shopee' | 'tiktokshop' | 'instagram';
export type OrderStatus = 'novo' | 'aguardando_producao' | 'imprimindo' | 'pronto' | 'enviado' | 'entregue' | 'cancelado';

export interface Order {
  id: string;
  canal: OrderChannel;
  canal_order_id: string;
  produto_nome: string;
  produto_variacao?: string;
  quantidade: number;
  valor_total: number;
  status: OrderStatus;
  prazo_envio: string; // ISO date
  criado_em: string;
  atualizado_em: string;
  endereco_cidade?: string;
  endereco_uf?: string;
  comprador_nome?: string;
  notas?: string;
  tempo_impressao_estimado_min?: number;
}

export interface RadarAlert {
  tipo: 'nova_venda' | 'sla_risco' | 'pergunta_sem_resposta' | 'reclamacao' | 'meta_atingida';
  urgencia: 'critico' | 'urgente' | 'info';
  mensagem: string;
  order_id?: string;
  canal?: OrderChannel;
  criado_em: string;
}

// ─── STOCK ────────────────────────────────────────────────────────────────────

export interface FilamentStock {
  id: string;
  material: 'PLA' | 'PETG' | 'TPU' | 'ASA' | 'RESIN' | 'other';
  cor: string;
  cor_hex: string;
  peso_gramas: number;
  peso_minimo_alerta: number;
  marca?: string;
  custo_por_kg?: number;
}

export interface ProductionQueueItem {
  order: Order;
  prioridade: number;
  tempo_impressao_estimado_min: number;
  filamento_necessario_gramas: number;
  filamento_cor: string;
  deadline_envio: string;
}

// ─── CAMPAIGN ─────────────────────────────────────────────────────────────────

export interface Campaign {
  id: string;
  produto_nome: string;
  imagem_original_url: string;
  lens_briefing?: LensBriefing;
  pixel_output?: PixelOutput;
  copy_output?: CopyOutput;
  status: 'gerando' | 'aguardando_aprovacao' | 'aprovado' | 'agendado' | 'publicado';
  canais_publicados: OrderChannel[];
  criado_em: string;
  publicado_em?: string;
}

// ─── ANALYST ──────────────────────────────────────────────────────────────────

export interface WeeklyReport {
  periodo_inicio: string;
  periodo_fim: string;
  receita_total: number;
  receita_semana_anterior: number;
  variacao_pct: number;
  pedidos_total: number;
  ticket_medio: number;
  top_produtos: Array<{ nome: string; receita: number; unidades: number; margem_pct: number }>;
  melhor_canal: OrderChannel;
  posts_publicados: number;
  insights: string[];
  recomendacoes: string[];
  gerado_em: string;
}

// ─── CONFIG ───────────────────────────────────────────────────────────────────

export interface UserStore {
  id: string;
  nome: string;
  email: string;
  canais_ativos: OrderChannel[];
  ml_access_token?: string;
  shopee_access_token?: string;
  instagram_access_token?: string;
  tiktok_access_token?: string;
  whatsapp_number?: string;
  criado_em: string;
}
