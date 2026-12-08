# PANEL Q

Zoomやパーティーで、全員がスマホから手書き回答できる同期型クイズアプリです。

現在の実装は、外部サービスの設定なしで演出と進行を試せる共有開発デモです。開発サーバーがルーム状態を保持し、別タブや同じサーバーURLを開いた端末へSSEで変更時だけ配信します。`localStorage` と `BroadcastChannel` も即時反映・復帰用として併用しています。本番用Supabaseスキーマも同梱しています。

## すぐ試す

```powershell
npm.cmd install
npm.cmd run dev
```

表示されたURLから次を開きます。

- `/host/demo` — 出題・締切・採点・公開・次問題を操作する司会画面
- `/display/demo` — Zoom画面共有や会場スクリーン用の演出画面
- `/join/demo` — QRコードから参加する回答者スマホ画面

トップページ `/` からも3画面へ移動できます。司会画面の「サンプル回答を追加」を使うと、複数回答の公開演出をすぐ確認できます。

### スマホから試す

PCとスマホを同じネットワークへ接続し、Next.jsの起動ログに表示される `Network` URLをスマホで開きます。例：`http://192.168.1.20:3000/join/demo`。演出画面も同じNetwork URLで開くと、そのURLを含む参加QRコードが表示されます。WindowsファイアウォールでNode.jsのプライベートネットワーク通信許可が必要な場合があります。

Tailscaleなどの仮想ネットワークが先に表示される場合、スマホでもTailscaleを使うか、`ipconfig` の「Wireless LAN adapter Wi-Fi」に表示されるIPv4アドレスへ読み替えてください。

共有開発APIは開発環境でだけ自動的に有効です。本番環境で明示的に試す場合のみ `ENABLE_SHARED_DEMO=true` を設定してください。これは認証のないデモ用であり、本番イベントにはSupabase版を使用します。

## 実装済み

- 6桁ルームコードと参加QRコード
- 問題表示、回答受付、締切、個別／全回答公開、正解発表、順位発表
- Pointer Events対応の手書きパネル、消しゴム、1ストローク単位のUndo/Redo
- 補助的な文字入力とパス
- 回答ロック、OCR候補を参考にした司会者の最終採点
- 正解は赤地、不正解は青地、参加者端末の正誤フィードバック
- 問題ごとの得点加算（早押しボーナスなし）
- 開発サーバー経由の端末間同期、別タブ即時同期、リロード後の参加者復帰
- Supabase向けテーブル、RLS、Realtime対象、参加・回答・採点RPC

## 本番接続

`.env.example` を `.env.local` にコピーし、SupabaseのURLとPublishable Keyを設定します。参加者はSupabase Anonymous Sign-ins、主催者はGoogleまたはLINEのOIDCを想定しています。

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Supabase CLIでプロジェクトをリンクしたあと、`supabase/migrations/202608150001_quiz_core.sql` を適用します。秘密鍵やService Role Keyを `NEXT_PUBLIC_` 付きの変数へ入れないでください。

## 検証

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

## 安全・ライセンス

- 回答画像用Storageバケットは非公開です。
- RLSにより司会者、本人、公開対象の回答だけを読み取れます。
- 回答確定と採点はRPCで再実行・二重加点を防止します。
- 採用したOSSと利用箇所は `THIRD_PARTY_NOTICES.md` に記録しています。
