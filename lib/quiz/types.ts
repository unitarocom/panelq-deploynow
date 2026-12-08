export type RoomPhase =
  | "lobby"
  | "question"
  | "answering"
  | "closed"
  | "reveal"
  | "judged"
  | "ranking";

export type RevealMode = "hidden" | "spotlight" | "all";
export type AnswerMode = "handwriting" | "text" | "pass";
export type Grade = "pending" | "correct" | "incorrect";
export type RankingMode = "interim" | "final";

export type InkPoint = [
  xNormalized: number,
  yNormalized: number,
  pressure: number,
  timestamp: number,
];

export type InkStroke = {
  id: string;
  width: number;
  points: InkPoint[];
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  displayAnswer: string;
  acceptedAnswers: string[];
  points: number;
  timerSeconds: number | null;
  imageDataUrl?: string;
};

export type Participant = {
  id: string;
  name: string;
  score: number;
  online: boolean;
  answerStatus: "waiting" | "writing" | "locked" | "passed";
};

export type QuizAnswer = {
  id: string;
  participantId: string;
  questionId: string;
  mode: AnswerMode;
  text?: string;
  strokes?: InkStroke[];
  submittedAt: string;
  grade: Grade;
  ocrSuggestion?: string;
};

export type DemoRoomState = {
  id: string;
  code: string;
  title: string;
  brandLabel: string;
  stageAudioEnabled: boolean;
  phase: RoomPhase;
  stateVersion: number;
  currentQuestionIndex: number;
  questions: QuizQuestion[];
  participants: Participant[];
  answers: QuizAnswer[];
  revealMode: RevealMode;
  spotlightAnswerId: string | null;
  scoredQuestionIds: string[];
  rankingMode: RankingMode;
  rankingRevealCount: number;
  rankingShowAll: boolean;
  rankingMessage: string;
  updatedAt: string;
};

export type RoomAction =
  | { type: "JOIN"; participant: Pick<Participant, "id" | "name"> }
  | { type: "START_QUESTION" }
  | { type: "OPEN_ANSWERING" }
  | { type: "CLOSE_ANSWERING" }
  | { type: "SUBMIT_ANSWER"; answer: QuizAnswer }
  | { type: "SET_GRADE"; answerId: string; grade: Exclude<Grade, "pending"> }
  | { type: "SET_ALL_GRADES"; grade: Exclude<Grade, "pending"> }
  | { type: "SET_OCR"; answerId: string; text: string }
  | {
      type: "REVEAL";
      mode: Exclude<RevealMode, "hidden">;
      spotlightAnswerId?: string;
    }
  | { type: "SPOTLIGHT"; answerId: string }
  | { type: "JUDGE" }
  | { type: "NEXT_QUESTION" }
  | { type: "SHOW_RANKING" }
  | { type: "SHOW_INTERIM_RANKING" }
  | { type: "RESUME_FROM_INTERIM" }
  | { type: "REVEAL_NEXT_RANK" }
  | { type: "SHOW_FULL_RANKING" }
  | { type: "SET_RANKING_MESSAGE"; message: string }
  | { type: "SET_BRAND_LABEL"; label: string }
  | { type: "SET_STAGE_AUDIO_ENABLED"; enabled: boolean }
  | { type: "ADD_QUESTION"; question: QuizQuestion }
  | { type: "SEED_SAMPLE_ANSWERS" }
  | { type: "SEED_FULL_ROOM" }
  | { type: "RESET" };
