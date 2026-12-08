import type {
  DemoRoomState,
  Participant,
  QuizAnswer,
  QuizQuestion,
  RoomAction,
} from "@/lib/quiz/types";

export const DEMO_ROOM_STORAGE_KEY = "panel-q-demo-room-v1";
export const DEMO_ROOM_CHANNEL = "panel-q-demo-room";
const INITIAL_UPDATED_AT = "1970-01-01T00:00:00.000Z";

const defaultQuestions: QuizQuestion[] = [
  {
    id: "question-1",
    prompt: "日本でいちばん高い山は？",
    displayAnswer: "富士山",
    acceptedAnswers: ["富士山", "ふじさん", "フジサン"],
    points: 10,
    timerSeconds: null,
  },
  {
    id: "question-2",
    prompt: "1年は何か月？ 数字で答えてください",
    displayAnswer: "12か月",
    acceptedAnswers: ["12", "12か月", "十二", "十二か月"],
    points: 20,
    timerSeconds: 30,
  },
  {
    id: "question-3",
    prompt: "日本の首都はどこでしょう",
    displayAnswer: "東京",
    acceptedAnswers: ["東京", "とうきょう", "トウキョウ"],
    points: 10,
    timerSeconds: null,
  },
];

export function createInitialRoom(): DemoRoomState {
  return {
    id: "demo-room",
    code: "DEMO01",
    title: "みんなの手書きクイズ",
    brandLabel: "",
    stageAudioEnabled: true,
    phase: "lobby",
    stateVersion: 1,
    currentQuestionIndex: 0,
    questions: defaultQuestions,
    participants: [],
    answers: [],
    revealMode: "hidden",
    spotlightAnswerId: null,
    scoredQuestionIds: [],
    rankingMode: "final",
    rankingRevealCount: 0,
    rankingShowAll: false,
    rankingMessage: "入賞者には賞品があります。\n上位{count}名の方は前に来てください。",
    updatedAt: INITIAL_UPDATED_AT,
  };
}

export function upgradeRoomState(room: DemoRoomState): DemoRoomState {
  return {
    ...room,
    brandLabel: room.brandLabel ?? "",
    stageAudioEnabled: room.stageAudioEnabled ?? true,
    rankingMode: room.rankingMode ?? "final",
    rankingRevealCount: room.rankingRevealCount ?? 0,
    rankingShowAll: room.rankingShowAll ?? false,
    rankingMessage: room.rankingMessage
      ?? "入賞者には賞品があります。\n上位{count}名の方は前に来てください。",
  };
}

export function getBrandLabel(room: Pick<DemoRoomState, "brandLabel">) {
  return room.brandLabel.trim() || "PANEL Q";
}

export function getAwardCount(room: DemoRoomState) {
  return Math.min(room.participants.length, room.participants.length > 12 ? 5 : 3);
}

export function getCurrentQuestion(room: DemoRoomState) {
  return room.questions[room.currentQuestionIndex] ?? room.questions[0];
}

export function getCurrentAnswers(room: DemoRoomState) {
  const question = getCurrentQuestion(room);
  return room.answers.filter((answer) => answer.questionId === question.id);
}

export function normalizeAnswer(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/[\s　]+/g, "")
    .toLocaleLowerCase("ja-JP");
}

function withMeta(room: DemoRoomState): DemoRoomState {
  return {
    ...room,
    stateVersion: room.stateVersion + 1,
    updatedAt: new Date().toISOString(),
  };
}

function nextParticipantState(
  participant: Participant,
  answerStatus: Participant["answerStatus"],
) {
  return { ...participant, answerStatus };
}

