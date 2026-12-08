"use client";

import {
  CheckCircle2,
  ChevronLeft,
  LockKeyhole,
  Medal,
  PenLine,
  Send,
  Trophy,
  Type,
  UserRoundPen,
  Wifi,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { HandwritingCanvas } from "@/components/quiz/handwriting-canvas";
import { InkPreview } from "@/components/quiz/ink-renderer";
import { getAwardCount, getBrandLabel, getCurrentQuestion } from "@/lib/quiz/demo-room";
import { createQuizId } from "@/lib/quiz/id";
import { safeGetItem, safeRemoveItem, safeSetItem } from "@/lib/quiz/safe-storage";
import type { AnswerMode, InkStroke, QuizAnswer } from "@/lib/quiz/types";
import { useDemoRoom } from "@/lib/quiz/use-demo-room";
import { cn } from "@/lib/utils";

const PARTICIPANT_ID_KEY = "panel-q-participant-id";
const PARTICIPANT_NAME_KEY = "panel-q-participant-name";

function readSavedValue(key: string) {
  return safeGetItem(key) ?? "";
}

export default function JoinDemoPage() {
  const { room, hydrated, dispatch, syncMode } = useDemoRoom();
  const [participantId, setParticipantId] = useState<string | null>(() =>
    readSavedValue(PARTICIPANT_ID_KEY) || null,
  );
  const [nickname, setNickname] = useState(() =>
    readSavedValue(PARTICIPANT_NAME_KEY),
  );
  const [nameInput, setNameInput] = useState(() =>
    readSavedValue(PARTICIPANT_NAME_KEY),
  );
  const [mode, setMode] = useState<Exclude<AnswerMode, "pass">>("handwriting");
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [text, setText] = useState("");
  const [confirmation, setConfirmation] = useState<"answer" | "pass" | null>(null);
  const [editingName, setEditingName] = useState(false);

  const question = getCurrentQuestion(room);
  const brandLabel = getBrandLabel(room);
  const participant = room.participants.find((item) => item.id === participantId);
  const joinedParticipantId = participant?.id ?? null;
  const currentAnswer = room.answers.find(
    (answer) =>
      answer.participantId === participantId && answer.questionId === question.id,
  );

  useEffect(() => {
    if (hydrated && participantId && nickname && !joinedParticipantId) {
      dispatch({
        type: "JOIN",
        participant: { id: participantId, name: nickname },
      });
    }
  }, [dispatch, hydrated, joinedParticipantId, nickname, participantId]);

  const draftKey = useMemo(
    () =>
      participantId
        ? `panel-q-draft:${room.id}:${participantId}:${question.id}`
        : null,
    [participantId, question.id, room.id],
  );

  /* eslint-disable react-hooks/set-state-in-effect -- This effect restores a persisted draft when the externally controlled question changes. */
  useEffect(() => {
    setConfirmation(null);
    if (!draftKey || currentAnswer) {
      setStrokes([]);
      setText("");
      return;
    }
    const savedDraft = safeGetItem(draftKey);
    if (!savedDraft) {
      setStrokes([]);
      setText("");
      return;
    }
    try {
      const draft = JSON.parse(savedDraft) as {
        mode: Exclude<AnswerMode, "pass">;
        strokes: InkStroke[];
        text: string;
      };
      setMode(draft.mode);
      setStrokes(draft.strokes);
      setText(draft.text);
    } catch {
      safeRemoveItem(draftKey);
    }
  }, [currentAnswer, draftKey, question.id]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!draftKey || currentAnswer) return;
    safeSetItem(
      draftKey,
      JSON.stringify({ mode, strokes, text }),
    );
  }, [currentAnswer, draftKey, mode, strokes, text]);

  const join = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = nameInput.trim().slice(0, 20);
    if (!name) return;
    const id = participantId ?? createQuizId();
    safeSetItem(PARTICIPANT_ID_KEY, id);
    safeSetItem(PARTICIPANT_NAME_KEY, name);
    setParticipantId(id);
    setNickname(name);
    dispatch({ type: "JOIN", participant: { id, name } });
  };

  const hasAnswer = mode === "handwriting" ? strokes.length > 0 : text.trim().length > 0;

  const submitAnswer = useCallback(() => {
    if (!participantId || !hasAnswer || currentAnswer) return;
    const value = text.trim();
    const answer: QuizAnswer = {
      id: createQuizId(),
      participantId,
      questionId: question.id,
      mode,
      text: mode === "text" ? value : undefined,
      strokes: mode === "handwriting" ? strokes : undefined,
      submittedAt: new Date().toISOString(),
      grade: "pending",
      ocrSuggestion: mode === "text" ? value : undefined,
    };
    dispatch({ type: "SUBMIT_ANSWER", answer });
    if (draftKey) safeRemoveItem(draftKey);
    setConfirmation(null);
    navigator.vibrate?.(60);
  }, [
    currentAnswer,
    dispatch,
    draftKey,
    hasAnswer,
    mode,
    participantId,
    question.id,
    strokes,
    text,
  ]);

  const pass = () => {
    if (!participantId || currentAnswer) return;
    const answer: QuizAnswer = {
      id: createQuizId(),
      participantId,
      questionId: question.id,
      mode: "pass",
      submittedAt: new Date().toISOString(),
      grade: "incorrect",
    };
    dispatch({ type: "SUBMIT_ANSWER", answer });
    if (draftKey) safeRemoveItem(draftKey);
    setConfirmation(null);
    navigator.vibrate?.(60);
  };

  const changeName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!participantId) return;
    const name = nameInput.trim().slice(0, 20);
    if (!name) return;
    safeSetItem(PARTICIPANT_NAME_KEY, name);
    setNickname(name);
    setEditingName(false);
    dispatch({ type: "JOIN", participant: { id: participantId, name } });
  };

  if (!hydrated) {
    return <MobileLoading />;
  }

  if (!participantId || !nickname) {
    return (
      <main className="mobile-page mobile-page-dark">
        <div className="mobile-topbar">
          <Link aria-label="トップへ戻る" href="/">
            <ChevronLeft size={22} />
          </Link>
          <span className="brand-mark brand-mark-small room-brand-mark">{brandLabel}</span>
          <span className="demo-pill">DEMO</span>
        </div>
        <section className="join-card">
          <div className="join-card-icon">
            <PenLine aria-hidden="true" size={32} />
          </div>
          <p className="eyebrow text-amber-500">ROOM {room.code}</p>
          <h1>ニックネームを<br />教えてください</h1>
          <p>ログイン不要。ブラウザを戻っても、この端末から復帰できます。</p>
          <form className="mt-8 space-y-4" onSubmit={join}>
            <label className="sr-only" htmlFor="nickname">ニックネーム</label>
            <input
              autoComplete="nickname"
              autoFocus
              className="join-input"
              id="nickname"
              maxLength={20}
              onChange={(event) => setNameInput(event.target.value)}
              placeholder="例：ユウ"
              value={nameInput}
            />
            <button className="primary-cta w-full" disabled={!nameInput.trim()} type="submit">
              この名前で参加する
              <Send aria-hidden="true" size={18} />
            </button>
          </form>
        </section>
      </main>
    );
  }

  const locked = Boolean(currentAnswer);
  const rankings = [...room.participants].sort((a, b) => b.score - a.score);
  const rank = rankings.findIndex((item) => item.id === participantId) + 1;
  const awardCount = getAwardCount(room);
  const revealedFrom = Math.max(1, awardCount - room.rankingRevealCount + 1);
  const isFinalRanking = room.phase === "ranking" && room.rankingMode === "final";
  const rankIsVisible = room.rankingMode === "interim"
    || room.rankingShowAll
    || (rank > 0 && rank <= awardCount && rank >= revealedFrom);
  const finalRankingMessage = room.rankingMessage.replaceAll("{count}", String(awardCount));

  return (
    <main className={cn("mobile-page", room.phase === "answering" && !locked && "answering-active")}>
      <header className="participant-header">
        <div>
          <span className="brand-mark brand-mark-small room-brand-mark">{brandLabel}</span>
          <span className="ml-2 text-xs font-black text-slate-400">{room.code}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={cn("participant-sync", syncMode)}>
            <Wifi aria-hidden="true" size={16} />
            {syncMode === "server" ? "共有同期中" : syncMode === "connecting" ? "接続中…" : "再接続中"}
          </div>
          <button
            aria-label="参加者名を変更"
            className="participant-name-button"
            onClick={() => {
              setNameInput(nickname);
              setEditingName(true);
            }}
            type="button"
          >
            <UserRoundPen aria-hidden="true" size={17} />
            <span>名前変更</span>
          </button>
        </div>
      </header>

      {editingName ? (
        <form className="name-edit-sheet" onSubmit={changeName}>
          <label htmlFor="edit-nickname">表示名を変更</label>
          <input
            autoFocus
            id="edit-nickname"
            maxLength={20}
            onChange={(event) => setNameInput(event.target.value)}
            value={nameInput}
          />
          <button className="text-button" onClick={() => setEditingName(false)} type="button">キャンセル</button>
          <button className="lock-button" disabled={!nameInput.trim()} type="submit">変更する</button>
        </form>
      ) : null}

      {isFinalRanking ? (
        <section className="participant-question participant-final-heading">
          <p className="eyebrow">QUIZ COMPLETE</p>
          <h1>最終ランキングは…</h1>
        </section>
      ) : (
        <section className="participant-question">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">QUESTION {room.currentQuestionIndex + 1}</p>
            <span className="point-chip">{question.points} POINTS</span>
          </div>
          <h1 className="question-copy">{question.prompt}</h1>
        </section>
      )}

      {room.phase === "lobby" || room.phase === "question" ? (
        <WaitingPanel
          description={room.phase === "lobby" ? "司会者が問題を準備しています" : "まもなく回答受付が始まります"}
          name={nickname}
        />
      ) : null}

      {room.phase === "answering" && !locked ? (
        <section className="answer-entry-panel">
          <div className="answer-mode-switch" role="tablist" aria-label="回答方法">
            <button
              aria-selected={mode === "handwriting"}
              className={cn(mode === "handwriting" && "active")}
              onClick={() => setMode("handwriting")}
              role="tab"
              type="button"
            >
              <PenLine aria-hidden="true" size={17} /> 手書き
            </button>
            <button
              aria-selected={mode === "text"}
              className={cn(mode === "text" && "active")}
              onClick={() => setMode("text")}
              role="tab"
              type="button"
            >
              <Type aria-hidden="true" size={17} /> 文字入力
            </button>
          </div>

          {mode === "handwriting" ? (
            <HandwritingCanvas
              initialStrokes={strokes}
              key={question.id}
              onChange={setStrokes}
            />
          ) : (
            <div className="py-3">
              <label className="sr-only" htmlFor="text-answer">回答</label>
              <textarea
                autoFocus
                className="text-answer-input"
                id="text-answer"
                maxLength={80}
                onChange={(event) => setText(event.target.value)}
                placeholder="答えを入力してください"
                rows={5}
                value={text}
              />
              <p className="mt-2 text-right text-xs font-bold text-slate-400">{text.length} / 80</p>
            </div>
          )}

          {confirmation ? (
            <div className="lock-confirmation">
              <LockKeyhole aria-hidden="true" size={23} />
              <div className="flex-1">
                <strong>{confirmation === "answer" ? "この回答を提出しますか？" : "この問題をパスしますか？"}</strong>
                <p>
                  {confirmation === "answer"
                    ? "提出後は司会者が次の問題へ進むまで変更できません。"
                    : "パスは不正解として扱われ、提出後は変更できません。"}
                </p>
              </div>
              <button className="text-button" onClick={() => setConfirmation(null)} type="button">戻る</button>
              <button
                className={cn("lock-button", confirmation === "pass" && "pass-confirm-button")}
                onClick={confirmation === "answer" ? submitAnswer : pass}
                type="button"
              >
                {confirmation === "answer" ? "提出する" : "パスする"}
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
              <button
                className="lock-answer-button"
                disabled={!hasAnswer}
                onClick={() => setConfirmation("answer")}
                type="button"
              >
                <LockKeyhole aria-hidden="true" size={19} />
                回答を提出
              </button>
              <button className="pass-button" onClick={() => setConfirmation("pass")} type="button">パス</button>
            </div>
          )}
        </section>
      ) : null}

      {locked && room.phase !== "judged" && room.phase !== "ranking" ? (
        <section className="locked-panel">
          <CheckCircle2 aria-hidden="true" className="text-emerald-500" size={42} />
          <p className="eyebrow text-emerald-600">ANSWER SUBMITTED</p>
          <h2>回答を提出しました</h2>
          <div className="locked-answer-preview">
            {currentAnswer?.mode === "handwriting" && currentAnswer.strokes ? (
              <InkPreview className="h-full w-full" strokes={currentAnswer.strokes} />
            ) : (
              <strong>{currentAnswer?.mode === "pass" ? "PASS" : currentAnswer?.text}</strong>
            )}
          </div>
          <p>ほかの参加者と正解発表を待っています。</p>
        </section>
      ) : null}

      {!locked && ["closed", "reveal", "judged"].includes(room.phase) ? (
        <WaitingPanel description="この問題の受付は終了しました" name={nickname} />
      ) : null}

      {room.phase === "judged" && currentAnswer ? (
        <section className={cn("personal-result", currentAnswer.grade === "correct" ? "correct" : "incorrect")}>
          {currentAnswer.grade === "correct" ? (
            <Trophy aria-hidden="true" size={48} />
          ) : (
            <Medal aria-hidden="true" size={48} />
          )}
          <p className="eyebrow">RESULT</p>
          <h2>{currentAnswer.grade === "correct" ? "正解！" : "不正解"}</h2>
          <p className="official-answer">
            {question.displayAnswer ? `正解：${question.displayAnswer}` : "司会者が回答を見て判定しました"}
          </p>
          <strong className="result-score">
            +{currentAnswer.grade === "correct" ? question.points : 0} pt
          </strong>
          <p>累計 {participant?.score ?? 0} pt</p>
        </section>
      ) : null}

      {room.phase === "ranking" ? (
        <section className="personal-ranking">
          <Trophy aria-hidden="true" size={44} />
          <p className="eyebrow">{room.rankingMode === "interim" ? "CURRENT RANKING" : "FINAL RANKING"}</p>
          <strong>{rankIsVisible && rank > 0 ? `${rank}位` : "発表中…"}</strong>
          <h2>{nickname}</h2>
          <p>
            {room.rankingMode === "interim"
              ? `現在 ${participant?.score ?? 0}ポイント`
              : rankIsVisible ? `合計 ${participant?.score ?? 0}ポイント` : "演出画面にご注目ください"}
          </p>
          {room.rankingMode === "final" && room.rankingShowAll && finalRankingMessage ? (
            <p className="personal-ranking-message">{finalRankingMessage}</p>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}

function WaitingPanel({ description, name }: { description: string; name: string }) {
  return (
    <section className="waiting-panel">
      <span className="waiting-pulse" />
      <p className="eyebrow">PLEASE WAIT</p>
      <h2>{description}</h2>
      <p>{name}さんは参加済みです。この画面のままお待ちください。</p>
    </section>
  );
}

function MobileLoading() {
  return (
    <main className="mobile-page mobile-page-dark grid place-items-center">
      <div className="text-center">
        <span className="brand-mark">PANEL Q</span>
        <p className="mt-4 text-sm font-bold text-white/60">ルームに接続しています…</p>
      </div>
    </main>
  );
}
