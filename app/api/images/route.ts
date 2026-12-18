import { NextResponse } from 'next/server';
import { serverClient, BUCKET, LIST_LIMIT } from '@/lib/supabase-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 公開デモなので、他の人が載せた画像は一覧に出さない。
// 自分が載せた画像の名前(推測できないランダム名)を、ブラウザが送ってきた分だけ返す。
const NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function GET(req: Request) {
  const mine = new Set(
    (new URL(req.url).searchParams.get('paths') ?? '')
      .split(',')
      .filter((n) => NAME.test(n)),
  );
  if (mine.size === 0) return NextResponse.json({ ok: true, images: [] });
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
    .filter((o) => o.name && o.id && mine.has(o.name)) // フォルダや空の項目、自分以外の画像を除く
    .map((o) => ({
      path: o.name,
      url: supabase.storage.from(BUCKET).getPublicUrl(o.name).data.publicUrl,
      createdAt: o.created_at ?? '',
    }));
  return NextResponse.json({ ok: true, images });
}