function addSampleAnswers(room: DemoRoomState): DemoRoomState {
  const question = getCurrentQuestion(room);
  const sampleParticipants: Participant[] = [
    {
      id: "sample-misaki",
      name: "みさき",
      score: 0,
      online: true,
      answerStatus: "locked",
    },
    {
      id: "sample-takumi",
      name: "タクミ",
      score: 0,
      online: true,
      answerStatus: "locked",
    },
    {
      id: "sample-yuu",
      name: "ユウ",
      score: 0,
      online: true,
      answerStatus: "locked",
    },
  ];

  const sampleTextsByQuestion: Record<string, [string, string, string]> = {
    "question-1": ["富士山", "ふじさん", "エベレスト"],
    "question-2": ["12", "十二か月", "10"],
    "question-3": ["東京", "とうきょう", "大阪"],
  };
  const sampleTexts = sampleTextsByQuestion[question.id] ?? [
    question.displayAnswer,
    question.displayAnswer,
    "",
  ];

  const existingIds = new Set(room.participants.map((participant) => participant.id));
  const participants = [
    ...room.participants.map((participant) =>
      participant.answerStatus === "locked"
        ? participant
        : nextParticipantState(participant, "writing"),
    ),
    ...sampleParticipants.filter((participant) => !existingIds.has(participant.id)),
  ];

  const currentAnswerParticipantIds = new Set(
    getCurrentAnswers(room).map((answer) => answer.participantId),
  );
  const now = new Date().toISOString();
  const sampleAnswers: QuizAnswer[] = sampleParticipants
    .filter((participant) => !currentAnswerParticipantIds.has(participant.id))
    .map((participant, index) => {
      const text = sampleTexts[index];
      const accepted = question.acceptedAnswers.some(
        (candidate) => normalizeAnswer(candidate) === normalizeAnswer(text),
      );
      return {
        id: `sample-answer-${question.id}-${participant.id}`,
        participantId: participant.id,
        questionId: question.id,
        mode: "text",
        text,
        submittedAt: now,
        grade: accepted ? "correct" : "incorrect",
        ocrSuggestion: text,
      };
    });

  return {
    ...room,
    participants,
    answers: [...room.answers, ...sampleAnswers],
  };
}

function addFullRoom(room: DemoRoomState): DemoRoomState {
  const question = getCurrentQuestion(room);
  const names = [
    "あおい", "レン", "さくら", "ハルト", "みお", "ソウタ", "ゆい", "リク",
    "ひなた", "カイト", "メイ", "ユウト", "えま", "コウ", "りん", "ナオ",
    "つむぎ", "シュン", "あかり", "レオ", "のあ", "タクミ", "すず", "ユウ",
    "モモ", "ケン", "ミサキ", "ダイキ", "ハナ", "ソラ", "アイ", "トモ",
  ];
  const existingById = new Map(room.participants.map((participant) => [participant.id, participant]));
  const generated = names.map((name, index): Participant => {
    const id = `layout-sample-${index + 1}`;
    return existingById.get(id) ?? {
      id,
      name,
      score: (index % 8) * 10,
      online: true,
      answerStatus: "locked",
    };
  });
  const participants = [...room.participants.filter((participant) => !participant.id.startsWith("layout-sample-"))];
  for (const participant of generated) {
    if (participants.length >= 32) break;
    participants.push({ ...participant, answerStatus: "locked" });
  }

  const existingAnswerParticipantIds = new Set(
    getCurrentAnswers(room).map((answer) => answer.participantId),
  );
  const now = new Date().toISOString();
  const newAnswers = participants
    .filter((participant) => !existingAnswerParticipantIds.has(participant.id))
    .map((participant, index): QuizAnswer => {
      const correct = index % 3 !== 2;
      const text = correct ? question.displayAnswer : ["わからない", "月", "123"][index % 3];
      return {
        id: `layout-answer-${question.id}-${participant.id}`,
        participantId: participant.id,
        questionId: question.id,
        mode: "text",
        text,
        submittedAt: now,
        grade: correct ? "correct" : "incorrect",
        ocrSuggestion: text,
      };
    });

  return {
    ...room,
    participants,
    answers: [...room.answers, ...newAnswers],
  };
}

