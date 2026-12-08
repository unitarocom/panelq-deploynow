import { updateSession } from "@/lib/supabase/proxy";
import { requiresTextOnlyCompatibility } from "@/lib/quiz/browser-compat";
import { NextResponse, type NextRequest } from "next/server";

const compatibilityGateHtml = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#101827">
  <title>互換版のご案内 | PANEL Q</title>
  <style>
    *{box-sizing:border-box}html{background:#101827;color-scheme:dark}body{margin:0;background:#101827;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic UI",sans-serif;min-height:100vh;min-height:-webkit-fill-available}.wrap{display:flex;align-items:center;justify-content:center;min-height:100vh;padding:calc(28px + env(safe-area-inset-top)) 20px calc(28px + env(safe-area-inset-bottom))}.card{background:#182235;border:1px solid rgba(255,255,255,.14);border-radius:24px;box-shadow:0 24px 70px rgba(0,0,0,.35);max-width:520px;padding:30px 24px;width:100%}.brand{display:block;font-family:Georgia,serif;font-size:25px;font-weight:700;letter-spacing:-.04em;text-align:center}.brand i{color:#facc15;font-style:normal}.badge{background:#facc15;border-radius:999px;color:#101827;display:table;font-size:12px;font-weight:900;letter-spacing:.08em;margin:24px auto 16px;padding:7px 12px}.card h1{font-size:26px;line-height:1.4;margin:0;text-align:center}.card p{color:#cbd5e1;font-size:15px;line-height:1.8;margin:16px 0;text-align:center}.notice{background:#0f172a;border-radius:14px;color:#f8fafc!important;font-size:14px!important;padding:14px}.button{align-items:center;background:#facc15;border-radius:14px;box-shadow:0 8px 24px rgba(250,204,21,.2);color:#111827;display:flex;font-size:16px;font-weight:900;justify-content:center;line-height:1.45;margin-top:22px;min-height:64px;padding:12px 16px;text-align:center;text-decoration:none}.sub{font-size:12px!important;margin:12px 0 0!important}.version{color:#94a3b8;font-size:12px;margin-top:24px;text-align:center}
  </style>
</head>
<body>
  <main class="wrap">
    <section class="card">
      <span class="brand">PANEL Q<i>.</i></span>
      <span class="badge">互換版をご利用いただけます</span>
      <h1>このOSバージョンでは<br>通常版を利用できません</h1>
      <p>通常版はiOS 16.4以降に対応しています。ゲームをすぐ始められるよう、OS更新なしで参加できる互換版をご用意しています。</p>
      <p class="notice">互換版では文字入力で回答できます。<br><strong>手書き回答は利用できません。</strong></p>
      <a class="button" href="/compat/demo">手書き回答なしの互換版で参加する</a>
      <p class="sub">名前・回答・得点・最終順位は通常版と同じゲームに同期されます。</p>
      <div class="version">対応環境：iOS 16.4以降</div>
    </section>
  </main>
</body>
</html>`;

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/compat/")) {
    return NextResponse.next({ request });
  }

  if (
    request.method === "GET"
    && request.nextUrl.pathname === "/join/demo"
    && requiresTextOnlyCompatibility(request.headers.get("user-agent") ?? "")
  ) {
    return new NextResponse(compatibilityGateHtml, {
      headers: {
        "cache-control": "no-store, max-age=0",
        "content-type": "text/html; charset=utf-8",
      },
    });
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
