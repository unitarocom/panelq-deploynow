"use client";

import {
  ArrowRight,
  Check,
  CircleDot,
  Clock3,
  Eye,
  Grid2X2,
  ListPlus,
  LockKeyhole,
  MonitorUp,
  Play,
  Plus,
  Radio,
  RefreshCcw,
  ScanText,
  Sparkles,
  Trophy,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { AnswerCard } from "@/components/quiz/answer-card";
import {
  getBrandLabel,
  getCurrentAnswers,
  getCurrentQuestion,
} from "@/lib/quiz/demo-room";
import { createQuizId } from "@/lib/quiz/id";
import { strokesToPngDataUrl } from "@/lib/quiz/ink-image";
import type { Grade, QuizAnswer, QuizQuestion, RoomPhase } from "@/lib/quiz/types";
import { useDemoRoom } from "@/lib/quiz/use-demo-room";
import { cn } from "@/lib/utils";

const phaseLabels: Record<RoomPhase, string> = {
  lobby: "参加受付中",
  question: "問題表示中",
  answering: "回答受付中",
  closed: "受付終了・採点中",
  reveal: "回答公開中",
  judged: "正解発表済み",
  ranking: "最終ランキング",
};

export default function HostDemoPage() {
  const { room, hydrated, dispatch, syncMode } = useDemoRoom();
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [ocrStatus, setOcrStatus] = useState<Record<string, string>>({});
  const [bulkOcrRunning, setBulkOcrRunning] = useState(false);
  const question = getCurrentQuestion(room);
  const brandLabel = getBrandLabel(room);
  const answers = getCurrentAnswers(room);
  const lockedCount = room.participants.filter((participant) =>
    ["locked", "passed"].includes(participant.answerStatus),
  ).length;
  const allGraded = answers.length > 0 && answers.every((answer) => answer.grade !== "pending");

  const selectedAnswer = answers.find((answer) => answer.id === selectedAnswerId);

  const runOcr = async (answer: QuizAnswer) => {
    if (!answer.strokes?.length) return;
    setOcrStatus((current) => ({ ...current, [answer.id]: "解析中…" }));
    try {
      const imageDataUrl = await strokesToPngDataUrl(answer.strokes);
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      const result = await response.json() as { text?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "OCR request failed");
      const text = result.text?.trim() || "文字を検出できませんでした";
      dispatch({ type: "SET_OCR", answerId: answer.id, text });
      setOcrStatus((current) => ({ ...current, [answer.id]: "解析済み" }));
    } catch (error) {
      const unavailable = error instanceof Error && error.message === "OCR is not configured";
      setOcrStatus((current) => ({
        ...current,
        [answer.id]: unavailable ? "OCR未設定" : "OCRに失敗しました",
      }));
    }
  };

  const runBulkOcr = async () => {
    const targets = answers.filter((answer) => answer.mode === "handwriting" && answer.strokes?.length);
    if (!targets.length) return;
    setBulkOcrRunning(true);
    for (let index = 0; index < targets.length; index += 4) {
      await Promise.all(targets.slice(index, index + 4).map(runOcr));
    }
    setBulkOcrRunning(false);
  };

  if (!hydrated) {
    return <div className="min-h-screen bg-slate-950" />;
  }

  const resetRoom = () => {
    if (window.confirm("デモルームの参加者・回答・得点をすべてリセットしますか？")) {
      dispatch({ type: "RESET" });
      setSelectedAnswerId(null);
    }
  };

  return (
    <main className="host-page">
      <header className="host-header">
        <Link className="brand-mark room-brand-mark" href="/">{brandLabel}</Link>
        <div className="host-header-center">
          <span className="live-dot" />
          <strong>
            {room.phase === "ranking" && room.rankingMode === "interim"
              ? "途中順位表示中"
              : phaseLabels[room.phase]}
          </strong>
          <span>STATE {room.stateVersion}</span>
        </div>
        <div className="flex items-center gap-2">
          <Link className="secondary-button hidden sm:inline-flex" href="/display/demo" target="_blank">
            <MonitorUp aria-hidden="true" size={17} />
            演出画面
          </Link>
          <button aria-label="ルームをリセット" className="icon-square-button" onClick={resetRoom} type="button">
            <RefreshCcw aria-hidden="true" size={18} />
          </button>
        </div>
      </header>

      <div className="host-layout">
        <section className="host-main-column">
          <div className="host-section-heading">
            <div>
              <p className="eyebrow">LIVE CONTROL</p>
              <h1>第{room.currentQuestionIndex + 1}問を進行</h1>
            </div>
            <span className="demo-pill">
              {syncMode === "server" ? "SHARED DEMO" : syncMode === "connecting" ? "CONNECTING" : "RECONNECTING"}
            </span>
          </div>

          <article className="host-question-card">
            <div className="flex items-center justify-between gap-3">
              <span className="question-number">Q{room.currentQuestionIndex + 1}</span>
              <div className="flex items-center gap-2">
                <span className="host-meta-chip">{question.points} pt</span>
                <span className="host-meta-chip">
                  <Clock3 aria-hidden="true" size={14} />
                  {question.timerSeconds ? `${question.timerSeconds}秒` : "時間無制限"}
                </span>
              </div>
            </div>
            <h2 className="question-copy">{question.prompt}</h2>
            <div className="official-answer-row">
              <span>{question.displayAnswer ? "正解" : "採点"}</span>
              <strong>{question.displayAnswer || "司会者が回答を見て判定"}</strong>
              <small>{question.displayAnswer ? "参加者と演出画面には発表まで非公開" : "自由回答・お絵描き問題"}</small>
            </div>
          </article>

          <ProgressControl
            allGraded={allGraded}
            answerCount={answers.length}
            dispatch={dispatch}
            hasMoreQuestions={room.currentQuestionIndex < room.questions.length - 1}
            phase={room.phase}
            participantCount={room.participants.length}
            rankingMode={room.rankingMode}
            rankingRevealCount={room.rankingRevealCount}
            rankingShowAll={room.rankingShowAll}
            selectedAnswerId={selectedAnswer?.id ?? null}
          />

          {room.phase === "answering" ? (
            <div className="answer-progress-card">
              <div className="flex items-end justify-between">
                <div>
                  <p className="eyebrow">ANSWER STATUS</p>
                  <h3>回答提出 {lockedCount} / {room.participants.length}</h3>
                </div>
                <span>{room.participants.length ? Math.round((lockedCount / room.participants.length) * 100) : 0}%</span>
              </div>
              <div className="progress-track">
                <span style={{ width: `${room.participants.length ? (lockedCount / room.participants.length) * 100 : 0}%` }} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button className="secondary-button" onClick={() => dispatch({ type: "SEED_SAMPLE_ANSWERS" })} type="button">
                  <Sparkles aria-hidden="true" size={17} />
                  サンプル回答を入れる
                </button>
                <button className="secondary-button" onClick={() => dispatch({ type: "SEED_FULL_ROOM" })} type="button">
                  <UsersRound aria-hidden="true" size={17} />
                  32人配置を試す
                </button>
                <p className="text-xs font-bold text-slate-400">全員提出しても自動では進みません。</p>
              </div>
            </div>
          ) : null}

          {["closed", "reveal", "judged"].includes(room.phase) ? (
            <section className="host-answer-section">
              <div className="host-section-heading compact">
                <div>
                  <p className="eyebrow">ANSWER REVIEW</p>
                  <h2>回答を確認・採点</h2>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <div className="bulk-grade-actions" role="group" aria-label="全員を一括採点">
                    <button
                      className="grade-all-correct"
                      disabled={answers.length === 0}
                      onClick={() => dispatch({ type: "SET_ALL_GRADES", grade: "correct" })}
                      type="button"
                    >
                      <Check aria-hidden="true" size={16} /> 全員正解
                    </button>
                    <button
                      className="grade-all-incorrect"
                      disabled={answers.length === 0}
                      onClick={() => dispatch({ type: "SET_ALL_GRADES", grade: "incorrect" })}
                      type="button"
                    >
                      <X aria-hidden="true" size={16} /> 全員不正解
                    </button>
                  </div>
                  <button
                    className="secondary-button"
                    disabled={bulkOcrRunning || !answers.some((answer) => answer.mode === "handwriting" && answer.strokes?.length)}
                    onClick={() => void runBulkOcr()}
                    type="button"
                  >
                    <ScanText aria-hidden="true" size={16} />
                    {bulkOcrRunning ? "一括読取中…" : "手書きを一括OCR"}
                  </button>
                  <span className={cn("grade-status", allGraded && "complete")}>
                    {allGraded ? <Check aria-hidden="true" size={15} /> : <CircleDot aria-hidden="true" size={15} />}
                    {allGraded ? "採点完了" : "未採点あり"}
                  </span>
                </div>
              </div>

              {answers.length === 0 ? (
                <div className="empty-answer-state">まだ確定された回答がありません。</div>
              ) : (
                <div className="host-answer-grid">
                  {answers.map((answer) => {
                    const participant = room.participants.find((item) => item.id === answer.participantId);
                    return (
                      <article className="host-answer-review" key={answer.id}>
                        <button
                          className="block w-full text-left"
                          onClick={() => {
                            setSelectedAnswerId(answer.id);
                            if (room.phase === "reveal") dispatch({ type: "SPOTLIGHT", answerId: answer.id });
                          }}
                          type="button"
                        >
                          <AnswerCard
                            answer={answer}
                            compact
                            judged={room.phase === "judged"}
                            participant={participant}
                            selected={selectedAnswerId === answer.id}
                          />
                        </button>
                        <div className="ocr-row">
                          <div className="ocr-copy">
                            <span>OCR候補</span>
                            <strong>{answer.ocrSuggestion || ocrStatus[answer.id] || (answer.mode === "handwriting" ? "手書き・要確認" : "—")}</strong>
                          </div>
                          {answer.mode === "handwriting" && answer.strokes?.length ? (
                            <button
                              className="ocr-button"
                              disabled={ocrStatus[answer.id] === "解析中…"}
                              onClick={() => void runOcr(answer)}
                              type="button"
                            >
                              <ScanText aria-hidden="true" size={14} />
                              OCR
                            </button>
                          ) : null}
                        </div>
                        <div className="grade-buttons">
                          <GradeButton
                            active={answer.grade === "correct"}
                            grade="correct"
                            onClick={() => dispatch({ type: "SET_GRADE", answerId: answer.id, grade: "correct" })}
                          />
                          <GradeButton
                            active={answer.grade === "incorrect"}
                            grade="incorrect"
                            onClick={() => dispatch({ type: "SET_GRADE", answerId: answer.id, grade: "incorrect" })}
                          />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          <section className="question-list-card">
            <div className="host-section-heading compact">
              <div>
                <p className="eyebrow">QUIZ SET</p>
                <h2>本日の問題</h2>
              </div>
              <button className="secondary-button" onClick={() => setShowQuestionForm((current) => !current)} type="button">
                <Plus aria-hidden="true" size={17} /> 問題を追加
              </button>
            </div>
            {showQuestionForm ? (
              <QuestionForm
                onAdd={(newQuestion) => {
                  dispatch({ type: "ADD_QUESTION", question: newQuestion });
                  setShowQuestionForm(false);
                }}
              />
            ) : null}
            <ol className="question-list">
              {room.questions.map((item, index) => (
                <li className={cn(index === room.currentQuestionIndex && "current")} key={item.id}>
                  <span>{index + 1}</span>
                  <div>
                    <strong className="question-copy">{item.prompt}</strong>
                    <small>{item.displayAnswer ? `正解：${item.displayAnswer}` : "司会者判定"}・{item.points}pt</small>
                  </div>
                  {index < room.currentQuestionIndex ? <Check aria-label="出題済み" size={18} /> : null}
                </li>
              ))}
            </ol>
          </section>

          <BrandLabelEditor dispatch={dispatch} initialLabel={room.brandLabel} />
          <StageAudioSetting
            dispatch={dispatch}
            enabled={room.stageAudioEnabled}
          />
          <RankingMessageEditor dispatch={dispatch} initialMessage={room.rankingMessage} />
        </section>

        <aside className="host-sidebar">
          <div className="sidebar-heading">
            <div>
              <p className="eyebrow">PARTICIPANTS</p>
              <h2>参加者</h2>
            </div>
            <span>{room.participants.length} / 32</span>
          </div>
          {room.participants.length === 0 ? (
            <div className="empty-participants">
              <UsersRound aria-hidden="true" size={34} />
              <strong>参加者を待っています</strong>
              <p>演出画面のQRコードか、参加画面から入室できます。</p>
              <Link className="secondary-button" href="/join/demo" target="_blank">参加画面を開く</Link>
            </div>
          ) : (
            <ul className="participant-list">
              {[...room.participants]
                .sort((a, b) => b.score - a.score)
                .map((participant, index) => (
                  <li key={participant.id}>
                    <span className="participant-rank">{index + 1}</span>
                    <span className="participant-avatar"><UserRound aria-hidden="true" size={17} /></span>
                    <div>
                      <strong>{participant.name}</strong>
                      <small>{participant.score} pt</small>
                    </div>
                    <span className={cn("participant-status", participant.answerStatus)}>
                      {participant.answerStatus === "locked" ? "提出済み" : participant.answerStatus === "passed" ? "パス" : participant.answerStatus === "writing" ? "回答中" : "待機"}
                    </span>
                  </li>
                ))}
            </ul>
          )}
          <div className="sidebar-note">
            <Radio aria-hidden="true" size={17} />
            <p>この画面は共有せず、演出画面だけをZoomへ共有してください。</p>
          </div>
        </aside>
      </div>
    </main>
  );
}

function ProgressControl({
  allGraded,
  answerCount,
  dispatch,
  hasMoreQuestions,
  participantCount,
  phase,
  rankingMode,
  rankingRevealCount,
  rankingShowAll,
  selectedAnswerId,
}: {
  allGraded: boolean;
  answerCount: number;
  dispatch: ReturnType<typeof useDemoRoom>["dispatch"];
  hasMoreQuestions: boolean;
  participantCount: number;
  phase: RoomPhase;
  rankingMode: ReturnType<typeof useDemoRoom>["room"]["rankingMode"];
  rankingRevealCount: number;
  rankingShowAll: boolean;
  selectedAnswerId: string | null;
}) {
  if (phase === "lobby") {
    return (
      <button className="host-primary-action" onClick={() => dispatch({ type: "START_QUESTION" })} type="button">
        <Play aria-hidden="true" size={22} /> 第1問を演出画面に表示
      </button>
    );
  }
  if (phase === "question") {
    return (
      <button className="host-primary-action" onClick={() => dispatch({ type: "OPEN_ANSWERING" })} type="button">
        <Radio aria-hidden="true" size={22} /> 回答受付を開始
      </button>
    );
  }
  if (phase === "answering") {
    return (
      <button className="host-primary-action danger" onClick={() => dispatch({ type: "CLOSE_ANSWERING" })} type="button">
        <LockKeyhole aria-hidden="true" size={22} /> 回答を締め切る
      </button>
    );
  }
  if (phase === "closed") {
    return (
      <div className="host-action-grid">
        <button
          className="host-primary-action"
          disabled={!selectedAnswerId}
          onClick={() => selectedAnswerId && dispatch({ type: "REVEAL", mode: "spotlight", spotlightAnswerId: selectedAnswerId })}
          type="button"
        >
          <Eye aria-hidden="true" size={21} /> 選択回答をピックアップ
        </button>
        <button
          className="host-secondary-action"
          disabled={answerCount === 0}
          onClick={() => dispatch({ type: "REVEAL", mode: "all" })}
          type="button"
        >
          <Grid2X2 aria-hidden="true" size={21} /> 全員分を公開
        </button>
      </div>
    );
  }
  if (phase === "reveal") {
    return (
      <div className="host-action-grid host-action-grid-three">
        <button
          className="host-secondary-action"
          disabled={!selectedAnswerId}
          onClick={() => selectedAnswerId && dispatch({ type: "SPOTLIGHT", answerId: selectedAnswerId })}
          type="button"
        >
          <Eye aria-hidden="true" size={21} /> 選択回答を再ピックアップ
        </button>
        <button className="host-secondary-action" onClick={() => dispatch({ type: "REVEAL", mode: "all" })} type="button">
          <Grid2X2 aria-hidden="true" size={21} /> 全員表示へ
        </button>
        <button className="host-primary-action correct-action" disabled={!allGraded} onClick={() => dispatch({ type: "JUDGE" })} type="button">
          <Sparkles aria-hidden="true" size={21} /> 正解はこちら！
        </button>
      </div>
    );
  }
  if (phase === "judged") {
    return (
      <div className="host-action-grid">
        {hasMoreQuestions ? (
          <button className="host-primary-action" onClick={() => dispatch({ type: "NEXT_QUESTION" })} type="button">
            次の問題へ <ArrowRight aria-hidden="true" size={21} />
          </button>
        ) : (
          <button className="host-primary-action" onClick={() => dispatch({ type: "SHOW_RANKING" })} type="button">
            <Sparkles aria-hidden="true" size={21} /> 最終ランキング発表
          </button>
        )}
        <button className="host-secondary-action" onClick={() => dispatch({ type: "SHOW_INTERIM_RANKING" })} type="button">
          途中順位を表示
        </button>
      </div>
    );
  }
  if (phase === "ranking" && rankingMode === "interim") {
    return (
      <button className="host-primary-action" onClick={() => dispatch({ type: "RESUME_FROM_INTERIM" })} type="button">
        途中順位を閉じて進行に戻る <ArrowRight aria-hidden="true" size={21} />
      </button>
    );
  }
  if (phase === "ranking") {
    const awardCount = Math.min(participantCount, participantCount > 12 ? 5 : 3);
    if (rankingRevealCount < awardCount) {
      return (
        <button className="host-primary-action correct-action" onClick={() => dispatch({ type: "REVEAL_NEXT_RANK" })} type="button">
          <Sparkles aria-hidden="true" size={21} /> {awardCount - rankingRevealCount}位を発表
        </button>
      );
    }
    if (!rankingShowAll) {
      return (
        <button className="host-primary-action" onClick={() => dispatch({ type: "SHOW_FULL_RANKING" })} type="button">
          <Trophy aria-hidden="true" size={21} /> 全順位と案内を表示
        </button>
      );
    }
  }
  return (
    <button className="host-primary-action" onClick={() => dispatch({ type: "RESET" })} type="button">
      <RefreshCcw aria-hidden="true" size={21} /> 新しいゲームを始める
    </button>
  );
}

function StageAudioSetting({
  dispatch,
  enabled,
}: {
  dispatch: ReturnType<typeof useDemoRoom>["dispatch"];
  enabled: boolean;
}) {
  return (
    <section className={cn("stage-audio-editor", enabled && "enabled")}>
      <div>
        <p className="eyebrow">STAGE AUDIO</p>
        <h2>演出音</h2>
        <p>問題表示・回答中・正解発表・ランキングの効果音をまとめて管理します。</p>
      </div>
      <div className="stage-audio-setting-status">
        {enabled ? <Volume2 aria-hidden="true" size={22} /> : <VolumeX aria-hidden="true" size={22} />}
        <div>
          <strong>{enabled ? "ON" : "OFF"}</strong>
          <span>{enabled ? "演出画面で音を流します" : "すべての演出音を止めます"}</span>
        </div>
      </div>
      <button
        aria-pressed={enabled}
        className={cn("stage-audio-toggle", enabled && "enabled")}
        onClick={() => dispatch({ type: "SET_STAGE_AUDIO_ENABLED", enabled: !enabled })}
        type="button"
      >
        <span aria-hidden="true" />
        {enabled ? "演出音 ON" : "演出音 OFF"}
      </button>
      <small>ブラウザが自動再生を制限した場合のみ、演出画面で一度「音声を開始」を押してください。</small>
    </section>
  );
}

function RankingMessageEditor({
  dispatch,
  initialMessage,
}: {
  dispatch: ReturnType<typeof useDemoRoom>["dispatch"];
  initialMessage: string;
}) {
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const message = String(formData.get("rankingMessage") ?? "").trim();
    dispatch({ type: "SET_RANKING_MESSAGE", message });
  };

  return (
    <form className="ranking-message-editor" key={initialMessage} onSubmit={save}>
      <div>
        <p className="eyebrow">AWARD MESSAGE</p>
        <h2>最終結果の案内文</h2>
        <p><code>{"{count}"}</code> は入賞人数に置き換わります。</p>
      </div>
      <textarea
        defaultValue={initialMessage}
        maxLength={300}
        name="rankingMessage"
        rows={3}
      />
      <button className="secondary-button" type="submit">案内文を保存</button>
    </form>
  );
}

function BrandLabelEditor({
  dispatch,
  initialLabel,
}: {
  dispatch: ReturnType<typeof useDemoRoom>["dispatch"];
  initialLabel: string;
}) {
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const label = String(formData.get("brandLabel") ?? "").trim();
    dispatch({ type: "SET_BRAND_LABEL", label });
  };

  return (
    <form className="brand-label-editor" key={initialLabel} onSubmit={save}>
      <div>
        <p className="eyebrow">EVENT BRAND</p>
        <h2>画面左上のロゴ表記</h2>
        <p>空欄なら「PANEL Q」。結婚式名やパーティ名を入力できます。</p>
      </div>
      <input
        aria-label="画面左上のロゴ表記"
        defaultValue={initialLabel}
        maxLength={40}
        name="brandLabel"
        placeholder="例：WATASE WEDDING QUIZ"
      />
      <button className="secondary-button" type="submit">左上表示を保存</button>
    </form>
  );
}

function GradeButton({ active, grade, onClick }: { active: boolean; grade: Exclude<Grade, "pending">; onClick: () => void }) {
  const correct = grade === "correct";
  return (
    <button className={cn(correct ? "grade-correct" : "grade-incorrect", active && "active")} onClick={onClick} type="button">
      {correct ? <Check aria-hidden="true" size={17} /> : <X aria-hidden="true" size={17} />}
      {correct ? "正解" : "不正解"}
    </button>
  );
}

function QuestionForm({ onAdd }: { onAdd: (question: QuizQuestion) => void }) {
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [aliases, setAliases] = useState("");
  const [points, setPoints] = useState("10");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!prompt.trim()) return;
    const acceptedAnswers = [answer, ...aliases.split(",")]
      .map((value) => value.trim())
      .filter(Boolean);
    onAdd({
      id: createQuizId(),
      prompt: prompt.trim(),
      displayAnswer: answer.trim(),
      acceptedAnswers,
      points: Math.max(1, Number(points) || 10),
      timerSeconds: null,
    });
  };

  return (
    <form className="question-form" onSubmit={submit}>
      <label>
        問題文（改行可）
        <textarea
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={"例：日本でいちばん高い山は？\n山の名前で答えてください"}
          required
          rows={4}
          value={prompt}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>発表する正解（任意）<input onChange={(event) => setAnswer(event.target.value)} placeholder="自由回答なら空欄でOK" value={answer} /></label>
        <label>配点<input min="1" onChange={(event) => setPoints(event.target.value)} type="number" value={points} /></label>
      </div>
      <label>自動判定用の表記ゆれ（任意・カンマ区切り）<input onChange={(event) => setAliases(event.target.value)} placeholder="とうきょう, トウキョウ" value={aliases} /></label>
      <button className="primary-cta self-end" type="submit"><ListPlus aria-hidden="true" size={17} />問題を追加する</button>
    </form>
  );
}
