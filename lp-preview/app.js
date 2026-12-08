'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const sampleAnswers = [
  { name: 'みさき', text: '富士山', correct: true },
  { name: 'タクミ', text: 'ふじさん', correct: true },
  { name: 'ユウ', text: 'エベレスト', correct: false },
  { name: 'あかり', text: 'フジ山', correct: true },
  { name: 'レン', text: '高尾山', correct: false },
  { name: 'はるか', text: 'ふじ山', correct: true },
  { name: 'ケン', text: '富士山', correct: true },
  { name: 'りん', text: 'わかりません', correct: false },
  { name: 'ひなた', text: '富士山', correct: true },
  { name: 'なお', text: 'ふじさん', correct: true },
  { name: 'ソラ', text: '大山', correct: false },
  { name: 'めい', text: '富士山', correct: true },
].map((answer, index) => ({ ...answer, image: `assets/answer-${String(index + 1).padStart(2, '0')}.png` }));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function handwrittenImage(answer) {
  const img = document.createElement('img');
  img.src = answer.image;
  img.alt = answer.text;
  img.width = 300;
  img.height = 150;
  return img;
}
$('.writing-thumb .handwriting').replaceChildren(handwrittenImage(sampleAnswers[0]));

function celebrate(element, amount = 70) {
  if (reducedMotion.matches || typeof window.confetti !== 'function') return;
  const rect = element.getBoundingClientRect();
  const dialog = element.closest('dialog');
  let render = window.confetti;
  if (dialog) {
    let effects = dialog.querySelector('.dialog-effects');
    if (!effects) {
      effects = document.createElement('canvas'); effects.className = 'dialog-effects'; effects.setAttribute('aria-hidden','true'); dialog.append(effects);
      effects.renderConfetti = window.confetti.create(effects, { resize: true });
    }
    render = effects.renderConfetti;
  }
  render({ particleCount: amount, spread: 75, startVelocity: 26, origin: { x: dialog ? .5 : (rect.left + rect.width / 2) / innerWidth, y: dialog ? .4 : Math.max(.1, Math.min(.9, (rect.top + rect.height / 2) / innerHeight)) }, colors: ['#facc15', '#d92735', '#2563eb', '#ffffff'], disableForReducedMotion: true, zIndex: 1000 });
}

// Compact native answer boards, keeping pre-judgment panels entirely white.
$$('[data-board]').forEach(board => {
  sampleAnswers.slice(0, 9).forEach(answer => {
    const panel = document.createElement('span');
    panel.append(handwrittenImage(answer));
    if (board.dataset.board === 'judged') panel.classList.add(answer.correct ? 'correct' : 'incorrect');
    board.append(panel);
  });
});

const spotlight = $('#spotlight-dialog');
function showSpotlight(answer) {
  $('#spotlight-answer').replaceChildren(handwrittenImage(answer));
  $('#spotlight-name').textContent = `${answer.name}さんの回答`;
  spotlight.showModal();
}
$('#spotlight-close').addEventListener('click', () => spotlight.close());
spotlight.addEventListener('click', event => { if (event.target === spotlight) spotlight.close(); });

const featureBoard = $('#feature-board');
sampleAnswers.forEach((answer, index) => {
  const panel = document.createElement('button');
  panel.type = 'button';
  panel.className = 'answer-cell';
  panel.setAttribute('aria-label', `${answer.name}さんの回答「${answer.text}」をピックアップ`);
  const text = handwrittenImage(answer);
  const name = document.createElement('small');
  name.textContent = answer.name;
  panel.append(text, name);
  panel.addEventListener('click', () => showSpotlight(sampleAnswers[index]));
  featureBoard.append(panel);
});
let boardJudged = false;
$('#reveal-board').addEventListener('click', () => {
  boardJudged = !boardJudged;
  $$('.answer-cell', featureBoard).forEach((panel, index) => {
    panel.classList.toggle('correct', boardJudged && sampleAnswers[index].correct);
    panel.classList.toggle('incorrect', boardJudged && !sampleAnswers[index].correct);
  });
  $('#board-caption').textContent = boardJudged ? '正解は富士山！ 正解は赤、不正解は青。' : '回答がそろったら、一斉オープン。';
  $('#reveal-board').firstChild.textContent = boardJudged ? 'もう一度見る' : '正解を発表';
  if (boardJudged) celebrate(featureBoard, 55);
});

