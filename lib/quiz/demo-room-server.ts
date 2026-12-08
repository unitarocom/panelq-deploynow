import {
  createInitialRoom,
  reduceRoom,
  upgradeRoomState,
} from "./demo-room";
import type { DemoRoomState, InkStroke, RoomAction } from "./types";

const NO_PAYLOAD_ACTIONS = new Set<RoomAction["type"]>([
  "START_QUESTION",
  "OPEN_ANSWERING",
  "CLOSE_ANSWERING",
  "JUDGE",
  "NEXT_QUESTION",
  "SHOW_RANKING",
  "SHOW_INTERIM_RANKING",
  "RESUME_FROM_INTERIM",
  "REVEAL_NEXT_RANK",
  "SHOW_FULL_RANKING",
  "SEED_SAMPLE_ANSWERS",
  "SEED_FULL_ROOM",
  "RESET",
]);

const globalDemoRoom = globalThis as typeof globalThis & {
  __panelQDemoRoom?: DemoRoomState;
  __panelQDemoListeners?: Set<(room: DemoRoomState) => void>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isShortString(value: unknown, maxLength: number) {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isInkPoint(value: unknown) {
  return Array.isArray(value)
    && value.length === 4
    && value.every(isFiniteNumber)
    && value[0] >= 0
    && value[0] <= 1
    && value[1] >= 0
    && value[1] <= 1
    && value[2] >= 0
    && value[2] <= 1
    && value[3] >= 0;
}

function isInkStroke(value: unknown): value is InkStroke {
  return isRecord(value)
    && isShortString(value.id, 100)
    && isFiniteNumber(value.width)
    && value.width > 0
    && value.width <= 100
    && Array.isArray(value.points)
    && value.points.length <= 5_000
    && value.points.every(isInkPoint);
}

function isInkStrokeList(value: unknown) {
  if (!Array.isArray(value) || value.length > 100 || !value.every(isInkStroke)) {
    return false;
  }
  return value.reduce((total, stroke) => total + stroke.points.length, 0) <= 10_000;
}

export function isRoomAction(value: unknown): value is RoomAction {
  if (!isRecord(value) || typeof value.type !== "string") return false;
  const type = value.type as RoomAction["type"];
  if (NO_PAYLOAD_ACTIONS.has(type)) return true;

  switch (type) {
    case "JOIN":
      return isRecord(value.participant)
        && isShortString(value.participant.id, 100)
        && isShortString(value.participant.name, 20);
    case "SUBMIT_ANSWER":
      return isRecord(value.answer)
        && isShortString(value.answer.id, 100)
        && isShortString(value.answer.participantId, 100)
        && isShortString(value.answer.questionId, 100)
        && ["handwriting", "text", "pass"].includes(String(value.answer.mode))
        && ["pending", "correct", "incorrect"].includes(String(value.answer.grade))
        && isShortString(value.answer.submittedAt, 80)
        && (value.answer.text === undefined
          || (typeof value.answer.text === "string" && value.answer.text.length <= 1_000))
        && (value.answer.ocrSuggestion === undefined
          || (typeof value.answer.ocrSuggestion === "string"
            && value.answer.ocrSuggestion.length <= 1_000))
        && (value.answer.strokes === undefined || isInkStrokeList(value.answer.strokes));
    case "SET_GRADE":
      return isShortString(value.answerId, 100)
        && ["correct", "incorrect"].includes(String(value.grade));
    case "SET_ALL_GRADES":
      return ["correct", "incorrect"].includes(String(value.grade));
    case "SET_OCR":
      return isShortString(value.answerId, 100)
        && typeof value.text === "string"
        && value.text.length <= 1000;
    case "REVEAL":
      return ["spotlight", "all"].includes(String(value.mode))
        && (value.spotlightAnswerId === undefined
          || isShortString(value.spotlightAnswerId, 100));
    case "SPOTLIGHT":
      return isShortString(value.answerId, 100);
    case "ADD_QUESTION":
      return isRecord(value.question)
        && isShortString(value.question.id, 100)
        && isShortString(value.question.prompt, 500)
        && typeof value.question.displayAnswer === "string"
        && value.question.displayAnswer.length <= 200
        && Array.isArray(value.question.acceptedAnswers)
        && value.question.acceptedAnswers.length <= 20
        && value.question.acceptedAnswers.every((answer) => isShortString(answer, 200))
        && isFiniteNumber(value.question.points)
        && value.question.points > 0
        && value.question.points <= 10_000
        && (value.question.timerSeconds === null
          || (isFiniteNumber(value.question.timerSeconds)
            && Number.isInteger(value.question.timerSeconds)
            && value.question.timerSeconds > 0
            && value.question.timerSeconds <= 3_600))
        && (value.question.imageDataUrl === undefined
          || (typeof value.question.imageDataUrl === "string"
            && value.question.imageDataUrl.length <= 300_000
            && value.question.imageDataUrl.startsWith("data:image/")));
    case "SET_RANKING_MESSAGE":
      return typeof value.message === "string" && value.message.length <= 300;
    case "SET_BRAND_LABEL":
      return typeof value.label === "string" && value.label.length <= 40;
    case "SET_STAGE_AUDIO_ENABLED":
      return typeof value.enabled === "boolean";
    default:
      return false;
  }
}

export function getServerDemoRoom() {
  globalDemoRoom.__panelQDemoRoom ??= createInitialRoom();
  globalDemoRoom.__panelQDemoRoom = upgradeRoomState(globalDemoRoom.__panelQDemoRoom);
  return globalDemoRoom.__panelQDemoRoom;
}

export function sharedDemoEnabled() {
  // panelq-deploynow (contest copy): the shared demo room is always on.
  // No auth, no env var needed; the demo is the product surface here.
  return true;
}

export function subscribeToServerDemoRoom(
  listener: (room: DemoRoomState) => void,
) {
  globalDemoRoom.__panelQDemoListeners ??= new Set();
  globalDemoRoom.__panelQDemoListeners.add(listener);
  return () => globalDemoRoom.__panelQDemoListeners?.delete(listener);
}

export function applyServerDemoAction(action: RoomAction) {
  const nextRoom = reduceRoom(getServerDemoRoom(), action);
  globalDemoRoom.__panelQDemoRoom = nextRoom;
  globalDemoRoom.__panelQDemoListeners?.forEach((listener) => {
    try {
      listener(nextRoom);
    } catch {
      globalDemoRoom.__panelQDemoListeners?.delete(listener);
    }
  });
  return nextRoom;
}
