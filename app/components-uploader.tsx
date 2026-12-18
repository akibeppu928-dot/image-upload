'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { validateMeta } from '@/lib/validate.mjs';

type Image = { path: string; url: string; createdAt: string };
const KEY = 'my-uploads';
const KEEP = 24;
function readMine(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, KEEP) : [];
  } catch {
    return [];
  }
}
function saveMine(paths: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(paths.slice(0, KEEP))); } catch { /* 保存できなくても動作は続ける */ }
}

type Notice = { kind: 'ok' | 'error'; text: string } | null;

export default function Uploader() {
  const [images, setImages] = useState<Image[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const mine = readMine();
      if (mine.length === 0) { setImages([]); return; }
      const res = await fetch(`/api/images?paths=${mine.join(',')}`, { cache: 'no-store' });
      const json = await res.json();
      if (json.ok) setImages(json.images);
      else setNotice({ kind: 'error', text: json.error });
    } catch {
      setNotice({ kind: 'error', text: '一覧を読み込めませんでした。' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function upload(file: File) {
    setNotice(null);
    // 画面側の検査(サーバーでも同じ検査をする)
    const meta = validateMeta({ name: file.name, size: file.size, type: file.type });
    if (!meta.ok) {
      setNotice({ kind: 'error', text: meta.error });
      return;
    }
    // 送っている間に、すぐプレビューを出す
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body });
      const json = await res.json();
      if (!json.ok) {
        setNotice({ kind: 'error', text: json.error });
        return;
      }
      // 成功したら、一覧の先頭に即時で足す
      saveMine([json.image.path, ...readMine()]);
      setImages((prev) => [json.image, ...prev].slice(0, KEEP));
      setNotice({ kind: 'ok', text: 'アップロードしました。' });
    } catch {
      setNotice({ kind: 'error', text: '通信に失敗しました。もう一度お試しください。' });
    } finally {
      setBusy(false);
      setPreview(null);
      if (input.current) input.current.value = '';
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 1) {
      setNotice({ kind: 'error', text: '一度に選べる画像は1枚です。1枚ずつお試しください。' });
      return;
    }
    if (files[0]) upload(files[0]);
  }

  return (
    <div className="space-y-8">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-2xl border-2 border-dashed p-5 text-center sm:p-8 transition-colors ${
          dragging ? 'border-teal-600 bg-teal-50' : 'border-slate-300 bg-white'
        }`}
      >
        <svg className="mx-auto h-10 w-10 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
        </svg>
        <p className="mt-3 text-base text-slate-800"><span className="inline-block">ここに画像を</span><span className="inline-block">ドラッグ&ドロップ</span></p>
        <p className="mt-1 text-sm text-slate-600"><span className="inline-block">jpg・png・webp、</span><span className="inline-block">5MB未満、</span><span className="inline-block">1枚ずつ</span></p>
        <input
          ref={input}
          id="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={busy}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }}
        />
        <label
          htmlFor="file"
          className={`mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-teal-700 px-5 text-sm font-medium text-white hover:bg-teal-800 focus-within:ring-2 focus-within:ring-teal-700 focus-within:ring-offset-2 ${busy ? 'pointer-events-none opacity-60' : ''}`}
        >
          {busy ? 'アップロード中…' : 'ファイルを選ぶ'}
        </label>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="アップロード中の画像" className="mx-auto mt-5 h-32 w-32 rounded-lg object-cover opacity-70" />
        )}
      </div>

      <div aria-live="polite" className="min-h-6">
        {notice && (
          <p className={`text-sm ${notice.kind === 'error' ? 'text-red-700' : 'text-teal-800'}`}>{notice.text}</p>
        )}
      </div>

      <section aria-labelledby="list-title">
        <h2 id="list-title" className="text-lg font-semibold text-slate-900">
          あなたがアップロードした画像{!loading && <span className="ml-2 text-sm font-normal text-slate-600">{images.length}枚</span>}
        </h2>
        {loading ? (
          <p className="mt-3 text-sm text-slate-600">読み込み中…</p>
        ) : images.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">まだ画像がありません。載せた画像は、このブラウザの一覧にだけ出ます。</p>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {images.map((img) => (
              <li key={img.path} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <a href={img.url} target="_blank" rel="noopener noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={`アップロードした画像 ${img.path}`} loading="lazy" className="aspect-square w-full object-cover" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
