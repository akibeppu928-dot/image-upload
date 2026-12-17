import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { validateMeta, sniff } from '@/lib/validate.mjs';
import { serverClient, BUCKET, MAX_FILES } from '@/lib/supabase-server';

export const runtime = 'nodejs';

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail('送信の形式が正しくありません。', 400);
  }
  const file = form.get('file');
  if (!(file instanceof File)) return fail('画像が選ばれていません。', 400);

  // 1) サイズ・拡張子・MIMEタイプ
  const meta = validateMeta({ name: file.name, size: file.size, type: file.type });
  if (!meta.ok) return fail(meta.error, meta.error.includes('大きすぎ') ? 413 : 415);

  // 2) 中身が本当にその形式か(拡張子の偽装対策)
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (sniff(bytes) !== meta.ext) return fail('画像として読み取れませんでした。ファイルが壊れているか、形式が違います。', 415);

  let supabase;
  try {
    supabase = serverClient();
  } catch {
    return fail('サーバーの設定が済んでいません。', 500);
  }

  // 3) 公開デモの上限
  const { data: existing, error: listError } = await supabase.storage.from(BUCKET).list('', { limit: MAX_FILES + 1 });
  if (listError) return fail('保存先を確認できませんでした。', 502);
  if ((existing?.length ?? 0) >= MAX_FILES) {
    return fail('このデモの保存数が上限に達しました。しばらくしてからお試しください。', 429);
  }

  // 4) 保存。ファイル名は、送られた名前を使わず、ランダムにする(パスの細工を防ぐ)
  const path = `${randomUUID()}.${meta.ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    contentType: meta.mime,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) {
    console.error('[upload] storage error:', error.message);
    return fail('保存に失敗しました。もう一度お試しください。', 502);
  }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return NextResponse.json({ ok: true, image: { path, url: data.publicUrl, createdAt: new Date().toISOString() } });
}
