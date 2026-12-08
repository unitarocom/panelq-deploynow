import {
  ArrowRight,
  Gamepad2,
  MonitorUp,
  Radio,
  Smartphone,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link className="brand-mark" href="/">PANEL Q</Link>
        <span />
        <Link className="header-join-link" href="/join/demo">
          参加する <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </header>

      <section className="hero-section">
        <div className="hero-copy-block">
          <p className="stage-kicker"><Radio aria-hidden="true" size={20} /> LIVE QUIZ EXPERIENCE</p>
          <h1>
            選択肢のないクイズ。<br />
            全員、手書きで答える。
          </h1>
          <p className="hero-description">
            PANEL Q は Zoom やパーティーで遊ぶクイズアプリです。<br />
            答えはタップでは選びません。スマホに指で書きます。<br />
            絵でも、字でも、勢いでもいい。全員分が一斉に開いた瞬間がいちばん面白い。
          </p>
          <div className="hero-actions">
            <Link className="primary-cta" href="/host/demo">
              <Gamepad2 aria-hidden="true" size={20} />
              1人でデモを試す
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link className="primary-cta" href="/host/demo">
              <Gamepad2 aria-hidden="true" size={20} />
              部屋を作って遊ぶ
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link className="landing-secondary-cta" href="#how-to">
              遊び方を見る
            </Link>
          </div>
          <p className="hero-note">
            アプリのインストールは不要です。部屋のURLを送るだけで、スマホからそのまま参加できます。
          </p>
        </div>

        <div className="hero-visual" aria-label="クイズ演出のイメージ">
          <div className="visual-burst visual-burst-one" />
          <div className="visual-burst visual-burst-two" />
          <div className="show-screen-mock">
            <div className="show-screen-top">
              <span>PANEL Q</span>
              <small>QUESTION 01</small>
            </div>
            <h2>日本でいちばん<br />高い山は？</h2>
            <div className="mock-answer-grid">
              <div className="mock-answer correct">富士山<span>みさき</span></div>
              <div className="mock-answer incorrect">エベレスト<span>タクミ</span></div>
              <div className="mock-answer correct">ふじ山<span>ユウ</span></div>
              <div className="mock-answer incorrect">高尾山<span>マリ</span></div>
            </div>
          </div>
          <div className="phone-mock">
            <div className="phone-notch" />
            <span>QUESTION 01</span>
            <strong>日本でいちばん<br />高い山は？</strong>
            <div className="phone-canvas"><i>富士山</i></div>
            <button type="button">回答を確定</button>
          </div>
          <div className="live-sticker"><Sparkles aria-hidden="true" size={21} /> LIVE!</div>
        </div>
      </section>

      <section className="lp-section" id="demo">
        <div className="lp-inner">
          <h2>まず、1人で触ってみてください。</h2>
          <p>
            デモ部屋ではサンプルの問題が3問出ます。
            他の参加者の回答も一緒に表示されるので、実際のゲームで「全員分が一斉に開く」ところまで、そのまま体験できます。
          </p>
          <div className="hero-actions">
            <Link className="primary-cta" href="/join/demo">
              デモ部屋に入る（登録不要）
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="role-section">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">THREE SCREENS, ONE SHOW</p>
            <h2>3つの画面が、ひとつにつながる</h2>
          </div>
          <p>デモ部屋をサーバーで共有して、別タブや同じネットワークのスマホから一連の進行を体験できます。</p>
        </div>
        <div className="role-card-grid">
          <Link className="role-card role-card-host" href="/host/demo">
            <span className="role-number">01</span>
            <Gamepad2 aria-hidden="true" size={34} />
            <h3>司会者</h3>
            <p>出題、締切、回答のピックアップ、採点、正解発表をコントロール。</p>
            <strong>操作画面を開く <ArrowRight aria-hidden="true" size={17} /></strong>
          </Link>
          <Link className="role-card role-card-display" href="/display/demo" target="_blank">
            <span className="role-number">02</span>
            <MonitorUp aria-hidden="true" size={34} />
            <h3>演出画面</h3>
            <p>Zoom共有やプロジェクター専用。QR、問題、回答、ランキングを大きく表示。</p>
            <strong>共有画面を開く <ArrowRight aria-hidden="true" size={17} /></strong>
          </Link>
          <Link className="role-card role-card-player" href="/join/demo">
            <span className="role-number">03</span>
            <Smartphone aria-hidden="true" size={34} />
            <h3>参加者</h3>
            <p>ニックネームだけで入室。手書きと文字入力を切り替えて回答できます。</p>
            <strong>スマホ画面を開く <ArrowRight aria-hidden="true" size={17} /></strong>
          </Link>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-inner">
          <h2>四択だと、外れた答えは「不正解」で終わってしまう。</h2>
          <p>
            クイズが盛り上がるのは、正解した時だけではありません。
            読めるか読めないかの字。妙に上手い絵。自信満々で大きく外す一言。
            四択では、そういう答えは最初から出てきません。選ぶのは決められた4つの中から1つだけだからです。
          </p>
          <p>
            手書きなら、正解でも外れでも、その人の癖と勢いが回答に残ります。
            PANEL Q はそこを遊びにするために、あえて選択肢をなくしました。
          </p>
          <ol className="lp-points">
            <li>
              <strong>絵で答えられる</strong>
              <span>言葉にできない問題ほど、絵の実力差で笑いが起きます。</span>
            </li>
            <li>
              <strong>字に性格が出る</strong>
              <span>丁寧な字も、走り書きも、全部がその人の回答になります。</span>
            </li>
            <li>
              <strong>外れ方が面白い</strong>
              <span>ボケも誤字も隠れません。全員で見るから面白くなります。</span>
            </li>
          </ol>
          <p>
            手書きだから、正解でも不正解でも回答者の個性が出ます。
            上手い人だけが目立つクイズではなく、参加した全員が主役になれるのが PANEL Q です。
          </p>
        </div>
      </section>

      <section className="lp-section lp-section-alt">
        <div className="lp-inner">
          <h2>大喜利にも使えます</h2>
          <p>
            正解のある問題だけではなく、大喜利のお題を出す使い方もできます。
            全員が手書きでボケて、一斉に開く。字の勢いと絵の雑さまで含めて笑いが起きます。
          </p>
          <p>
            面白い回答は1つに絞りません。ベスト回答は複数選べる形にし、人数が多い時は上位の回答を並べて紹介できます。
            クイズとして遊ぶか、大喜利として遊ぶかは、出す問題次第です。
          </p>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-inner">
          <h2>古いスマホでも参加できる親切設計</h2>
          <p>
            参加する側に必要なのは、ブラウザと指だけです。
            アプリのインストールも、重い演出も、参加者側にはありません。
            手書きが苦手な人や小さな画面の人のために、文字入力での回答と「パス」も用意しています。
            古いスマホでも参加できる軽さを、参加画面では優先しています。
          </p>
        </div>
      </section>

      <section className="lp-section lp-section-alt" id="how-to">
        <div className="lp-inner">
          <h2>遊び方は3つだけ。</h2>
          <ol className="lp-steps">
            <li>
              <strong>部屋を作る</strong>
              <span>主催者が部屋を作り、URLをみんなに送ります。</span>
            </li>
            <li>
              <strong>スマホで書く</strong>
              <span>参加者はスマホから入り、問題に手書きで答えます。</span>
            </li>
            <li>
              <strong>一斉に開く</strong>
              <span>全員分が同時に表示されます。読む時間がいちばん盛り上がります。</span>
            </li>
          </ol>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-inner">
          <h2>使う場面</h2>
          <ul className="lp-scenes">
            <li>
              <strong>Zoom飲み・オンライン飲み会</strong>
              <span>画面共有だけでは間が持たない時に、1問入れるだけで空気が変わります。</span>
            </li>
            <li>
              <strong>パーティー・二次会</strong>
              <span>知らない人同士でも、字と絵なら会話のきっかけになります。</span>
            </li>
            <li>
              <strong>イベント・授業の合間</strong>
              <span>参加者全員が見る側ではなく、答える側になります。</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="lp-section lp-section-alt">
        <div className="lp-inner">
          <h2>全員の回答が、同じ瞬間に開くために。</h2>
          <p>
            回答はリアルタイムで同期し、主催者の合図で全員分を一斉に表示します。
            参加者はブラウザだけで参加でき、アプリのインストールは要りません。
            Next.js / TypeScript で作り、同期には SSE、データには Supabase を使っています。
          </p>
        </div>
      </section>

      <section className="lp-section">
        <div className="lp-inner">
          <h2>「正解を選ぶクイズ」は、もう十分にありました。</h2>
          <p>
            オンラインで集まると、どうしても見るだけの人が増えます。
            全員に何かを書かせて、それを全員で見る。たったそれだけで、その場は一気に「参加する場」になります。
            作りたかったのは問題集ではなく、字と絵で笑いが起きるまでの仕組みです。
            AIと一緒に作りましたが、遊びの芯は昔ながらの「みんなでホワイトボードに書く」楽しさです。
          </p>
        </div>
      </section>

      <section className="lp-section lp-section-alt">
        <div className="lp-inner">
          <h2>よくある質問</h2>
          <dl className="lp-faq">
            <div>
              <dt>何人まで遊べますか</dt>
              <dd>少人数のパーティーやZoom飲みを想定しています。まずは部屋を作って、URLを送ってください。</dd>
            </div>
            <div>
              <dt>スマホ以外でも遊べますか</dt>
              <dd>PCやタブレットのブラウザでも参加できます。書く操作はスマホがいちばん手軽です。</dd>
            </div>
            <div>
              <dt>登録は必要ですか</dt>
              <dd>デモは登録不要で試せます。</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="lp-final">
        <div className="lp-inner">
          <h2>次の集まりで、1問だけ入れてみてください。</h2>
          <p>
            問題は大げさでなくて構いません。
            「この絵は何でしょう」でも十分に盛り上がります。
          </p>
          <div className="hero-actions">
            <Link className="primary-cta" href="/host/demo">
              1人でデモを試す
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link className="primary-cta" href="/host/demo">
              部屋を作って遊ぶ
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <span className="brand-mark">PANEL Q</span>
        <p>手書きで、クイズをもっと人間らしく。</p>
        <span>PANEL Q / 2026</span>
      </footer>
    </main>
  );
}
