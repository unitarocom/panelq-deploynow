import { Check, CircleHelp, X } from "lucide-react";
import { InkPreview } from "@/components/quiz/ink-renderer";
import type { Participant, QuizAnswer } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";

export function AnswerCard({
  answer,
  participant,
  judged = false,
  selected = false,
  compact = false,
}: {
  answer: QuizAnswer;
  participant?: Participant;
  judged?: boolean;
  selected?: boolean;
  compact?: boolean;
}) {
  const correct = answer.grade === "correct";
  const incorrect = answer.grade === "incorrect";
  const answerColor = judged ? "#ffffff" : "#111827";

  return (
    <article
      className={cn(
        "answer-card",
        judged && correct && "answer-card-correct",
        judged && incorrect && "answer-card-incorrect",
        selected && "answer-card-selected",
        compact && "answer-card-compact",
      )}
    >
      <div className="answer-card-content">
        {answer.mode === "handwriting" && answer.strokes?.length ? (
          <InkPreview
            className="h-full w-full"
            color={answerColor}
            strokes={answer.strokes}
          />
        ) : answer.mode === "pass" ? (
          <span className="text-xl font-black tracking-[0.3em] opacity-60">PASS</span>
        ) : (
          <span className={cn("answer-text", compact && "text-2xl sm:text-3xl")}>
            {answer.text || "未回答"}
          </span>
        )}
      </div>
      <footer className="answer-card-footer">
        <span className="truncate">{participant?.name ?? "参加者"}</span>
        {judged ? (
          <span className="inline-flex items-center gap-1">
            {correct ? <Check aria-hidden="true" size={16} /> : <X aria-hidden="true" size={16} />}
            {correct ? "正解" : "不正解"}
          </span>
        ) : answer.grade === "pending" ? (
          <CircleHelp aria-label="未採点" size={16} />
        ) : null}
      </footer>
    </article>
  );
}

