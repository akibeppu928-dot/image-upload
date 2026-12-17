import Uploader from './components-uploader';

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">画像アップロード</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          <span className="inline-block">画像をドラッグ&ドロップで送ると、</span>
          <span className="inline-block">Supabase Storage に保存して、</span>
          <span className="inline-block">下の一覧にサムネを出します。</span>
          <br />
          <span className="inline-block">サンプルです。</span>
          <span className="inline-block">誰でも画像を載せられるので、</span>
          <span className="inline-block">個人の写真は入れないでください。</span>
        </p>
      </header>
      <Uploader />
    </main>
  );
}
