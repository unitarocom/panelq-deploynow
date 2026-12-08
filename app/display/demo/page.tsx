"use client";

import confetti from "canvas-confetti";
import {
  CheckCircle2,
  Clock3,
  Crown,
  LockKeyhole,
  PartyPopper,
  QrCode,
  Sparkles,
  Trophy,
  UsersRound,
  Volume2,
} from "lucide-react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo } from "react";
import { AnswerCard } from "@/components/quiz/answer-card";
import {
  getAwardCount,
  getBrandLabel,
  getCurrentAnswers,
  getCurrentQuestion,
} from "@/lib/quiz/demo-room";
import { useStageAudio } from "@/lib/quiz/use-stage-audio";
import { useJoinUrl } from "@/lib/quiz/use-join-url";
import { useDemoRoom } from "@/lib/quiz/use-demo-room";
import { cn } from "@/lib/utils";

const PODIUM_LABELS = ["", "CHAMPION", "2ND PLACE", "3RD PLACE", "4TH PLACE", "5TH PLACE"];

export default function DisplayDemoPage() {
  const { room, hydrated, syncMode } = useDemoRoom();
  const question = getCurrentQuestion(room);
  const brandLabel = getBrandLabel(room);
  const answers = getCurrentAnswers(room);
  const lockedCount = room.participants.filter((participant) =>
    ["locked", "passed"].includes(participant.answerStatus),
  ).length;
  const joinUrl = useJoinUrl();
  const { audioBlocked, enableAudio } = useStageAudio(room, answers);
  const everyoneSubmitted = room.participants.length > 0
    && answers.length >= room.participants.length;
  const allCorrect = everyoneSubmitted && answers.every((answer) => answer.grade === "correct");
  const allIncorrect = everyoneSubmitted && answers.every((answer) => answer.grade === "incorrect");
  const showCornerQr = room.phase !== "lobby"
    && !(room.phase === "ranking" && room.rankingMode === "final")
    && Boolean(joinUrl);

  useEffect(() => {
    if (room.phase === "judged") {
      const frame = window.requestAnimationFrame(() => {
        const correctCards = document.querySelectorAll<HTMLElement>("[data-correct-answer='true']");
        correctCards.forEach((card, index) => {
          const rect = card.getBoundingClientRect();
          window.setTimeout(() => {
            confetti({
              particleCount: allCorrect ? 55 : 32,
              spread: 64,
              startVelocity: 24,
              origin: {
                x: (rect.left + rect.width / 2) / window.innerWidth,
                y: Math.min(0.92, (rect.top + rect.height * 0.3) / window.innerHeight),
              },
              colors: ["#facc15", "#d92735", "#ffffff"],
              disableForReducedMotion: true,
            });
          }, index * 90);
        });
        if (allCorrect) {
          confetti({
            particleCount: 220,
            spread: 125,
            origin: { y: 0.45 },
            colors: ["#facc15", "#d92735", "#ffffff"],
            disableForReducedMotion: true,
          });
        }
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (room.phase === "ranking" && room.rankingMode === "final") {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const colors = ["#facc15", "#f59e0b", "#ffffff", "#d92735", "#fef3c7"];
      const shower = () => {
        confetti({
          particleCount: 9,
          spread: 78,
          startVelocity: 16,
          gravity: 0.55,
          drift: (Math.random() - 0.5) * 0.7,
          ticks: 300,
          scalar: 0.85,
          origin: { x: Math.random(), y: 0 },
          colors,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 5,
          angle: Math.random() > 0.5 ? 55 : 125,
          spread: 42,
          startVelocity: 20,
          gravity: 0.7,
          ticks: 240,
          origin: { x: Math.random() > 0.5 ? 0 : 1, y: 0.35 + Math.random() * 0.35 },
          colors,
          disableForReducedMotion: true,
        });
      };
      shower();
      const showerTimer = window.setInterval(shower, 240);
      if (room.rankingShowAll) {
        confetti({
          particleCount: 180,
          spread: 135,
          origin: { y: 0.55 },
          colors,
          disableForReducedMotion: true,
        });
      }
      return () => window.clearInterval(showerTimer);
    }
  }, [allCorrect, room.phase, room.rankingMode, room.rankingShowAll]);

  if (!hydrated) return <div className="display-page bg-slate-950" />;

  return (
    <main className={cn(
      "display-page",
      `display-phase-${room.phase}`,
      room.phase === "ranking" && room.rankingMode === "interim" && "display-interim-ranking",
      showCornerQr && "display-with-corner-qr",
    )}>
      <header className="display-header">
        <span className="brand-mark room-brand-mark">{brandLabel}</span>
        <div className="display-room-meta">
          <span className="live-dot" />
          ROOM {room.code}
        </div>
      </header>

      {showCornerQr && joinUrl ? (
        <CornerJoinQr code={room.code} joinUrl={joinUrl} />
      ) : null}

      {audioBlocked ? (
        <button
          className="stage-audio-button"
          onClick={() => void enableAudio()}
          type="button"
        >
          <Volume2 aria-hidden="true" size={18} />
          ブラウザの音声を開始
        </button>
      ) : null}

      {room.phase === "lobby" ? (
        <LobbyScreen
          code={room.code}
          joinUrl={joinUrl || "https://example.com/join/demo"}
          participantNames={room.participants.map((participant) => participant.name)}
        />
      ) : null}

      {room.phase === "question" ? (
        <QuestionScreen question={question} />
      ) : null}

      {room.phase === "answering" ? (
        <AnsweringScreen
          lockedCount={lockedCount}
          participantCount={room.participants.length}
          question={question}
        />
      ) : null}

      {room.phase === "closed" ? (
        <ClosedScreen answerCount={answers.length} question={question} />
      ) : null}

      {room.phase === "reveal" ? (
        <RevealScreen answers={answers} room={room} />
      ) : null}

      {room.phase === "judged" ? (
        <JudgedScreen
          allCorrect={allCorrect}
          allIncorrect={allIncorrect}
          answers={answers}
          room={room}
        />
      ) : null}

      {room.phase === "ranking" ? <RankingScreen room={room} /> : null}

      <footer className="display-footer">
        <span>
          {syncMode === "server"
            ? "共有サーバーでリアルタイム同期"
            : syncMode === "connecting" ? "共有サーバーへ接続中" : "共有サーバーへ再接続中"}
        </span>
        <span>STATE {room.stateVersion}</span>
      </footer>
    </main>
  );
}

function LobbyScreen({
  code,
  joinUrl,
  participantNames,
}: {
  code: string;
  joinUrl: string;
  participantNames: string[];
}) {
  return (
    <section className="lobby-screen">
      <div className="lobby-copy">
        <p className="stage-kicker"><Sparkles aria-hidden="true" size={24} /> QUIZ PARTY IS READY</p>
        <h1>スマホで参加して<br /><em>手書きで答えよう！</em></h1>
        <p>QRコードを読み取るか、参加URLからルームコードを入力してください。</p>
        <div className="room-code-block">
          <span>ROOM CODE</span>
          <strong>{code}</strong>
        </div>
        <div className="joined-people">
          <UsersRound aria-hidden="true" size={22} />
          <strong>{participantNames.length}人が参加中</strong>
          <div className="joined-name-list">
            {participantNames.slice(0, 6).map((name) => <span key={name}>{name}</span>)}
          </div>
        </div>
      </div>
      <div className="qr-stage-card">
        <div className="qr-frame">
          <QRCodeSVG
            bgColor="#ffffff"
            fgColor="#101827"
            level="M"
            marginSize={3}
            size={310}
            title="クイズ参加用QRコード"
            value={joinUrl}
          />
        </div>
        <strong>SCAN TO JOIN</strong>
        <span>{joinUrl.replace(/^https?:\/\//, "")}</span>
      </div>
    </section>
  );
}

function QuestionScreen({ question }: { question: ReturnType<typeof getCurrentQuestion> }) {
  return (
    <section className="question-screen">
      <div className="question-intro-number">Q</div>
      <p className="stage-kicker">QUESTION</p>
      <h1 className="question-copy">{question.prompt}</h1>
      {question.imageDataUrl ? (
        <Image
          alt="問題画像"
          className="question-image"
          height={360}
          src={question.imageDataUrl}
          unoptimized
          width={640}
        />
      ) : null}
      <div className="question-meta-row">
        <span>{question.points} POINTS</span>
        <span><Clock3 aria-hidden="true" size={20} />{question.timerSeconds ? `${question.timerSeconds} SEC` : "NO LIMIT"}</span>
      </div>
    </section>
  );
}

function AnsweringScreen({
  lockedCount,
  participantCount,
  question,
}: {
  lockedCount: number;
  participantCount: number;
  question: ReturnType<typeof getCurrentQuestion>;
}) {
  const percentage = participantCount ? (lockedCount / participantCount) * 100 : 0;
  return (
    <section className="answering-screen">
      <p className="stage-kicker">NOW THINKING</p>
      <h1 className="question-copy">{question.prompt}</h1>
      <div className="thinking-orbit"><span /><span /><span /></div>
      <div className="stage-progress">
        <div><strong>{lockedCount}</strong><span>/ {participantCount} 回答提出</span></div>
        <div className="stage-progress-track"><span style={{ width: `${percentage}%` }} /></div>
        <p>回答内容は締め切りまで公開されません</p>
      </div>
    </section>
  );
}

function ClosedScreen({
  answerCount,
  question,
}: {
  answerCount: number;
  question: ReturnType<typeof getCurrentQuestion>;
}) {
  return (
    <section className="closed-screen">
      <div className="closed-icon"><LockKeyhole aria-hidden="true" size={54} /></div>
      <p className="stage-kicker">TIME IS UP</p>
      <h1>回答を締め切りました</h1>
      <p>{question.prompt}</p>
      <strong>{answerCount}件の回答を集計中…</strong>
    </section>
  );
}

function RevealScreen({ answers, room }: { answers: ReturnType<typeof getCurrentAnswers>; room: ReturnType<typeof useDemoRoom>["room"] }) {
  const spotlight = answers.find((answer) => answer.id === room.spotlightAnswerId);
  if (room.revealMode === "spotlight" && spotlight) {
    const participant = room.participants.find((item) => item.id === spotlight.participantId);
    return (
      <section className="spotlight-screen">
        <p className="stage-kicker">PICK UP ANSWER</p>
        <div className="spotlight-answer-wrap">
          <AnswerCard answer={spotlight} participant={participant} />
        </div>
      </section>
    );
  }
  return <AnswerWall answers={answers} room={room} judged={false} />;
}

function JudgedScreen({
  allCorrect,
  allIncorrect,
  answers,
  room,
}: {
  allCorrect: boolean;
  allIncorrect: boolean;
  answers: ReturnType<typeof getCurrentAnswers>;
  room: ReturnType<typeof useDemoRoom>["room"];
}) {
  const question = getCurrentQuestion(room);
  const hasOfficialAnswer = question.displayAnswer.trim().length > 0;
  return (
    <section className="judged-screen">
      {allCorrect || allIncorrect ? (
        <div className={cn("unanimous-result", allCorrect ? "all-correct" : "all-incorrect")}>
          {allCorrect ? <PartyPopper aria-hidden="true" size={30} /> : <LockKeyhole aria-hidden="true" size={28} />}
          <strong>{allCorrect ? "全員正解！" : "まさかの全員不正解"}</strong>
        </div>
      ) : null}
      <div className={cn("official-answer-banner", !hasOfficialAnswer && "manual-judgment") }>
        {hasOfficialAnswer
          ? <CheckCircle2 aria-hidden="true" size={32} />
          : <PartyPopper aria-hidden="true" size={32} />}
        <span>{hasOfficialAnswer ? "正解はこちら" : "司会者判定"}</span>
        <strong>{hasOfficialAnswer ? question.displayAnswer : "結果発表！"}</strong>
      </div>
      <AnswerWall answers={answers} room={room} judged />
    </section>
  );
}

function AnswerWall({
  answers,
  judged,
  room,
}: {
  answers: ReturnType<typeof getCurrentAnswers>;
  judged: boolean;
  room: ReturnType<typeof useDemoRoom>["room"];
}) {
  return (
    <section className="answer-wall-screen">
      {!judged ? <p className="stage-kicker">EVERYONE&apos;S ANSWERS</p> : null}
      <div className={cn(
        "answer-wall",
        answers.length <= 4 && "answer-wall-large",
        answers.length > 12 && "answer-wall-dense",
        answers.length > 24 && "answer-wall-ultra-dense",
      )}>
        {answers.map((answer) => (
          <div
            data-correct-answer={judged && answer.grade === "correct" ? "true" : "false"}
            key={answer.id}
          >
            <AnswerCard
              answer={answer}
              compact={answers.length > 6}
              judged={judged}
              participant={room.participants.find((item) => item.id === answer.participantId)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function RankingScreen({ room }: { room: ReturnType<typeof useDemoRoom>["room"] }) {
  const ranking = useMemo(
    () => [...room.participants].sort((a, b) => b.score - a.score),
    [room.participants],
  );
  const awardCount = getAwardCount(room);
  const awarded = ranking.slice(0, awardCount);
  const isInterim = room.rankingMode === "interim";
  const revealedFrom = Math.max(1, awardCount - room.rankingRevealCount + 1);
  const order = awardCount === 5 ? [3, 1, 0, 2, 4] : [1, 0, 2].slice(0, awardCount);
  const message = room.rankingMessage.replaceAll("{count}", String(awardCount));
  if (isInterim) {
    return (
      <section className="ranking-screen interim-ranking-screen">
        <p className="stage-kicker"><Trophy aria-hidden="true" size={24} /> CURRENT STANDINGS</p>
        <h1>途中経過</h1>
        <div className={cn("interim-ranking-list", ranking.length > 20 && "dense")}>
          {ranking.map((participant, index) => (
            <article className="interim-ranking-card" key={participant.id}>
              <span>{index + 1}</span>
              <strong>{participant.name}</strong>
              <b>{participant.score} pt</b>
            </article>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className="ranking-screen ranking-celebration">
      <div aria-hidden="true" className="gold-sunburst" />
      <div aria-hidden="true" className="ranking-stage-glow" />
      <div aria-hidden="true" className="ranking-spotlight ranking-spotlight-left" />
      <div aria-hidden="true" className="ranking-spotlight ranking-spotlight-right" />
      <p className="stage-kicker ranking-kicker"><Trophy aria-hidden="true" size={24} /> GRAND FINAL</p>
      <div className="ranking-title-lockup">
        <span>THE WINNERS ARE</span>
        <h1>最終ランキング</h1>
      </div>
      {room.rankingRevealCount === 0 ? (
        <p className="ranking-countdown-copy">入賞者を下位から発表します</p>
      ) : null}
      <div className={cn("podium", awardCount === 5 && "podium-five")}>
        {order.map((rankIndex) => {
          const participant = awarded[rankIndex];
          if (!participant) return <div className="podium-empty" key={rankIndex} />;
          const position = rankIndex + 1;
          const revealed = position >= revealedFrom;
          return (
            <article className={cn(`podium-place podium-${position}`, revealed ? "revealed" : "hidden-rank")} key={participant.id}>
              <div className="podium-card-face">
                <span className="podium-rank-label">{PODIUM_LABELS[position]}</span>
                <div className="podium-emblem">
                  {position === 1 && revealed ? <Crown aria-hidden="true" size={48} /> : <span className="podium-medal">{position}</span>}
                </div>
                <strong>{revealed ? participant.name : "?"}</strong>
                <span>{revealed ? `${participant.score} pt` : "COMING SOON"}</span>
              </div>
              <div className="podium-step"><span>{position}</span><small>PLACE</small></div>
            </article>
          );
        })}
      </div>
      {room.rankingShowAll && ranking.length > awardCount ? (
        <div className="ranking-rest">
          {ranking.slice(awardCount).map((participant, index) => (
            <span key={participant.id}>
              <b>{index + awardCount + 1}</b>
              <span className="ranking-rest-name">{participant.name}</span>
              <strong>{participant.score} pt</strong>
            </span>
          ))}
        </div>
      ) : null}
      {room.rankingShowAll && message ? (
        <p className="ranking-message">{message}</p>
      ) : null}
    </section>
  );
}

function CornerJoinQr({ code, joinUrl }: { code: string; joinUrl: string }) {
  return (
    <aside className="display-corner-qr">
      <QRCodeSVG
        bgColor="#ffffff"
        fgColor="#101827"
        level="M"
        marginSize={1}
        size={240}
        title="途中参加・復帰用QRコード"
        value={joinUrl}
      />
      <div><QrCode aria-hidden="true" size={15} /><strong>途中参加</strong><span>{code}</span></div>
    </aside>
  );
}
