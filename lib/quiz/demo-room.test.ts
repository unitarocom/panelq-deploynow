import { describe, expect, it } from "vitest";
import {
  createInitialRoom,
  getAwardCount,
  getBrandLabel,
  normalizeAnswer,
  reduceRoom,
} from "./demo-room";
import type { DemoRoomState, QuizAnswer } from "./types";

function joinedRoom(): DemoRoomState {
  let room = createInitialRoom();
  room = reduceRoom(room, {
    type: "JOIN",
    participant: { id: "participant-1", name: "ユウ" },
  });
  room = reduceRoom(room, { type: "START_QUESTION" });
  return reduceRoom(room, { type: "OPEN_ANSWERING" });
}

function answer(overrides: Partial<QuizAnswer> = {}): QuizAnswer {
  return {
    id: "answer-1",
    participantId: "participant-1",
    questionId: "question-1",
    mode: "text",
    text: "富士山",
    submittedAt: "2026-08-15T00:00:00.000Z",
    grade: "pending",
    ...overrides,
  };
}

describe("normalizeAnswer", () => {
  it("normalizes width, spaces, and case for answer comparison", () => {
    expect(normalizeAnswer(" Ｆｕｊｉ　ＳＡＮ ")).toBe("fujisan");
  });
});

describe("reduceRoom", () => {
  it("starts with stage audio enabled and lets the host turn it off", () => {
    let room = createInitialRoom();
    expect(room.stageAudioEnabled).toBe(true);

    room = reduceRoom(room, {
      type: "SET_STAGE_AUDIO_ENABLED",
      enabled: false,
    });
    expect(room.stageAudioEnabled).toBe(false);
  });

  it("uses PANEL Q by default and lets the host replace the room brand", () => {
    let room = createInitialRoom();
    expect(getBrandLabel(room)).toBe("PANEL Q");

    room = reduceRoom(room, {
      type: "SET_BRAND_LABEL",
      label: " WATASE WEDDING QUIZ ",
    });
    expect(room.brandLabel).toBe("WATASE WEDDING QUIZ");
    expect(getBrandLabel(room)).toBe("WATASE WEDDING QUIZ");

    room = reduceRoom(room, { type: "SET_BRAND_LABEL", label: "" });
    expect(getBrandLabel(room)).toBe("PANEL Q");
  });

  it("locks the first answer and ignores a duplicate answer", () => {
    const room = joinedRoom();
    const locked = reduceRoom(room, {
      type: "SUBMIT_ANSWER",
      answer: answer(),
    });
    const duplicate = reduceRoom(locked, {
      type: "SUBMIT_ANSWER",
      answer: answer({ id: "answer-2", text: "エベレスト" }),
    });

    expect(duplicate.answers).toHaveLength(1);
    expect(duplicate.answers[0].text).toBe("富士山");
    expect(duplicate.participants[0].answerStatus).toBe("locked");
  });

  it("treats ungraded answers as incorrect and awards points only once", () => {
    let room = joinedRoom();
    room = reduceRoom(room, { type: "SUBMIT_ANSWER", answer: answer() });
    room = reduceRoom(room, {
      type: "SET_GRADE",
      answerId: "answer-1",
      grade: "correct",
    });

    const judged = reduceRoom(room, { type: "JUDGE" });
    const judgedAgain = reduceRoom(judged, { type: "JUDGE" });

    expect(judged.phase).toBe("judged");
    expect(judged.participants[0].score).toBe(10);
    expect(judgedAgain.participants[0].score).toBe(10);
  });

  it("defaults any still-pending grade to incorrect on final judgment", () => {
    let room = joinedRoom();
    room = reduceRoom(room, { type: "SUBMIT_ANSWER", answer: answer() });

    const judged = reduceRoom(room, { type: "JUDGE" });

    expect(judged.answers[0].grade).toBe("incorrect");
    expect(judged.participants[0].score).toBe(0);
  });

  it("bulk grades everyone and still allows individual exceptions", () => {
    let room = joinedRoom();
    room = reduceRoom(room, { type: "SUBMIT_ANSWER", answer: answer() });
    room = reduceRoom(room, { type: "SET_ALL_GRADES", grade: "correct" });
    expect(room.answers[0].grade).toBe("correct");

    room = reduceRoom(room, {
      type: "SET_GRADE",
      answerId: "answer-1",
      grade: "incorrect",
    });
    expect(room.answers[0].grade).toBe("incorrect");
  });

  it("can switch the spotlight between answers repeatedly", () => {
    let room = joinedRoom();
    room = reduceRoom(room, { type: "CLOSE_ANSWERING" });
    room = reduceRoom(room, {
      type: "REVEAL",
      mode: "spotlight",
      spotlightAnswerId: "answer-1",
    });
    room = reduceRoom(room, { type: "SPOTLIGHT", answerId: "answer-2" });

    expect(room.phase).toBe("reveal");
    expect(room.revealMode).toBe("spotlight");
    expect(room.spotlightAnswerId).toBe("answer-2");
  });

  it("advances to the next question, then to the final ranking", () => {
    let room = joinedRoom();
    room = reduceRoom(room, { type: "NEXT_QUESTION" });
    expect(room.currentQuestionIndex).toBe(1);
    expect(room.phase).toBe("question");

    room = reduceRoom(room, { type: "NEXT_QUESTION" });
    expect(room.currentQuestionIndex).toBe(2);
    expect(room.phase).toBe("question");

    room = reduceRoom(room, { type: "NEXT_QUESTION" });
    expect(room.phase).toBe("ranking");
  });

  it("shows an interim ranking without ending the quiz", () => {
    let room = joinedRoom();
    room = reduceRoom(room, { type: "SUBMIT_ANSWER", answer: answer() });
    room = reduceRoom(room, { type: "JUDGE" });
    room = reduceRoom(room, { type: "SHOW_INTERIM_RANKING" });

    expect(room.phase).toBe("ranking");
    expect(room.rankingMode).toBe("interim");
    expect(room.rankingShowAll).toBe(true);

    room = reduceRoom(room, { type: "RESUME_FROM_INTERIM" });
    expect(room.phase).toBe("judged");
  });

  it("seeds a 32-person layout and uses a top-five award stage", () => {
    const room = reduceRoom(joinedRoom(), { type: "SEED_FULL_ROOM" });

    expect(room.participants).toHaveLength(32);
    expect(room.answers).toHaveLength(32);
    expect(getAwardCount(room)).toBe(5);
  });

  it("reveals a final top five one place at a time before the full table", () => {
    let room = reduceRoom(joinedRoom(), { type: "SEED_FULL_ROOM" });
    room = reduceRoom(room, { type: "SHOW_RANKING" });

    expect(room.rankingRevealCount).toBe(0);
    for (let expected = 1; expected <= 5; expected += 1) {
      room = reduceRoom(room, { type: "REVEAL_NEXT_RANK" });
      expect(room.rankingRevealCount).toBe(expected);
    }
    room = reduceRoom(room, { type: "SHOW_FULL_RANKING" });
    expect(room.rankingShowAll).toBe(true);
  });
});
