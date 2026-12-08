import { describe, expect, it } from "vitest";
import { isRoomAction } from "./demo-room-server";

describe("isRoomAction", () => {
  it("accepts known room commands", () => {
    expect(isRoomAction({ type: "OPEN_ANSWERING" })).toBe(true);
    expect(isRoomAction({ type: "SHOW_INTERIM_RANKING" })).toBe(true);
    expect(isRoomAction({ type: "REVEAL_NEXT_RANK" })).toBe(true);
    expect(isRoomAction({ type: "SEED_FULL_ROOM" })).toBe(true);
    expect(isRoomAction({ type: "SET_ALL_GRADES", grade: "correct" })).toBe(true);
    expect(isRoomAction({ type: "SET_ALL_GRADES", grade: "pending" })).toBe(false);
    expect(isRoomAction({ type: "SET_STAGE_AUDIO_ENABLED", enabled: true })).toBe(true);
    expect(isRoomAction({ type: "SET_STAGE_AUDIO_ENABLED", enabled: "true" })).toBe(false);
    expect(isRoomAction({
      type: "JOIN",
      participant: { id: "participant-1", name: "ユウ" },
    })).toBe(true);
  });

  it("validates the optional final-ranking message", () => {
    expect(isRoomAction({
      type: "SET_RANKING_MESSAGE",
      message: "上位{count}名の方は前に来てください。",
    })).toBe(true);
    expect(isRoomAction({
      type: "SET_RANKING_MESSAGE",
      message: "あ".repeat(301),
    })).toBe(false);
  });

  it("validates the optional room brand label", () => {
    expect(isRoomAction({
      type: "SET_BRAND_LABEL",
      label: "WATASE WEDDING QUIZ",
    })).toBe(true);
    expect(isRoomAction({
      type: "SET_BRAND_LABEL",
      label: "",
    })).toBe(true);
    expect(isRoomAction({
      type: "SET_BRAND_LABEL",
      label: "あ".repeat(41),
    })).toBe(false);
  });

  it("rejects unknown commands and oversized participant names", () => {
    expect(isRoomAction({ type: "DELETE_EVERYTHING" })).toBe(false);
    expect(isRoomAction({
      type: "JOIN",
      participant: { id: "participant-1", name: "あ".repeat(21) },
    })).toBe(false);
  });

  it("checks the required answer shape", () => {
    expect(isRoomAction({
      type: "SUBMIT_ANSWER",
      answer: {
        id: "answer-1",
        participantId: "participant-1",
        questionId: "question-1",
        mode: "handwriting",
        strokes: [],
        submittedAt: "2026-08-15T00:00:00.000Z",
        grade: "pending",
      },
    })).toBe(true);
    expect(isRoomAction({
      type: "SUBMIT_ANSWER",
      answer: { id: "answer-1", mode: "text" },
    })).toBe(false);
  });

  it("rejects malformed or excessive handwriting data", () => {
    const baseAnswer = {
      id: "answer-1",
      participantId: "participant-1",
      questionId: "question-1",
      mode: "handwriting",
      submittedAt: "2026-08-15T00:00:00.000Z",
      grade: "pending",
    };
    expect(isRoomAction({
      type: "SUBMIT_ANSWER",
      answer: {
        ...baseAnswer,
        strokes: [{ id: "stroke-1", width: 22, points: [[0.5, 0.5, 0.5, 1]] }],
      },
    })).toBe(true);
    expect(isRoomAction({
      type: "SUBMIT_ANSWER",
      answer: {
        ...baseAnswer,
        strokes: [{ id: "stroke-1", width: 22, points: [[2, 0.5, 0.5, 1]] }],
      },
    })).toBe(false);
    expect(isRoomAction({
      type: "SUBMIT_ANSWER",
      answer: {
        ...baseAnswer,
        strokes: Array.from({ length: 101 }, (_, index) => ({
          id: `stroke-${index}`,
          width: 22,
          points: [],
        })),
      },
    })).toBe(false);
  });

  it("bounds question scoring and timing values", () => {
    const question = {
      id: "question-1",
      prompt: "日本でいちばん高い山は？",
      displayAnswer: "富士山",
      acceptedAnswers: ["富士山"],
      points: 10,
      timerSeconds: null,
    };
    expect(isRoomAction({ type: "ADD_QUESTION", question })).toBe(true);
    expect(isRoomAction({
      type: "ADD_QUESTION",
      question: {
        ...question,
        prompt: "似ているネコを描いて。上位5名が正解",
        displayAnswer: "",
        acceptedAnswers: [],
      },
    })).toBe(true);
    expect(isRoomAction({
      type: "ADD_QUESTION",
      question: { ...question, points: Number.POSITIVE_INFINITY },
    })).toBe(false);
    expect(isRoomAction({
      type: "ADD_QUESTION",
      question: { ...question, timerSeconds: 3_601 },
    })).toBe(false);
  });
});
