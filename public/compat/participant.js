(function () {
  "use strict";

  const PARTICIPANT_ID_KEY = "panel-q-participant-id";
  const PARTICIPANT_NAME_KEY = "panel-q-participant-name";
  const MAX_ANSWER_LENGTH = 80;
  const app = document.getElementById("app");

  let room = null;
  let participantId = readStorage(PARTICIPANT_ID_KEY);
  let nickname = readStorage(PARTICIPANT_NAME_KEY);
  let answerText = "";
  let activeDraftKey = "";
  let connectionStatus = "connecting";
  let connectionTimedOut = false;
  let editingName = false;
  let joining = false;
  let actionError = "";

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key) || "";
    } catch {
      return "";
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // The current session can continue even when private storage is unavailable.
    }
  }

  function removeStorage(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage cleanup failures.
    }
  }

  function escapeHtml(value) {
    const characters = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#039;",
    };
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return characters[character];
    });
  }

  function createId() {
    return "compat-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function getBrandLabel() {
    const label = room && typeof room.brandLabel === "string" ? room.brandLabel.trim() : "";
    return label || "PANEL Q";
  }

  function getQuestion() {
    if (!room || !Array.isArray(room.questions) || room.questions.length === 0) return null;
    return room.questions[room.currentQuestionIndex] || room.questions[0];
  }

  function getParticipant() {
    if (!room || !Array.isArray(room.participants)) return null;
    return room.participants.find(function (participant) {
      return participant.id === participantId;
    }) || null;
  }

  function getCurrentAnswer() {
    const question = getQuestion();
    if (!room || !question || !Array.isArray(room.answers)) return null;
    return room.answers.find(function (answer) {
      return answer.participantId === participantId && answer.questionId === question.id;
    }) || null;
  }

  function getDraftKey() {
    const question = getQuestion();
    if (!room || !participantId || !question) return "";
    return "panel-q-compat-draft:" + room.id + ":" + participantId + ":" + question.id;
  }

  function syncDraft() {
    const nextDraftKey = getDraftKey();
    const currentAnswer = getCurrentAnswer();
    if (nextDraftKey === activeDraftKey) {
      if (currentAnswer && activeDraftKey) removeStorage(activeDraftKey);
      return;
    }

    activeDraftKey = nextDraftKey;
    if (!activeDraftKey || currentAnswer) {
      answerText = "";
      if (currentAnswer && activeDraftKey) removeStorage(activeDraftKey);
      return;
    }
    answerText = readStorage(activeDraftKey).slice(0, MAX_ANSWER_LENGTH);
  }

  function getRenderSignature(targetRoom) {
    if (!targetRoom) return "";
    const question = Array.isArray(targetRoom.questions)
      ? targetRoom.questions[targetRoom.currentQuestionIndex] || targetRoom.questions[0]
      : null;
    const participant = Array.isArray(targetRoom.participants)
      ? targetRoom.participants.find(function (item) { return item.id === participantId; })
      : null;
    const answer = question && Array.isArray(targetRoom.answers)
      ? targetRoom.answers.find(function (item) {
        return item.participantId === participantId && item.questionId === question.id;
      })
      : null;
    const rankingState = targetRoom.phase === "ranking" && Array.isArray(targetRoom.participants)
      ? targetRoom.participants.map(function (item) {
        return [item.id, item.name, item.score];
      })
      : [];

    return JSON.stringify({
      phase: targetRoom.phase,
      brandLabel: targetRoom.brandLabel,
      code: targetRoom.code,
      currentQuestionIndex: targetRoom.currentQuestionIndex,
      question: question ? [question.id, question.prompt, question.displayAnswer, question.points] : null,
      participant: participant ? [participant.id, participant.name, participant.score] : null,
      answer: answer ? [answer.id, answer.mode, answer.text, answer.grade] : null,
      rankingMode: targetRoom.rankingMode,
      rankingRevealCount: targetRoom.rankingRevealCount,
      rankingShowAll: targetRoom.rankingShowAll,
      rankingMessage: targetRoom.rankingMessage,
      rankingState: rankingState,
    });
  }

  function setConnectionStatus(status) {
    connectionStatus = status;
    const chip = document.getElementById("sync-chip");
    if (!chip) return;
    chip.className = "sync-chip " + status;
    chip.textContent = status === "connected" ? "共有同期中" : "再接続中";
  }

  function acceptRoom(nextRoom) {
    if (!nextRoom || typeof nextRoom !== "object" || !Array.isArray(nextRoom.questions)) return;
    if (
      room
      && typeof room.stateVersion === "number"
      && typeof nextRoom.stateVersion === "number"
      && nextRoom.stateVersion < room.stateVersion
    ) return;

    const previousSignature = getRenderSignature(room);
    room = nextRoom;
    connectionTimedOut = false;
    setConnectionStatus("connected");
    syncDraft();
    const nextSignature = getRenderSignature(room);
    if (previousSignature !== nextSignature || !document.getElementById("sync-chip")) render();
    ensureJoined();
  }

  function postAction(action) {
    actionError = "";
    return window.fetch("/api/demo-room", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: action }),
    }).then(function (response) {
      if (!response.ok) throw new Error("回答を送信できませんでした");
      return response.json();
    }).then(function (nextRoom) {
      acceptRoom(nextRoom);
      return nextRoom;
    }).catch(function (error) {
      actionError = error && error.message ? error.message : "通信に失敗しました";
      render();
      throw error;
    });
  }

  function ensureJoined() {
    if (!room || !participantId || !nickname || joining || getParticipant()) return;
    joining = true;
    postAction({
      type: "JOIN",
      participant: { id: participantId, name: nickname },
    }).catch(function () {
      // The error is already shown by postAction. Polling will allow another attempt.
    }).then(function () {
      joining = false;
    });
  }

  function pollRoom() {
    window.fetch("/api/demo-room", {
      cache: "no-store",
      headers: { accept: "application/json" },
    }).then(function (response) {
      if (!response.ok) throw new Error("Room unavailable");
      return response.json();
    }).then(function (nextRoom) {
      acceptRoom(nextRoom);
    }).catch(function () {
      setConnectionStatus("retrying");
      if (!room && connectionTimedOut) render();
    });
  }

  function connectStream() {
    if (!("EventSource" in window)) {
      setConnectionStatus("retrying");
      return;
    }
    const eventSource = new window.EventSource("/api/demo-room/stream");
    eventSource.onopen = function () {
      setConnectionStatus("connected");
    };
    eventSource.onmessage = function (event) {
      try {
        acceptRoom(JSON.parse(event.data));
      } catch {
        setConnectionStatus("retrying");
      }
    };
    eventSource.onerror = function () {
      setConnectionStatus("retrying");
    };
  }

  function renderHeader() {
    const statusText = connectionStatus === "connected" ? "共有同期中" : "再接続中";
    return '<header class="compat-header">'
      + '<div class="compat-header-left">'
      + '<span class="compat-brand">' + escapeHtml(getBrandLabel()) + '<i>.</i></span>'
      + '<span class="room-code">' + escapeHtml(room.code || "") + '</span>'
      + '</div>'
      + '<div class="compat-header-right">'
      + '<span class="compat-chip">文字入力専用</span>'
      + '<span class="sync-chip ' + escapeHtml(connectionStatus) + '" id="sync-chip">' + statusText + '</span>'
      + '<button class="name-button" id="edit-name" type="button">名前変更</button>'
      + '</div>'
      + '</header>';
  }

  function renderQuestion() {
    const question = getQuestion();
    const finalRanking = room.phase === "ranking" && room.rankingMode === "final";
    if (finalRanking) {
      return '<section class="question-panel">'
        + '<p class="eyebrow">QUIZ COMPLETE</p>'
        + '<h1>最終ランキングは…</h1>'
        + '</section>';
    }
    if (!question) return "";
    return '<section class="question-panel">'
      + '<div class="question-meta">'
      + '<p class="eyebrow">QUESTION ' + (room.currentQuestionIndex + 1) + '</p>'
      + '<span class="point-chip">' + escapeHtml(question.points) + ' POINTS</span>'
      + '</div>'
      + '<h1>' + escapeHtml(question.prompt) + '</h1>'
      + '</section>';
  }

  function renderWaiting(description) {
    return '<section class="content-card waiting-card">'
      + '<span class="waiting-dot" aria-hidden="true"></span>'
      + '<p class="eyebrow">PLEASE WAIT</p>'
      + '<h2>' + escapeHtml(description) + '</h2>'
      + '<p>' + escapeHtml(nickname) + 'さんは参加済みです。この画面のままお待ちください。</p>'
      + '</section>';
  }

  function renderAnswerForm() {
    const error = actionError ? '<p class="form-error" id="action-error">' + escapeHtml(actionError) + '</p>' : "";
    return '<section class="content-card">'
      + '<div class="text-only-banner">互換版では文字入力で回答します。手書き回答は利用できません。</div>'
      + error
      + '<label class="answer-label" for="text-answer">回答を入力してください</label>'
      + '<textarea class="answer-textarea" id="text-answer" maxlength="' + MAX_ANSWER_LENGTH + '" rows="5" placeholder="答えを入力してください">' + escapeHtml(answerText) + '</textarea>'
      + '<p class="answer-counter"><span id="answer-count">' + answerText.length + '</span> / ' + MAX_ANSWER_LENGTH + '</p>'
      + '<div class="answer-actions">'
      + '<button class="submit-button" id="submit-answer" type="button"' + (answerText.trim() ? "" : " disabled") + '>回答を提出する</button>'
      + '<button class="pass-button" id="pass-answer" type="button">パス</button>'
      + '</div>'
      + '</section>';
  }

  function renderSubmitted(answer) {
    let answerValue = answer && answer.mode === "text" ? answer.text || "" : "";
    if (answer && answer.mode === "pass") answerValue = "PASS";
    if (answer && answer.mode === "handwriting") answerValue = "手書き回答（提出済み）";
    return '<section class="content-card waiting-card">'
      + '<span class="check-icon" aria-hidden="true">✓</span>'
      + '<p class="eyebrow">ANSWER SUBMITTED</p>'
      + '<h2>回答を提出しました</h2>'
      + '<div class="submitted-answer">' + escapeHtml(answerValue) + '</div>'
      + '<p>ほかの参加者と正解発表を待っています。</p>'
      + '</section>';
  }

  function renderResult(answer) {
    const question = getQuestion();
    const participant = getParticipant();
    const correct = answer.grade === "correct";
    const answerCopy = question && question.displayAnswer
      ? "正解：" + question.displayAnswer
      : "司会者が回答を見て判定しました";
    return '<section class="content-card result-card ' + (correct ? "correct" : "incorrect") + '">'
      + '<p class="eyebrow">RESULT</p>'
      + '<h2>' + (correct ? "正解！" : "不正解") + '</h2>'
      + '<p>' + escapeHtml(answerCopy) + '</p>'
      + '<strong class="score-gain">+' + (correct && question ? question.points : 0) + ' pt</strong>'
      + '<p>累計 ' + escapeHtml(participant ? participant.score : 0) + ' pt</p>'
      + '</section>';
  }

  function renderRanking() {
    const participants = Array.isArray(room.participants) ? room.participants.slice() : [];
    participants.sort(function (a, b) { return b.score - a.score; });
    const rank = participants.findIndex(function (item) { return item.id === participantId; }) + 1;
    const participant = getParticipant();
    const awardCount = Math.min(participants.length, participants.length > 12 ? 5 : 3);
    const revealedFrom = Math.max(1, awardCount - (room.rankingRevealCount || 0) + 1);
    const rankIsVisible = room.rankingMode === "interim"
      || room.rankingShowAll
      || (rank > 0 && rank <= awardCount && rank >= revealedFrom);
    const finalMessage = String(room.rankingMessage || "").split("{count}").join(String(awardCount));
    const message = room.rankingMode === "final" && room.rankingShowAll && finalMessage
      ? '<p class="ranking-message">' + escapeHtml(finalMessage) + '</p>'
      : "";
    const description = room.rankingMode === "interim"
      ? "現在 " + (participant ? participant.score : 0) + "ポイント"
      : rankIsVisible
        ? "合計 " + (participant ? participant.score : 0) + "ポイント"
        : "演出画面にご注目ください";
    return '<section class="content-card ranking-card">'
      + '<p class="eyebrow">' + (room.rankingMode === "interim" ? "CURRENT RANKING" : "FINAL RANKING") + '</p>'
      + '<strong class="rank-number">' + (rankIsVisible && rank > 0 ? rank + "位" : "発表中…") + '</strong>'
      + '<h2>' + escapeHtml(nickname) + '</h2>'
      + '<p>' + escapeHtml(description) + '</p>'
      + message
      + '</section>';
  }

  function renderBody() {
    const answer = getCurrentAnswer();
    if (room.phase === "lobby") return renderWaiting("司会者が問題を準備しています");
    if (room.phase === "question") return renderWaiting("まもなく回答受付が始まります");
    if (room.phase === "answering") return answer ? renderSubmitted(answer) : renderAnswerForm();
    if (room.phase === "judged" && answer) return renderResult(answer);
    if (room.phase === "ranking") return renderRanking();
    if (answer) return renderSubmitted(answer);
    return renderWaiting("この問題の受付は終了しました");
  }

  function renderNameForm() {
    const currentName = editingName ? nickname : "";
    const error = actionError ? '<p class="form-error">' + escapeHtml(actionError) + '</p>' : "";
    const cancel = editingName
      ? '<button class="secondary-button" id="cancel-name" type="button">キャンセル</button>'
      : "";
    app.innerHTML = '<main class="compat-page compat-dark compat-center">'
      + '<div class="join-shell">'
      + '<span class="compat-brand join-brand">' + escapeHtml(getBrandLabel()) + '<i>.</i></span>'
      + '<section class="join-card">'
      + '<p class="eyebrow">ROOM ' + escapeHtml(room ? room.code : "") + '</p>'
      + '<h1>' + (editingName ? "表示名を変更" : "ニックネームを<br>教えてください") + '</h1>'
      + '<p>ログイン不要。この端末からゲームに復帰できます。</p>'
      + '<div class="text-only-banner">文字入力専用の互換版です。手書き回答は利用できません。</div>'
      + error
      + '<form id="name-form">'
      + '<label class="answer-label" for="nickname">ニックネーム</label>'
      + '<input class="name-input" id="nickname" maxlength="20" autocomplete="nickname" placeholder="例：ユウ" value="' + escapeHtml(currentName) + '">'
      + '<button class="join-button" id="join-button" type="submit"' + (currentName.trim() ? "" : " disabled") + '>' + (editingName ? "変更する" : "この名前で参加する") + '</button>'
      + cancel
      + '</form>'
      + '</section>'
      + '</div>'
      + '</main>';

    const input = document.getElementById("nickname");
    const joinButton = document.getElementById("join-button");
    input.addEventListener("input", function () {
      joinButton.disabled = !input.value.trim();
    });
    document.getElementById("name-form").addEventListener("submit", function (event) {
      event.preventDefault();
      const name = input.value.trim().slice(0, 20);
      if (!name) return;
      const id = participantId || createId();
      participantId = id;
      nickname = name;
      editingName = false;
      joining = true;
      writeStorage(PARTICIPANT_ID_KEY, id);
      writeStorage(PARTICIPANT_NAME_KEY, name);
      render();
      postAction({ type: "JOIN", participant: { id: id, name: name } }).catch(function () {
        // postAction displays the failure.
      }).then(function () {
        joining = false;
      });
    });
    if (editingName) {
      document.getElementById("cancel-name").addEventListener("click", function () {
        editingName = false;
        actionError = "";
        render();
      });
    }
  }

  function bindMainEvents() {
    const editNameButton = document.getElementById("edit-name");
    if (editNameButton) {
      editNameButton.addEventListener("click", function () {
        editingName = true;
        actionError = "";
        render();
      });
    }

    const textarea = document.getElementById("text-answer");
    const submitButton = document.getElementById("submit-answer");
    if (textarea && submitButton) {
      textarea.addEventListener("input", function () {
        answerText = textarea.value.slice(0, MAX_ANSWER_LENGTH);
        if (textarea.value !== answerText) textarea.value = answerText;
        document.getElementById("answer-count").textContent = String(answerText.length);
        submitButton.disabled = !answerText.trim();
        if (activeDraftKey) writeStorage(activeDraftKey, answerText);
      });
      submitButton.addEventListener("click", function () {
        const value = answerText.trim();
        const question = getQuestion();
        if (!value || !question || getCurrentAnswer()) return;
        if (!window.confirm("この回答を提出しますか？\n提出後は変更できません。")) return;
        submitButton.disabled = true;
        submitButton.textContent = "提出中…";
        postAction({
          type: "SUBMIT_ANSWER",
          answer: {
            id: createId(),
            participantId: participantId,
            questionId: question.id,
            mode: "text",
            text: value,
            submittedAt: new Date().toISOString(),
            grade: "pending",
            ocrSuggestion: value,
          },
        }).then(function () {
          if (activeDraftKey) removeStorage(activeDraftKey);
          if (navigator.vibrate) navigator.vibrate(60);
        }).catch(function () {
          submitButton.disabled = false;
          submitButton.textContent = "回答を提出する";
        });
      });
    }

    const passButton = document.getElementById("pass-answer");
    if (passButton) {
      passButton.addEventListener("click", function () {
        const question = getQuestion();
        if (!question || getCurrentAnswer()) return;
        if (!window.confirm("この問題をパスしますか？\nパスは不正解として扱われます。")) return;
        passButton.disabled = true;
        postAction({
          type: "SUBMIT_ANSWER",
          answer: {
            id: createId(),
            participantId: participantId,
            questionId: question.id,
            mode: "pass",
            submittedAt: new Date().toISOString(),
            grade: "incorrect",
          },
        }).then(function () {
          if (activeDraftKey) removeStorage(activeDraftKey);
          if (navigator.vibrate) navigator.vibrate(60);
        }).catch(function () {
          passButton.disabled = false;
        });
      });
    }
  }

  function renderConnectionFailure() {
    app.innerHTML = '<main class="compat-page compat-dark compat-center">'
      + '<section class="join-card connection-card">'
      + '<span class="compat-brand">PANEL Q<i>.</i></span>'
      + '<h1>ルームに接続できません</h1>'
      + '<p>Wi-Fi接続を確認して、もう一度お試しください。</p>'
      + '<button class="secondary-button" id="retry-connection" type="button">再接続する</button>'
      + '</section>'
      + '</main>';
    document.getElementById("retry-connection").addEventListener("click", function () {
      connectionTimedOut = false;
      window.location.reload();
    });
  }

  function render() {
    if (!room) {
      if (connectionTimedOut) renderConnectionFailure();
      return;
    }
    if (!participantId || !nickname || editingName) {
      renderNameForm();
      return;
    }
    app.innerHTML = '<main class="compat-page">'
      + renderHeader()
      + renderQuestion()
      + renderBody()
      + '</main>';
    bindMainEvents();
  }

  connectStream();
  pollRoom();
  window.setInterval(pollRoom, 4000);
  window.addEventListener("online", pollRoom);
  window.setTimeout(function () {
    if (!room) {
      connectionTimedOut = true;
      render();
    }
  }, 8000);
}());
