import { createClient } from '@supabase/supabase-js';

export const BUCKET = 'uploads';
/** 公開デモの荒らし対策。バケットに入る画像の上限枚数。 */
export const MAX_FILES = 100;
/** 一覧に出す枚数。 */
export const LIST_LIMIT = 24;

/** サーバー専用のクライアント。service_role は、ブラウザには出さない。 */
export function serverClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('env-missing');
  return createClient(url, key, { auth: { persistSession: false } });
}
