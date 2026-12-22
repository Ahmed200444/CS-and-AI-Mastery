// Quiz block: per-question check, feedback with explanation, running score, persisted answers.
import { el, inline } from './dom.js';

let uid = 0;

function savedPicks(block, key, store) {
  const saved = store.getQuiz(key);
  const n = block.questions.length;
  return Array.from({ length: n }, (_, i) => (saved && Number.isInteger(saved.picked[i]) ? saved.picked[i] : null));
}

const countCorrect = (block, picks) => picks.filter((p, i) => p !== null && p === block.questions[i].answer).length;
const countAnswered = (picks) => picks.filter((p) => p !== null).length;

function scoreText(block, picks) {
  const answered = countAnswered(picks);
  const total = block.questions.length;
  if (answered === 0) return `${total} questions. Choose an answer, then press Check.`;
  if (answered < total) return `Answered ${answered} of ${total}. Correct so far: ${countCorrect(block, picks)}.`;
  return `Score: ${countCorrect(block, picks)} of ${total} correct.`;
}

function feedbackNode(q, picked) {
  const right = picked === q.answer;
  const verdict = right ? 'Correct.' : `Not quite. The answer is: ${q.choices[q.answer]}`;
  return el('div', { class: `feedback ${right ? 'is-good' : 'is-bad'}` },
    el('p', { class: 'feedback-verdict' }, el('span', { class: 'feedback-mark', 'aria-hidden': 'true', text: right ? '✓' : '✗' }), ' ', verdict),
    q.explain ? el('p', { class: 'feedback-explain' }, inline(q.explain)) : null);
}

function choiceNode(q, qi, ci, name, picked) {
  const id = `${name}-${ci}`;
  const checked = picked !== null;
  const input = el('input', { type: 'radio', name, id, value: String(ci), checked: checked && picked === ci, disabled: checked });
  const mark = checked && ci === q.answer ? el('span', { class: 'choice-mark', text: ' (correct answer)' }) : null;
  const cls = ['choice', checked && ci === q.answer ? 'is-answer' : '', checked && picked === ci && ci !== q.answer ? 'is-wrong' : ''].join(' ').trim();
  return el('label', { class: cls, for: id }, input, el('span', {}, inline(q.choices[ci]), mark));
}

function questionNode(q, qi, ctx) {
  const { picks, onCheck } = ctx;
  const name = `quiz${ctx.uid}-q${qi}`;
  const picked = picks[qi];
  const choices = q.choices.map((_, ci) => choiceNode(q, qi, ci, name, picked));
  const button = el('button', { type: 'button', class: 'btn btn-small', disabled: true }, 'Check answer', el('span', { class: 'sr-only', text: ` for question ${qi + 1}` }));
  const slot = el('div', { class: 'feedback-slot' }, picked !== null ? feedbackNode(q, picked) : null);
  const fs = el('fieldset', { class: 'quiz-q' }, el('legend', {}, el('span', { class: 'q-num', text: `Question ${qi + 1}. ` }), inline(q.q)),
    el('div', { class: 'choices' }, choices), picked === null ? button : null, slot);
  if (picked === null) {
    fs.addEventListener('change', () => { button.disabled = false; });
    button.addEventListener('click', () => {
      const chosen = fs.querySelector('input:checked');
      if (chosen) onCheck(qi, Number(chosen.value));
    });
  }
  return fs;
}

/** ctx: {key, head, store, announce}. Returns the quiz element. */
export function renderQuiz(block, ctx) {
  const questions = Array.isArray(block.questions) ? block.questions : [];
  const wrap = el('div', { class: 'quiz' }, ctx.head);
  if (questions.length === 0) {
    wrap.append(el('p', { class: 'muted', text: 'This quiz has no questions yet.' }));
    return wrap;
  }
  const picks = savedPicks({ questions }, ctx.key, ctx.store);
  const score = el('p', { class: 'quiz-score', text: scoreText({ questions }, picks) });
  const qctx = { picks, uid: ++uid, onCheck: null };
  qctx.onCheck = (qi, ci) => {
    const next = picks.map((p, i) => (i === qi ? ci : p));
    const correct = countCorrect({ questions }, next);
    ctx.store.setQuiz(ctx.key, { picked: next, correct });
    ctx.announce(scoreText({ questions }, next));
    if (countAnswered(next) === questions.length) ctx.store.markDone(ctx.key);
    const fresh = renderQuiz(block, ctx);
    wrap.replaceWith(fresh);
    focusFeedback(fresh, qi);
  };
  const reset = el('button', { type: 'button', class: 'btn btn-quiet btn-small', onclick: () => {
    ctx.store.clearQuiz(ctx.key);
    const fresh = renderQuiz(block, ctx);
    wrap.replaceWith(fresh);
    const first = fresh.querySelector('.quiz-score');
    if (first) { first.setAttribute('tabindex', '-1'); first.focus(); }
  } }, 'Reset quiz');
  wrap.append(score, ...questions.map((q, qi) => questionNode(q, qi, qctx)), countAnswered(picks) > 0 ? reset : null);
  return wrap;
}

/** After a re-render, move focus to that question's feedback so the verdict and explanation are read together. */
function focusFeedback(quiz, qi) {
  const target = quiz.querySelectorAll('.quiz-q')[qi]?.querySelector('.feedback');
  if (target) { target.setAttribute('tabindex', '-1'); target.focus(); }
}
