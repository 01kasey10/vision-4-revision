import { CONFIG } from '../config.js';
import { answerMcq, answerShort, answerPart, useHint, giveUp, revealWritten, submitWritten, attemptsLeft, hintsLeft, historyEntry } from '../engine.js';
import { esc, pct, renderMath, toast, TYPE_LABEL, scoreClass } from '../ui.js';
import { courseOf, topicName, findNext } from './week.js';
import { fmt } from '../generators/util.js';

const HINT_NAMES = ['Concept', 'Method', 'Working'];
let keyHandler = null; // the one active keyboard handler (replaced on every question render)
const LETTERS = 'ABCDEFGH';

function answerDisplay(ans) {
  if (ans.kind === 'text') return esc(ans.accepted[0]);
  return `$${fmt(ans.value, 4)}$${ans.unit ? ' ' + esc(ans.unit) : ''}`;
}

function feedbackHtml(fb, extra = '') {
  if (fb === 'correct') return `<div class="feedback ok">Correct.${extra}</div>`;
  if (fb === 'wrong') return `<div class="feedback bad">Not quite.${extra}</div>`;
  if (fb === 'unparsed') return `<div class="feedback info">Couldn't read that as a number. Try e.g. 4.7, 3.2e-3, 1/3 or 2*pi. (No attempt used.)</div>`;
  return '';
}

/**
 * Render one question slot.
 * ctx: {week, set, item, slot} indices; `opts.mode` = 'revision' | 'preview'; `opts.getSlot`/`opts.onBack` allow reuse by other views.
 */
