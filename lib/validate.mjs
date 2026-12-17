// 画像アップロードの検査。画面側とサーバー側の両方で同じものを使う。

export const MAX_BYTES = 5 * 1024 * 1024; // 5MB
export const ALLOWED = [
  { ext: 'jpg', mime: 'image/jpeg' },
  { ext: 'png', mime: 'image/png' },
  { ext: 'webp', mime: 'image/webp' },
];

/** ファイル名から拡張子(小文字)を取り出す。jpeg は jpg として扱う。 */
export function extOf(name) {
  const m = /\.([a-z0-9]+)$/i.exec(String(name ?? ''));
  const e = m ? m[1].toLowerCase() : '';
  return e === 'jpeg' ? 'jpg' : e;
}

/** サイズ・拡張子・MIMEタイプを検査する。問題があれば、理由を日本語で返す。 */
export function validateMeta({ name, size, type }) {
  if (!size) return { ok: false, error: 'ファイルが空です。' };
  if (size >= MAX_BYTES) {
    return { ok: false, error: `ファイルが大きすぎます(${(size / 1024 / 1024).toFixed(1)}MB)。5MB未満の画像を選んでください。` };
  }
  const ext = extOf(name);
  const hit = ALLOWED.find((a) => a.ext === ext);
  if (!hit) return { ok: false, error: '対応している形式は jpg・png・webp だけです。' };
  if (type && type !== hit.mime) {
    return { ok: false, error: 'ファイルの種類と拡張子が合っていません。' };
  }
  return { ok: true, ext: hit.ext, mime: hit.mime };
}

/** 中身の先頭バイトで、本当に画像かを確かめる(拡張子の偽装対策)。サーバーで使う。 */
export function sniff(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'webp';
  return null;
}
