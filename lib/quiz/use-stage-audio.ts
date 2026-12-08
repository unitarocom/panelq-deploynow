"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DemoRoomState, QuizAnswer } from "@/lib/quiz/types";

const SOUNDS = {
  applause: "/audio/quiz/applause.mp3",
  correct: "/audio/quiz/correct.mp3",
  incorrect: "/audio/quiz/incorrect.mp3",
  question: "/audio/quiz/question-reveal.mp3",
  rankReveal: "/audio/quiz/rank-reveal.mp3",
  ranking: "/audio/quiz/ranking-fanfare.mp3",
  tick: "/audio/quiz/thinking-tick.mp3",
} as const;

export function useStageAudio(room: DemoRoomState, answers: QuizAnswer[]) {
  const [audioBlocked, setAudioBlocked] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastStageKeyRef = useRef("");
  const everyoneSubmitted = room.participants.length > 0
    && answers.length >= room.participants.length;
  const allCorrect = everyoneSubmitted
    && answers.every((answer) => answer.grade === "correct");
  const allIncorrect = everyoneSubmitted
    && answers.every((answer) => answer.grade === "incorrect");
  const phase = room.phase;
  const questionIndex = room.currentQuestionIndex;
  const rankingMode = room.rankingMode;
  const rankingRevealCount = room.rankingRevealCount;
  const stageAudioRequested = room.stageAudioEnabled;
  const audioEnabled = stageAudioRequested && !audioBlocked;

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const play = useCallback((source: string, volume = 0.82) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.src = source;
    audio.currentTime = 0;
    audio.volume = volume;
    void audio.play().catch((error: unknown) => {
      if ((error as { name?: string })?.name === "AbortError") return;
      setAudioBlocked(true);
    });
  }, []);

  const enableAudio = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = SOUNDS.tick;
    audio.volume = 0;
    try {
      await audio.play();
      audio.pause();
      audio.currentTime = 0;
      audio.volume = 0.82;
      lastStageKeyRef.current = "";
      setAudioBlocked(false);
    } catch {
      setAudioBlocked(true);
    }
  }, []);

  useEffect(() => {
    audioRef.current?.pause();
    lastStageKeyRef.current = "";
  }, [stageAudioRequested]);

  useEffect(() => {
    if (!audioEnabled) return;

    const stageKey = phase === "ranking"
      ? `${phase}:${rankingMode}:${rankingRevealCount}`
      : `${phase}:${questionIndex}`;
    if (stageKey === lastStageKeyRef.current) return;
    lastStageKeyRef.current = stageKey;

    let interval: ReturnType<typeof setInterval> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    if (phase === "question") {
      play(SOUNDS.question);
    } else if (phase === "answering") {
      let tickCount = 0;
      const tick = () => {
        if (tickCount >= 60) return;
        play(SOUNDS.tick, 0.48);
        tickCount += 1;
      };
      tick();
      interval = setInterval(tick, 1_000);
      timeout = setTimeout(() => {
        if (interval) clearInterval(interval);
      }, 60_000);
    } else if (phase === "judged") {
      play(allIncorrect ? SOUNDS.incorrect : SOUNDS.correct);
      if (allCorrect) timeout = setTimeout(() => play(SOUNDS.applause, 0.9), 550);
    } else if (phase === "ranking") {
      if (rankingMode === "final" && rankingRevealCount === 0) {
        play(SOUNDS.ranking, 0.92);
        timeout = setTimeout(() => play(SOUNDS.applause, 0.84), 900);
      } else if (rankingMode === "final") {
        play(SOUNDS.rankReveal, 0.86);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
      if (timeout) clearTimeout(timeout);
      if (phase === "answering") audioRef.current?.pause();
    };
  }, [allCorrect, allIncorrect, audioEnabled, phase, play, questionIndex, rankingMode, rankingRevealCount]);

  return { audioBlocked, audioEnabled, enableAudio };
}