export function reduceRoom(
  currentRoom: DemoRoomState,
  action: RoomAction,
): DemoRoomState {
  if (action.type === "RESET") {
    return createInitialRoom();
  }

  const room = upgradeRoomState(structuredClone(currentRoom));
  const question = getCurrentQuestion(room);

  switch (action.type) {
    case "JOIN": {
      const existing = room.participants.find(
        (participant) => participant.id === action.participant.id,
      );
      if (existing) {
        existing.name = action.participant.name;
        existing.online = true;
      } else {
        room.participants.push({
          ...action.participant,
          score: 0,
          online: true,
          answerStatus: room.phase === "answering" ? "writing" : "waiting",
        });
      }
      break;
    }
    case "START_QUESTION":
      room.phase = "question";
      room.revealMode = "hidden";
      room.spotlightAnswerId = null;
      room.participants = room.participants.map((participant) =>
        nextParticipantState(participant, "waiting"),
      );
      break;
    case "OPEN_ANSWERING":
      room.phase = "answering";
      room.participants = room.participants.map((participant) =>
        nextParticipantState(participant, "writing"),
      );
      break;
    case "CLOSE_ANSWERING":
      room.phase = "closed";
      break;
    case "SUBMIT_ANSWER": {
      const answerExists = room.answers.some(
        (answer) =>
          answer.questionId === action.answer.questionId &&
          answer.participantId === action.answer.participantId,
      );
      if (!answerExists && room.phase === "answering") {
        room.answers.push(action.answer);
        room.participants = room.participants.map((participant) =>
          participant.id === action.answer.participantId
            ? nextParticipantState(
                participant,
                action.answer.mode === "pass" ? "passed" : "locked",
              )
            : participant,
        );
      }
      break;
    }
    case "SET_GRADE":
      room.answers = room.answers.map((answer) =>
        answer.id === action.answerId
          ? { ...answer, grade: action.grade }
          : answer,
      );
      break;
    case "SET_ALL_GRADES":
      room.answers = room.answers.map((answer) =>
        answer.questionId === question.id
          ? { ...answer, grade: action.grade }
          : answer,
      );
      break;
    case "SET_OCR":
      room.answers = room.answers.map((answer) =>
        answer.id === action.answerId
          ? { ...answer, ocrSuggestion: action.text }
          : answer,
      );
      break;
    case "REVEAL":
      room.phase = "reveal";
      room.revealMode = action.mode;
      room.spotlightAnswerId = action.spotlightAnswerId ?? null;
      break;
    case "SPOTLIGHT":
      room.phase = "reveal";
      room.revealMode = "spotlight";
      room.spotlightAnswerId = action.answerId;
      break;
    case "JUDGE": {
      room.phase = "judged";
      room.revealMode = "all";
      room.spotlightAnswerId = null;
      room.answers = room.answers.map((answer) =>
        answer.questionId === question.id && answer.grade === "pending"
          ? { ...answer, grade: "incorrect" }
          : answer,
      );
      if (!room.scoredQuestionIds.includes(question.id)) {
        const correctParticipantIds = new Set(
          room.answers
            .filter(
              (answer) =>
                answer.questionId === question.id && answer.grade === "correct",
            )
            .map((answer) => answer.participantId),
        );
        room.participants = room.participants.map((participant) => ({
          ...participant,
          score:
            participant.score +
            (correctParticipantIds.has(participant.id) ? question.points : 0),
        }));
        room.scoredQuestionIds.push(question.id);
      }
      break;
    }
    case "NEXT_QUESTION":
      if (room.currentQuestionIndex < room.questions.length - 1) {
        room.currentQuestionIndex += 1;
        room.phase = "question";
        room.revealMode = "hidden";
        room.spotlightAnswerId = null;
        room.participants = room.participants.map((participant) =>
          nextParticipantState(participant, "waiting"),
        );
      } else {
        room.phase = "ranking";
        room.rankingMode = "final";
        room.rankingRevealCount = 0;
        room.rankingShowAll = false;
      }
      break;
    case "SHOW_RANKING":
      room.phase = "ranking";
      room.rankingMode = "final";
      room.rankingRevealCount = 0;
      room.rankingShowAll = false;
      break;
    case "SHOW_INTERIM_RANKING":
      room.phase = "ranking";
      room.rankingMode = "interim";
      room.rankingRevealCount = getAwardCount(room);
      room.rankingShowAll = true;
      break;
    case "RESUME_FROM_INTERIM":
      if (room.rankingMode === "interim") {
        room.phase = "judged";
        room.rankingShowAll = false;
      }
      break;
    case "REVEAL_NEXT_RANK":
      if (room.phase === "ranking" && room.rankingMode === "final") {
        room.rankingRevealCount = Math.min(
          getAwardCount(room),
          room.rankingRevealCount + 1,
        );
      }
      break;
    case "SHOW_FULL_RANKING":
      if (room.phase === "ranking") {
        room.rankingRevealCount = getAwardCount(room);
        room.rankingShowAll = true;
      }
      break;
    case "SET_RANKING_MESSAGE":
      room.rankingMessage = action.message.slice(0, 300);
      break;
    case "SET_BRAND_LABEL":
      room.brandLabel = action.label.trim().slice(0, 40);
      break;
    case "SET_STAGE_AUDIO_ENABLED":
      room.stageAudioEnabled = action.enabled;
      break;
    case "ADD_QUESTION":
      room.questions.push(action.question);
      break;
    case "SEED_SAMPLE_ANSWERS":
      Object.assign(room, addSampleAnswers(room));
      break;
    case "SEED_FULL_ROOM":
      Object.assign(room, addFullRoom(room));
      break;
  }

  return withMeta(room);
}