export function renderQuestion(app, root, ctx, opts = {}) {
  const s = app.state;
  const mode = opts.mode || 'revision';
  const week = s.weeks[ctx.week];
  const setObj = week?.sets?.[ctx.set];
  const item = setObj?.items?.[ctx.item];
  const slot = opts.getSlot ? opts.getSlot() : item?.slots?.[ctx.slot];
  if (!slot) { root.innerHTML = `<div class="card"><p>Question not found.</p><a href="#/">Back to this week</a></div>`; return; }
  const q = slot.q;

  const record = () => {
    if (slot.status === 'done' && !slot.recorded) {
      const entry = historyEntry(slot, { week: ctx.week, mode });
      if (mode === 'preview') s.preview.history.push(entry); else s.history.push(entry);
      slot.recorded = true;
    }
    app.save();
  };

  function draw(focusSel) {
    const c = courseOf(s, q.courseId);
    const done = slot.status === 'done';
    const flagged = s.flags.some((f) => f.qid === q.id);
    const cl = opts.courseLabel || { code: c.code, name: c.name, topic: topicName(s, q.courseId, q.topicId) };
    let h = `<div class="crumbs"><a href="${opts.backHref || '#/'}">← ${esc(opts.backLabel || 'This week')}</a> · ${esc(cl.code)} ${esc(cl.name)} · ${esc(cl.topic || q.topicId)}${mode === 'preview' ? ' · <span class="badge">preview — not counted in revision stats</span>' : ''}</div>`;
    h += `<div class="card"><div class="row" style="margin-bottom:10px"><h2 style="margin:0">${TYPE_LABEL[q.type]}</h2><span class="spacer"></span>`;
    if (q.type !== 'long' && !done) h += `<span class="pill">${attemptsLeft(slot)} attempt${attemptsLeft(slot) === 1 ? '' : 's'} left</span>`;
    if (q.type === 'long' && !done) h += `<span class="pill">${CONFIG.scoring.maxAttempts} attempts per numeric part</span>`;
    h += `<span class="pill">Hints used: ${slot.hints}</span></div>`;
    h += `<div class="prompt">${q.prompt}</div>`;
    if (q.figure) h += `<div class="figure-wrap">${q.figure}</div>`;

    // ---- answer area
    if (q.type === 'mcq') {
      h += `<div class="choices">`;
      q.choices.forEach((ch, i) => {
        const wrong = slot.wrong.includes(i);
        const right = done && i === q.answerIndex;
        h += `<button class="choice ${wrong ? 'wrong' : ''} ${right ? 'right' : ''}" data-choice="${i}" ${done || wrong ? 'disabled' : ''}><span class="letter">${LETTERS[i]}</span><span>${ch}</span></button>`;
      });
      h += `</div>${done ? '' : feedbackHtml(slot.lastFeedback) + '<div class="small muted">Keyboard: <span class="kbd">A</span>–<span class="kbd">D</span> to answer, <span class="kbd">N</span> for the next question.</div>'}`;
    } else if (q.type === 'short') {
      const unit = q.answer.kind === 'numeric' ? q.answer.unit : '';
      h += `<div class="answer-row"><input type="text" id="ans" autocomplete="off" spellcheck="false" placeholder="${q.answer.kind === 'numeric' ? 'Your answer' : 'Type your answer'}" ${done ? 'disabled' : ''}>
        ${unit ? `<span class="unit">${esc(unit)}</span>` : ''}<button class="primary" id="check" ${done ? 'disabled' : ''}>Check</button></div>`;
      if (!done) h += feedbackHtml(slot.lastFeedback);
      if (slot.wrong.length) h += `<div class="attempts-list">Previous attempts: ${slot.wrong.map(esc).join(', ')}</div>`;
      if (q.answer.kind === 'numeric' && !done) h += `<div class="muted small">Numeric answers are accepted within ±${Math.round((q.answer.tol ?? CONFIG.checking.relTol) * 100)}%.</div>`;
    } else {
      h += `<div class="parts">`;
      q.parts.forEach((p, i) => {
        const ps = slot.parts[i];
        const cls = ps.done ? (ps.kind === 'written' || ps.correct ? 'done-ok' : 'done-bad') : '';
        h += `<div class="part ${cls}"><div><span class="part-label">${p.label}</span>${p.prompt}</div>`;
        if (p.kind === 'numeric') {
          const locked = ps.done || done;
          h += `<div class="answer-row"><input type="text" data-part="${i}" autocomplete="off" spellcheck="false" placeholder="Answer" ${locked ? 'disabled' : ''}>
            ${p.answer.unit ? `<span class="unit">${esc(p.answer.unit)}</span>` : ''}<button data-check-part="${i}" ${locked ? 'disabled' : ''}>Check</button>
            ${!ps.done && !done ? `<span class="muted small">${CONFIG.scoring.maxAttempts - ps.attempts} left</span>` : ''}</div>`;
          if (ps.done || done) {
            h += ps.correct ? `<div class="feedback ok">Correct${ps.attempts > 1 ? ` (attempt ${ps.attempts})` : ''}: ${answerDisplay(p.answer)}</div>`
              : `<div class="feedback bad">Answer: ${answerDisplay(p.answer)}</div>`;
          } else h += feedbackHtml(ps.lastFeedback);
          if (ps.wrong.length) h += `<div class="attempts-list">Previous attempts: ${ps.wrong.map(esc).join(', ')}</div>`;
        } else {
          if (!ps.revealed && !done) {
            h += `<textarea data-written="${i}" placeholder="Write your answer here (optional — it is for you; marking is by the rubric)">${esc(ps.response)}</textarea>
              <div class="row" style="margin-top:8px"><button data-reveal="${i}">Show model answer &amp; rubric</button></div>`;
          } else {
            if (ps.response) h += `<div class="model"><div class="muted small">Your answer</div>${esc(ps.response).replace(/\n/g, '<br>')}</div>`;
            h += `<div class="model"><div class="muted small">Model answer</div>${p.model}</div>`;
            h += `<div class="rubric"><div class="muted small">Tick the rubric points your answer hit:</div>`;
            p.rubric.forEach((r, k) => {
              h += `<label><input type="checkbox" data-tick="${i}:${k}" ${ps.ticks[k] ? 'checked' : ''} ${ps.done || done ? 'disabled' : ''}><span>${r}</span></label>`;
            });
            h += `</div>`;
            if (!ps.done && !done) h += `<button class="primary" data-selfmark="${i}">Submit self-mark</button>`;
            else if (ps.done) h += `<div class="feedback ok">Self-marked: ${ps.ticks.filter(Boolean).length} / ${ps.ticks.length}</div>`;
          }
        }
        h += `</div>`;
      });
      h += `</div>`;
    }

    // ---- hints
    if (slot.hints > 0) {
      h += `<div class="hints">`;
      for (let i = 0; i < slot.hints; i++) h += `<div class="hint"><span class="h">Hint ${i + 1} · ${HINT_NAMES[i] || ''}</span>${q.hints[i]}</div>`;
      h += `</div>`;
    }

    // ---- toolbar
    h += `<div class="toolbar">`;
    if (!done) {
      h += `<button id="hint" ${hintsLeft(slot) <= 0 ? 'disabled' : ''}>Hint (${hintsLeft(slot)} left, −${CONFIG.scoring.hintPenalty})</button>`;
      h += `<button id="giveup" class="danger">Give up</button>`;
    }
    h += `<span class="spacer"></span><button id="flag" class="ghost">${flagged ? '⚑ Flagged' : '⚑ Flag as wrong/unclear'}</button></div></div>`;

    // ---- result + solution
    if (done) {
      const sc = slot.score;
      const msg = slot.gaveUp ? 'You gave up — study the worked solution below.' : slot.correct ? (sc === 1 ? 'Perfect: first attempt, no hints.' : 'Correct.') : (q.type === 'long' ? 'Finished.' : 'Out of attempts — see the worked solution.');
      h += `<div class="result ${scoreClass(sc)}"><span class="score">${pct(sc)}</span><span>${msg}<br><span class="small muted">${slot.hints} hint${slot.hints === 1 ? '' : 's'} · ${slot.attempts} attempt${slot.attempts === 1 ? '' : 's'}</span></span>
        <span class="spacer"></span>${opts.nextLabel === null ? '' : `<button class="primary" id="next">${opts.nextLabel || 'Next question →'}</button>`}</div>`;
      h += `<div class="card solution"><h3>Worked solution</h3><ol>${q.solution.map((st) => `<li>${st}</li>`).join('')}</ol></div>`;
    }

    root.innerHTML = h;
    renderMath(root);
    bind();
    const f = focusSel && root.querySelector(focusSel);
    if (f && !f.disabled) f.focus();
  }

  function act(fn, focusSel) { fn(); record(); draw(focusSel); }

  // Keyboard: A–D or 1–4 answer an MCQ; N (or Enter when nothing is focused) goes to the next question.
  document.removeEventListener('keydown', keyHandler);
  keyHandler = (e) => {
    if (!root.isConnected) { document.removeEventListener('keydown', keyHandler); return; }
    // Ignore keys that started in a form control or button (e.g. Enter that just submitted an answer and
    // re-rendered the page must not also trigger "next").
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]')) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, button, a, summary')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    const k = e.key.toLowerCase();
    if (slot.status === 'done' && (k === 'n' || (k === 'enter' && document.activeElement === document.body))) { root.querySelector('#next')?.click(); return; }
    if (q.type === 'mcq' && slot.status !== 'done') {
      const idx = 'abcd'.indexOf(k) >= 0 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
      if (idx >= 0 && idx < q.choices.length) root.querySelector(`[data-choice="${idx}"]:not([disabled])`)?.click();
    }
  };
  document.addEventListener('keydown', keyHandler);

  function bind() {
    root.querySelectorAll('[data-choice]').forEach((b) => b.addEventListener('click', () => act(() => answerMcq(slot, +b.dataset.choice))));
    const ans = root.querySelector('#ans');
    const check = () => { if (ans.value.trim()) act(() => answerShort(slot, ans.value), '#ans'); };
    root.querySelector('#check')?.addEventListener('click', check);
    ans?.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    root.querySelectorAll('[data-part]').forEach((inp) => {
      const i = +inp.dataset.part;
      const go = () => {
        if (!inp.value.trim()) return;
        act(() => answerPart(slot, i, inp.value));
        // focus the next open numeric input
        const nextInp = [...root.querySelectorAll('[data-part]')].find((x) => !x.disabled);
        if (nextInp) nextInp.focus();
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      root.querySelector(`[data-check-part="${i}"]`).addEventListener('click', go);
    });
    root.querySelectorAll('[data-written]').forEach((ta) => ta.addEventListener('input', () => { slot.parts[+ta.dataset.written].response = ta.value; app.save(); }));
    root.querySelectorAll('[data-reveal]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.reveal;
      act(() => revealWritten(slot, i, root.querySelector(`[data-written="${i}"]`)?.value || ''));
    }));
    root.querySelectorAll('[data-tick]').forEach((cb) => cb.addEventListener('change', () => {
      const [i, k] = cb.dataset.tick.split(':').map(Number);
      slot.parts[i].ticks[k] = cb.checked;
      app.save();
    }));
    root.querySelectorAll('[data-selfmark]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.selfmark;
      act(() => submitWritten(slot, i, slot.parts[i].ticks));
    }));
    root.querySelector('#hint')?.addEventListener('click', () => act(() => useHint(slot)));
    root.querySelector('#giveup')?.addEventListener('click', () => {
      if (confirm('Give up and see the full worked solution? This question will score 0.')) act(() => giveUp(slot));
    });
    root.querySelector('#flag').addEventListener('click', () => openFlagDialog(app, q, () => draw()));
    root.querySelector('#next')?.addEventListener('click', () => {
      if (opts.onNext) return opts.onNext();
      const nxt = findNext(week, [ctx.set, ctx.item, ctx.slot]);
      app.go(nxt ? `#/q/${ctx.week}/${nxt.join('/')}` : '#/');
    });
  }

  draw(q.type === 'short' ? '#ans' : null);
}

