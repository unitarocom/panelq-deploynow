const compatibilityParticipantHtml = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
  <meta name="theme-color" content="#101827">
  <title>文字入力専用の互換版 | PANEL Q</title>
  <link rel="stylesheet" href="/compat/participant.css?v=20260817">
  <script src="/compat/participant.js?v=20260817" defer></script>
</head>
<body>
  <div id="app" aria-live="polite">
    <main class="compat-page compat-dark compat-center">
      <div class="boot-message">
        <span class="compat-brand">PANEL Q<i>.</i></span>
        <span class="spinner" aria-hidden="true"></span>
        <p>文字入力専用の互換版を起動しています…</p>
      </div>
    </main>
  </div>
  <noscript>このゲームへの参加にはJavaScriptを有効にしてください。</noscript>
</body>
</html>`;

export async function GET() {
  return new Response(compatibilityParticipantHtml, {
    headers: {
      "cache-control": "no-store, max-age=0",
      "content-type": "text/html; charset=utf-8",
    },
  });
}
