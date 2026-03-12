import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/db/supabase';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 });
    }

    // Valida tipo e tamanho
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Tipo de arquivo não suportado. Use JPG, PNG ou WEBP.' }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Arquivo muito grande. Máximo: 10MB.' }, { status: 400 });
    }

    // Gera nome único
    const ext = file.type.split('/')[1];
    const filename = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    // Upload para Supabase Storage
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(filename, buffer, { contentType: file.type, upsert: false });

    if (uploadError) {
      // Fallback: retorna data URL para desenvolvimento sem Supabase configurado
      console.warn('[Upload] Supabase Storage não disponível, usando fallback base64');
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${file.type};base64,${base64}`;
      return NextResponse.json({ ok: true, url: dataUrl, fallback: true });
    }

    // Pega URL pública
    const { data: { publicUrl } } = supabase.storage
      .from('product-images')
      .getPublicUrl(filename);

    return NextResponse.json({ ok: true, url: publicUrl, filename });

  } catch (err) {
    console.error('[Upload] Erro:', err);
    return NextResponse.json({ error: 'Erro no upload' }, { status: 500 });
  }
}