export function openFlagDialog(app, q, after) {
  const s = app.state;
  const existing = s.flags.find((f) => f.qid === q.id);
  const dlg = document.createElement('dialog');
  dlg.innerHTML = `<form method="dialog">
    <h2>Flag this question</h2>
    <p class="muted small">Flagged questions are listed in Settings and included in exports, so they can be checked and fixed.</p>
    <div class="row" style="margin-bottom:10px">
      <label><input type="radio" name="kind" value="wrong" ${existing?.kind !== 'unclear' ? 'checked' : ''}> Wrong answer/solution</label>
      <label><input type="radio" name="kind" value="unclear" ${existing?.kind === 'unclear' ? 'checked' : ''}> Unclear wording</label>
    </div>
    <textarea name="note" placeholder="Optional note: what looks wrong or unclear?">${esc(existing?.note || '')}</textarea>
    <div class="row" style="margin-top:14px"><span class="spacer"></span>
      ${existing ? '<button value="remove" class="danger">Remove flag</button>' : ''}
      <button value="cancel">Cancel</button><button value="save" class="primary">${existing ? 'Update flag' : 'Flag'}</button></div>
  </form>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('close', () => {
    const form = dlg.querySelector('form');
    const v = dlg.returnValue;
    if (v === 'save') {
      const rec = {
        qid: q.id, courseId: q.courseId, topicId: q.topicId, type: q.type, source: q.source, genId: q.genId || null, seed: q.seed ?? null,
        bankId: q.bankId || null, kind: form.kind.value, note: form.note.value.trim(), at: new Date().toISOString(),
        snapshot: { prompt: q.prompt, choices: q.choices, answerIndex: q.answerIndex, answer: q.answer, parts: q.parts, solution: q.solution },
      };
      s.flags = s.flags.filter((f) => f.qid !== q.id).concat(rec);
      toast('Question flagged.');
    } else if (v === 'remove') {
      s.flags = s.flags.filter((f) => f.qid !== q.id);
      toast('Flag removed.');
    }
    app.save();
    dlg.remove();
    after?.();
  });
  dlg.showModal();
}
