import { NextResponse } from 'next/server';
import { serverClient, BUCKET, LIST_LIMIT } from '@/lib/supabase-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  let supabase;
  try {
    supabase = serverClient();
  } catch {
    return NextResponse.json({ ok: false, error: 'サーバーの設定が済んでいません。' }, { status: 500 });
  }
  const { data, error } = await supabase.storage.from(BUCKET).list('', {
    limit: LIST_LIMIT,
    sortBy: { column: 'created_at', order: 'desc' },
  });
  if (error) {
    console.error('[images] list error:', error.message);
    return NextResponse.json({ ok: false, error: '一覧を読み込めませんでした。' }, { status: 502 });
  }
  const images = (data ?? [])
    .filter((o) => o.name && o.id) // フォルダや空の項目を除く
    .map((o) => ({
      path: o.name,
      url: supabase.storage.from(BUCKET).getPublicUrl(o.name).data.publicUrl,
      createdAt: o.created_at ?? '',
    }));
  return NextResponse.json({ ok: true, images });
}