// An interactive host preview, grounded in the existing host screen.
const hostAnswers = sampleAnswers.slice(0, 4).map(answer => ({ ...answer, grade: null }));
const hostList = $('#host-answer-list');
hostAnswers.forEach((answer, index) => {
  const row = document.createElement('div');
  row.className = 'host-answer-row';
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio'; radio.name = 'host-answer'; radio.value = String(index); radio.checked = index === 0;
  radio.setAttribute('aria-label', `${answer.name}さんの回答を選択`);
  const content = document.createElement('span');
  content.className = 'host-ink';
  content.append(handwrittenImage(answer));
  const name = document.createElement('small'); name.textContent = answer.name;
  label.append(radio, content, name);
  const grades = document.createElement('div'); grades.className = 'row-grades';
  ['correct', 'incorrect'].forEach(grade => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = grade; button.dataset.grade = grade;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${answer.name}さんを${grade === 'correct' ? '正解' : '不正解'}にする`);
    button.textContent = grade === 'correct' ? '正解' : '不正解';
    button.addEventListener('click', () => {
      answer.grade = grade; updateHostGrades();
      $('#host-feedback').textContent = `${answer.name}さんの判定を「${grade === 'correct' ? '正解' : '不正解'}」に変更しました。`;
    });
    grades.append(button);
  });
  row.append(label, grades); hostList.append(row);
});
function updateHostGrades() {
  $$('.host-answer-row', hostList).forEach((row, index) => {
    $$('[data-grade]', row).forEach(button => button.setAttribute('aria-pressed', String(hostAnswers[index].grade === button.dataset.grade)));
  });
}
$$('[data-grade-all]').forEach(button => button.addEventListener('click', () => {
  hostAnswers.forEach(answer => { answer.grade = button.dataset.gradeAll; });
  updateHostGrades();
  $('#host-feedback').textContent = `全員を「${button.dataset.gradeAll === 'correct' ? '正解' : '不正解'}」にしました。個別に修正できます。`;
}));
$('#host-spotlight').addEventListener('click', () => {
  const selected = $('input[name="host-answer"]:checked');
  showSpotlight(hostAnswers[Number(selected?.value ?? 0)]);
});

let awardIndex = 0;
const awardPlaces = [{ place: 3, name: 'ユウさん', score: 10 }, { place: 2, name: 'タクミさん', score: 20 }, { place: 1, name: 'みさきさん', score: 30 }];
$('#award-next').addEventListener('click', () => {
  awardIndex = (awardIndex + 1) % awardPlaces.length;
  const next = awardPlaces[awardIndex];
  $('#award-place').textContent = String(next.place);
  $('#award-name').textContent = next.name;
  $('#award-score').replaceChildren(document.createTextNode(`${next.score} `));
  const pointLabel = document.createElement('small'); pointLabel.textContent = 'pt'; $('#award-score').append(pointLabel);
  $('#award-next').firstChild.textContent = next.place === 1 ? '3位からもう一度' : '次の順位を発表';
  if (next.place === 1) celebrate($('#award-preview'), 100);
});

const menu = $('.menu-toggle');
const navigation = $('#main-nav');
function closeMenu() { navigation.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'メニューを開く'); }
menu.addEventListener('click', () => {
  const isOpen = navigation.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(isOpen));
  menu.setAttribute('aria-label', isOpen ? 'メニューを閉じる' : 'メニューを開く');
});
$$('a', navigation).forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

// This single-person demo has no backend or persistent storage.
const demo = $('#demo-dialog');
const canvas = $('#demo-canvas');
const context = canvas.getContext('2d');
let inputMode = 'draw';
let drawingPointer = null;
let inkDrawn = false;
let answerImage = null;
let answerText = '';
let returnFocus = null;

function setDemoStep(step) {
  $('#demo-stage-answer').hidden = step !== 1;
  $('#demo-stage-reveal').hidden = ![2, 3].includes(step);
  $('#demo-stage-ranking').hidden = step !== 4;
  $$('[data-demo-step]').forEach(label => label.classList.toggle('active', Number(label.dataset.demoStep) <= step));
  if (step > 1) {
    const target = step === 2 ? $('#demo-judge') : step === 3 ? $('#demo-ranking') : $('#demo-restart');
    target.focus({ preventScroll: true });
  }
  demo.scrollTop = 0;
}
function resetDemo() {
  setDemoStep(1); inkDrawn = false; drawingPointer = null; answerImage = null; answerText = '';
  context.clearRect(0, 0, canvas.width, canvas.height);
  $('#demo-text').value = ''; $('#demo-answer-error').textContent = '';
  $('#demo-answer-wall').replaceChildren();
  $('#demo-judge').hidden = false; $('#demo-ranking').hidden = true;
  $('#demo-explanation').textContent = '採点前は全員のパネルが白。次は司会者の「正解発表」です。';
  $('#demo-result-label').textContent = 'みんなの回答を公開！';
  document.querySelector('#own-grade-controls')?.remove();
}
function openDemo() {
  if (demo.open) return;
  closeMenu(); returnFocus = document.activeElement; resetDemo();
  demo.showModal(); document.body.classList.add('modal-open');
  $('#demo-close').focus();
}
$$('[data-open-demo]').forEach(button => button.addEventListener('click', openDemo));
$('#demo-close').addEventListener('click', () => demo.close());
demo.addEventListener('click', event => { if (event.target === demo) demo.close(); });
demo.addEventListener('close', () => { document.body.classList.remove('modal-open'); returnFocus?.focus?.({ preventScroll: true }); });
function setInputMode(mode) {
  inputMode = mode;
  $('#draw-mode').setAttribute('aria-pressed', String(mode === 'draw'));
  $('#text-mode').setAttribute('aria-pressed', String(mode === 'text'));
  $('#draw-panel').hidden = mode !== 'draw';
  $('#text-panel').hidden = mode !== 'text';
  $('#demo-answer-error').textContent = '';
  if (mode === 'text') $('#demo-text').focus();
}
$('#draw-mode').addEventListener('click', () => setInputMode('draw'));
$('#text-mode').addEventListener('click', () => setInputMode('text'));
function point(event) {
  const rect = canvas.getBoundingClientRect();
  return [(event.clientX - rect.left) * canvas.width / rect.width, (event.clientY - rect.top) * canvas.height / rect.height];
}
canvas.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  if (drawingPointer !== null) return;
  if (!inkDrawn) {
    const rect = canvas.getBoundingClientRect();
    canvas.width = 900;
    canvas.height = Math.round(900 * rect.height / rect.width);
  }
  drawingPointer = event.pointerId; canvas.setPointerCapture(event.pointerId);
  const [x, y] = point(event);
  context.strokeStyle = '#101827'; context.fillStyle = '#101827'; context.lineCap = 'round'; context.lineJoin = 'round'; context.lineWidth = Number($('#pen-width').value);
  context.beginPath(); context.arc(x, y, context.lineWidth / 2, 0, Math.PI * 2); context.fill();
  context.beginPath(); context.moveTo(x, y); inkDrawn = true;
  $('#demo-answer-error').textContent = '';
});
canvas.addEventListener('pointermove', event => {
  if (drawingPointer !== event.pointerId) return;
  event.preventDefault();
  const samples = event.getCoalescedEvents?.();
  for (const sample of (samples?.length ? samples : [event])) { const [x, y] = point(sample); context.lineTo(x, y); context.stroke(); }
});
function finishStroke(event) { if (drawingPointer === event.pointerId) { drawingPointer = null; context.closePath(); } }
canvas.addEventListener('pointerup', finishStroke); canvas.addEventListener('pointercancel', finishStroke); canvas.addEventListener('lostpointercapture', finishStroke);
$('#canvas-clear').addEventListener('click', () => { context.clearRect(0, 0, canvas.width, canvas.height); inkDrawn = false; });

function makeDemoCard(answer, isOwn = false) {
  const card = document.createElement('div'); card.className = 'demo-answer-card';
  card.dataset.correct = String(answer.correct); card.dataset.own = String(isOwn);
  if (isOwn && answerImage) {
    const img = document.createElement('img'); img.src = answerImage; img.alt = 'あなたが手書きした答え'; card.append(img);
  } else if (answer.image) {
    card.append(handwrittenImage(answer));
  } else { const text = document.createElement('strong'); text.textContent = answer.text; card.append(text); }
  const name = document.createElement('small'); name.textContent = answer.name; card.append(name); return card;
}
$('#demo-submit').addEventListener('click', () => {
  answerText = $('#demo-text').value.trim();
  if ((inputMode === 'draw' && !inkDrawn) || (inputMode === 'text' && !answerText)) {
    $('#demo-answer-error').textContent = '答えを書いてから、提出してください。'; return;
  }
  answerImage = inputMode === 'draw' ? canvas.toDataURL('image/png') : null;
  const wall = $('#demo-answer-wall'); wall.replaceChildren();
  wall.append(makeDemoCard({ name: 'あなた', text: answerText, correct: false }, true));
  sampleAnswers.slice(0, 5).forEach(answer => wall.append(makeDemoCard(answer)));
  setDemoStep(2);
});
$('#demo-judge').addEventListener('click', () => {
  $$('.demo-answer-card').forEach(card => {
    if (card.dataset.own === 'true') {
      if (inputMode === 'text') {
        const normalized = answerText.normalize('NFKC').replace(/\s/g, '').toLowerCase();
        card.classList.add(['富士山','ふじさん','フジサン','ふじ山','フジ山'].includes(normalized) ? 'correct' : 'incorrect');
      }
      return;
    }
    card.classList.add(card.dataset.correct === 'true' ? 'correct' : 'incorrect');
  });
  $('#demo-result-label').textContent = '正解は、富士山！';
  $('#demo-explanation').textContent = inputMode === 'text' ? '正解は赤、不正解は青。体験デモの文字回答は「富士山」の表記で判定しています。本番の最終採点は司会者が行います。' : '正解は赤、不正解は青。あなたの手書き回答も、下のボタンで採点してみてください。';
  if (inputMode === 'draw') {
    const controls = document.createElement('div'); controls.id = 'own-grade-controls'; controls.className = 'own-grade-controls';
    controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', 'あなたの手書き回答の採点');
    for (const grade of ['correct','incorrect']) {
      const button = document.createElement('button'); button.textContent = grade === 'correct' ? '自分の回答を正解にする' : '自分の回答を不正解にする';
      button.className = grade; button.setAttribute('aria-pressed','false');
      button.addEventListener('click', () => {
        const own = $('.demo-answer-card[data-own="true"]'); own.classList.remove('correct','incorrect'); own.classList.add(grade);
        $$('button',controls).forEach(b=>b.setAttribute('aria-pressed', String(b===button)));
        if (grade === 'correct') celebrate(own,45);
      }); controls.append(button);
    }
    $('#demo-explanation').after(controls);
  }
  $('#demo-judge').hidden = true; $('#demo-ranking').hidden = false;
  setDemoStep(3); celebrate($('#demo-answer-wall'), 80);
});
$('#demo-ranking').addEventListener('click', () => { setDemoStep(4); celebrate($('.demo-podium'), 90); });
$('#demo-restart').addEventListener('click', () => { resetDemo(); $('#draw-mode').focus(); });
if (location.hash === '#demo') openDemo();
window.addEventListener('hashchange', () => { if (location.hash === '#demo') openDemo(); });

// Celebrate the closing call-to-action while it is on screen, respecting reduced motion.
if (!reducedMotion.matches && typeof window.confetti === 'function' && 'IntersectionObserver' in window) {
  const closing = $('.final-cta');
  const effects = document.createElement('canvas'); effects.className = 'closing-effects'; effects.setAttribute('aria-hidden','true'); closing.prepend(effects);
  const renderClosing = window.confetti.create(effects, { resize: true });
  let timer = null;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (timer) { clearInterval(timer); timer = null; }
      if (!entry.isIntersecting) continue;
      let count = 0;
      timer = setInterval(() => {
        if (document.hidden) return;
        renderClosing({ particleCount: 5, startVelocity: 7, gravity: .3, ticks: 180, spread: 95, origin: {x:Math.random(),y:-.05}, colors:['#facc15','#d92735','#2563eb','#ffffff'], disableForReducedMotion:true });
        if (++count >= 24) { clearInterval(timer); timer = null; }
      }, 650);
    }
  }, { threshold: .3 });
  observer.observe(closing);
}
