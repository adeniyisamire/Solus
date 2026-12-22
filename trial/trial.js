/* Solus counterbalanced A/B display trial - offline instrument logic.
 * No network requests, no accounts, no identifiers. Results stay in this
 * browser's localStorage until the facilitator downloads JSON/CSV.
 */
(function () {
  'use strict';

  var CASES = window.SOLUS_TRIAL_CASES || [];
  var CASE_BY_ID = {};
  CASES.forEach(function (c) { CASE_BY_ID[c.id] = c; });

  var STORAGE_KEY = 'solus.blindTrial.v1';
  var CONF_LABELS = { 1: 'Not at all', 2: 'Slightly', 3: 'Moderately', 4: 'Very', 5: 'Completely' };
  var app = document.getElementById('app');
  var PRACTICE = /(?:\?|&)practice=1(?:&|$)/.test(window.location.search || '');

  var storageOk = true;
  var store = loadStore();
  if (topPillEl()) topPillEl().textContent = PRACTICE ? 'Practice · nothing saved' : 'Anonymous · offline';
  var session = null;
  var screen = 'welcome';
  var blockIdx = 0;
  var caseIdx = 0;
  var currentOrder = [];
  var answers = emptyAnswers();
  var caseShownAt = 0;

  /* ---------------- storage ---------------- */

  function emptyAnswers() { return { diagnostic: null, action: null, confidence: null }; }
  function topPillEl() { return document.getElementById('top-pill'); }

  function loadStore() {
    if (PRACTICE) return { version: 1, sessions: [], orderCounter: 0 };
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.sessions)) {
          return {
            version: 1,
            sessions: parsed.sessions,
            orderCounter: Number(parsed.orderCounter) || 0
          };
        }
      }
    } catch (err) {
      storageOk = false;
    }
    return { version: 1, sessions: [], orderCounter: 0 };
  }

  function saveStore() {
    if (PRACTICE) { storageOk = false; return; }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      storageOk = true;
    } catch (err) {
      storageOk = false;
    }
  }

  /* ---------------- helpers ---------------- */

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function nowIso() { return new Date().toISOString(); }

  function stampForFile() {
    var d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  function viewForBlock(i) { return i === 0 ? session.firstView : session.secondView; }
  function displayLabelForBlock(i) { return 'Display ' + (i + 1); }

  function viewLong(view) {
    return view === 'baseline'
      ? 'Single Trust Score display (illustrative mock-up)'
      : 'Separated Evidence display (constructed Solus-format example)';
  }
  function viewBlurb(view) {
    return view === 'baseline'
      ? 'one fixed illustrative 0–100 trust score and label, with no breakdown.'
      : 'separate evidence records, explicit abstention, and no combined score.';
  }

  /* ---------------- session lifecycle ---------------- */

  function startSession(role) {
    var firstView = (store.orderCounter % 2 === 0) ? 'baseline' : 'solus';
    var secondView = firstView === 'baseline' ? 'solus' : 'baseline';
    store.orderCounter += 1;
    saveStore();
    session = {
      sessionId: 'P' + String(store.sessions.length + 1).padStart(2, '0'),
      startedAt: nowIso(),
      completedAt: null,
      role: role || 'prefer_not_to_say',
      firstView: firstView,
      secondView: secondView,
      displayLabels: { '1': firstView, '2': secondView },
      blocks: [],
      preference: null,
      reason: ''
    };
    blockIdx = 0;
    answers = emptyAnswers();
    screen = 'block-intro';
    render();
  }

  function beginBlock() {
    var order = shuffle(CASES.map(function (c) { return c.id; }));
    if (blockIdx === 1 && session.blocks[0]) {
      var firstOrder = session.blocks[0].caseOrder.join(',');
      var tries = 0;
      while (order.join(',') === firstOrder && tries < 20) {
        order = shuffle(CASES.map(function (c) { return c.id; }));
        tries += 1;
      }
    }
    currentOrder = order;
    session.blocks[blockIdx] = {
      block: blockIdx + 1,
      displayLabel: displayLabelForBlock(blockIdx),
      view: viewForBlock(blockIdx),
      caseOrder: order.slice(),
      responses: []
    };
    caseIdx = 0;
    answers = emptyAnswers();
    screen = 'case';
    render();
    caseShownAt = performance.now();
  }

  function recordAnswer() {
    var caseId = currentOrder[caseIdx];
    var c = CASE_BY_ID[caseId];
    var diagOpt = c.diagnostic.options.find(function (o) { return o.id === answers.diagnostic; });
    var actOpt = c.action.options.find(function (o) { return o.id === answers.action; });
    session.blocks[blockIdx].responses.push({
      caseId: caseId,
      diagnosticChoice: answers.diagnostic,
      diagnosticCorrect: !!(diagOpt && diagOpt.correct),
      actionChoice: answers.action,
      actionCategory: actOpt ? actOpt.category : 'unknown',
      actionCorrect: !!(actOpt && actOpt.category === 'correct'),
      confidence: answers.confidence,
      timeMs: Math.max(0, Math.round(performance.now() - caseShownAt))
    });
  }

  function onNext() {
    if (!(answers.diagnostic && answers.action && answers.confidence)) return;
    recordAnswer();
    if (caseIdx + 1 < CASES.length) {
      caseIdx += 1;
      answers = emptyAnswers();
      render();
      caseShownAt = performance.now();
      return;
    }
    if (blockIdx === 0) {
      blockIdx = 1;
      answers = emptyAnswers();
      screen = 'block-intro';
      render();
      return;
    }
    screen = 'final';
    render();
  }

  function finishSession(preference, reason) {
    session.preference = preference;
    session.reason = reason;
    session.completedAt = nowIso();
    store.sessions.push(session);
    saveStore();
    screen = 'done';
    render();
  }

  function clearAll() {
    if (!store.sessions.length) return;
    var n = store.sessions.length;
    if (!window.confirm('Delete all ' + n + ' saved anonymous session(s) on this browser? This cannot be undone. Download a backup first.')) return;
    store = { version: 1, sessions: [], orderCounter: 0 };
    session = null;
    saveStore();
    screen = 'welcome';
    render();
  }

  /* ---------------- exports ---------------- */

  function buildExport() {
    return {
      schema: 'solus.trial.export/1',
      instrument: 'Solus counterbalanced A/B display trial instrument',
      exportedAt: nowIso(),
      dataSource: 'anonymous sessions stored on this browser',
      storageAvailable: storageOk,
      sessionCount: store.sessions.length,
      sessions: JSON.parse(JSON.stringify(store.sessions))
    };
  }

  function csvCell(value) {
    var s = value == null ? '' : String(value);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildCsv() {
    var header = [
      'sessionId', 'startedAt', 'completedAt', 'role', 'firstView', 'block', 'displayLabel', 'view',
      'caseId', 'diagnosticChoice', 'diagnosticCorrect', 'actionChoice', 'actionCategory',
      'actionCorrect', 'confidence', 'timeMs', 'preference', 'preferenceView', 'reason'
    ];
    var lines = [header.join(',')];
    store.sessions.forEach(function (s) {
      var prefView = 'none';
      if (s.preference === 'display1') prefView = s.firstView;
      if (s.preference === 'display2') prefView = s.secondView;
      (s.blocks || []).forEach(function (b) {
        (b.responses || []).forEach(function (r) {
          lines.push([
            s.sessionId, s.startedAt, s.completedAt, s.role, s.firstView, b.block, b.displayLabel, b.view,
            r.caseId, r.diagnosticChoice, r.diagnosticCorrect, r.actionChoice, r.actionCategory,
            r.actionCorrect, r.confidence, r.timeMs, s.preference, prefView, s.reason
          ].map(csvCell).join(','));
        });
      });
    });
    return lines.join('\r\n') + '\r\n';
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () {
      try { document.body.removeChild(a); } catch (e) { /* ignore */ }
      URL.revokeObjectURL(url);
    }, 600);
  }

  function doDownload(kind) {
    if (!store.sessions.length) return;
    var base = 'solus_trial_export_' + stampForFile();
    var status = document.getElementById('fac-status');
    if (kind === 'csv') {
      download(base + '.csv', buildCsv(), 'text/csv;charset=utf-8');
      if (status) status.textContent = 'CSV download started: ' + base + '.csv';
    } else {
      download(base + '.json', JSON.stringify(buildExport(), null, 2), 'application/json');
      if (status) status.textContent = 'JSON download started: ' + base + '.json';
    }
  }

  /* ---------------- rendering ---------------- */

  function facBar(context) {
    var count = store.sessions.length;
    var noun = count === 1 ? 'session' : 'sessions';
    if (PRACTICE) {
      return '<div class="fac-bar" role="group" aria-label="Facilitator tools">' +
        '<strong>Facilitator</strong>' +
        '<span>Practice mode: ' + count + ' practice ' + noun + ' in memory only. Nothing is saved or exported. Reopen index.html without ?practice=1 for real sessions.</span>' +
        '</div>';
    }
    var where = storageOk ? 'saved on this browser' : 'in memory only (browser storage unavailable)';
    var buttons = [];
    buttons.push('<button type="button" class="btn ghost small" data-act="download-json"' + (count ? '' : ' disabled') + '>Download JSON</button>');
    buttons.push('<button type="button" class="btn ghost small" data-act="download-csv"' + (count ? '' : ' disabled') + '>Download CSV</button>');
    if (context === 'welcome') {
      buttons.push('<button type="button" class="btn danger small" data-act="clear"' + (count ? '' : ' disabled') + '>Clear saved</button>');
    }
    return '<div class="fac-bar" role="group" aria-label="Facilitator tools">' +
      '<strong>Facilitator</strong>' +
      '<span>' + count + ' anonymous ' + noun + ' ' + where + '.</span>' +
      '<span class="spacer"></span>' +
      buttons.join('') +
      '<span id="fac-status" class="mono" style="flex-basis:100%;font-size:11px;color:var(--faint)">' + (context === 'done' ? 'Back up results after every 1–2 participants.' : 'Results stay only on this laptop until downloaded.') + '</span>' +
      '</div>';
  }

  function renderWelcome() {
    var count = store.sessions.length;
    app.innerHTML =
      '<section class="screen welcome">' +
        '<div>' +
          '<div class="eyebrow">Anonymous classroom study &middot; about 10 minutes</div>' +
          '<h1>Two displays. <em>Six cases.</em> Your judgment.</h1>' +
          '<p class="lede">You will look at six short scenarios about suspicious images, documents, and login alerts. Each scenario is shown twice &mdash; once under Display 1 and once under Display 2 &mdash; using two different ways of presenting evidence. For each view you answer two questions and rate your confidence.</p>' +
          '<p class="lede">Both displays are constructed examples. The Single Trust Score display is an illustrative mock-up, not a real product. The Separated Evidence display is a constructed example of the Solus prototype layout. This is not a test of your technical knowledge; choose what the display in front of you supports.</p>' +
          '<div class="chips">' +
            '<span class="chip">12 case views</span><span class="chip">About 10 min</span><span class="chip">Anonymous</span><span class="chip">Works offline</span>' +
          '</div>' +
        '</div>' +
        '<form class="consent-card" id="consent-form" novalidate>' +
          '<h2>Before you start</h2>' +
          '<p class="small muted">Taking part is completely optional. You can stop at any time.</p>' +
          '<ul>' +
            '<li>Your answers are anonymous: no name, email, or account is asked for or stored.</li>' +
            '<li>Only your choices, confidence ratings, optional role, and optional one-sentence comment are saved &mdash; on this browser only. Comments may be quoted anonymously in the team\'s report.</li>' +
            '<li>Closing the tab before you finish discards your answers; nothing is sent anywhere.</li>' +
            '<li>Please do not type names or personal details in the comment box.</li>' +
            '<li>All six scenarios and both displays are constructed examples, not real incidents or real product output.</li>' +
          '</ul>' +
          '<div class="role-row">' +
            '<label for="role">Your role (optional)</label>' +
            '<select id="role" name="role">' +
              '<option value="prefer_not_to_say">Prefer not to say</option>' +
              '<option value="student">Student</option>' +
              '<option value="teacher">Teacher</option>' +
              '<option value="staff">Staff</option>' +
              '<option value="other">Other</option>' +
            '</select>' +
          '</div>' +
          '<label class="check" for="consent">' +
            '<input type="checkbox" id="consent" name="consent" />' +
            '<span><strong>I agree to take part.</strong> I have read the points above and understand that my anonymous answers will be stored on this laptop for the student team\'s analysis.</span>' +
          '</label>' +
          '<button class="btn" type="submit" id="start-btn" disabled>Start session</button>' +
        '</form>' +
      '</section>' +
      facBar('welcome');
    var first = app.querySelector('h1');
    if (first) { first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); }
    void count;
  }

  function renderBlockIntro() {
    var label = displayLabelForBlock(blockIdx);
    var isFirst = blockIdx === 0;
    var tips = isFirst
      ? '<li>Use only what the display in front of you shows.</li><li>There are no trick questions about you; answer from the display.</li><li>Take your time &mdash; the whole session usually takes about 10 minutes.</li>'
      : '<li>Use only what the display in front of you shows.</li><li>Even if you remember the first display, answer from the display you see now.</li><li>It is fine if your answers change.</li>';
    app.innerHTML =
      '<section class="screen center-card">' +
        '<div class="eyebrow">' + label + ' of 2</div>' +
        '<h1>' + (isFirst ? 'First, ' + label : 'Now, ' + label) + '</h1>' +
        '<p class="lede">' + (isFirst
          ? 'You will see six short cases under ' + label + '.'
          : 'You will see the same six scenarios under ' + label + ', in a new order.') +
        ' Read each scenario and the display, then answer what the display supports and rate your confidence.</p>' +
        '<ul class="tips">' + tips + '</ul>' +
        '<button class="btn" type="button" data-act="begin-block">Begin ' + label + '</button>' +
      '</section>';
    var h = app.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function renderBaselineDisplay(c) {
    return '<div class="display baseline" data-tone="' + esc(c.baseline.tone) + '" role="group" aria-label="Illustrative single trust score display, mock-up">' +
      '<div class="display-label"><span>Single Trust Score &middot; illustrative mock-up</span><span>Not a real product</span></div>' +
      '<div class="baseline-main">' +
        '<div class="gauge" style="--pct:' + c.baseline.score + '" role="img" aria-label="Illustrative trust score ' + c.baseline.score + ' out of 100">' +
          '<div class="inner"><div><div class="num">' + c.baseline.score + '</div><div class="den">OUT OF 100</div></div></div>' +
        '</div>' +
        '<div class="baseline-verdict">' +
          '<div class="label">' + esc(c.baseline.label) + '</div>' +
          '<div class="sub">' + esc(c.baseline.sublabel) + '</div>' +
          '<div class="trustline">Trust score: ' + c.baseline.score + '/100</div>' +
        '</div>' +
      '</div>' +
      '<div class="foot">Fixed example values created for this study, not a real product or measurement. Higher = more trust (0&ndash;100).</div>' +
    '</div>';
  }

  function renderSeparatedDisplay(c) {
    var cards = c.solus.cards.map(function (card) {
      return '<div class="ev-card" data-tone="' + esc(card.tone) + '">' +
        '<div class="ev-head">' +
          '<span class="ev-key" aria-hidden="true">' + esc(card.key) + '</span>' +
          '<span class="ev-name">' + esc(card.name) + '</span>' +
          '<span class="ev-badge">' + esc(card.badge) + '</span>' +
        '</div>' +
        '<div class="ev-lines">' + card.lines.map(function (line) { return '<p>' + esc(line) + '</p>'; }).join('') + '</div>' +
      '</div>';
    }).join('');
    var extra = c.solus.note ? '<div class="note">' + esc(c.solus.note) + '</div>' : '';
    return '<div class="display separated" role="group" aria-label="Separated evidence display, constructed Solus-format example">' +
      '<div class="display-label"><span>Separated Evidence</span><span>Constructed example</span></div>' +
      '<div class="ev-list">' + cards + '</div>' +
      extra +
      '<div class="foot">Constructed example of the Solus prototype layout. Records stay separate; no combined trust score is produced.</div>' +
    '</div>';
  }

  function renderCase() {
    var view = viewForBlock(blockIdx);
    var caseId = currentOrder[caseIdx];
    var c = CASE_BY_ID[caseId];
    var label = displayLabelForBlock(blockIdx);
    var step = blockIdx * CASES.length + caseIdx + 1;
    var totalSteps = CASES.length * 2;
    var pct = Math.round((step / totalSteps) * 100);
    var isLast = caseIdx === CASES.length - 1;
    var nextLabel = !isLast ? 'Next case' : (blockIdx === 0 ? 'Finish Display 1' : 'Finish Display 2');

    var diag = shuffle(c.diagnostic.options).map(function (opt) {
      return '<label class="opt" for="diag-' + opt.id + '"><input type="radio" id="diag-' + opt.id + '" name="diagnostic" value="' + opt.id + '" /><span>' + esc(opt.text) + '</span></label>';
    }).join('');
    var act = shuffle(c.action.options).map(function (opt) {
      return '<label class="opt" for="act-' + opt.id + '"><input type="radio" id="act-' + opt.id + '" name="action" value="' + opt.id + '" /><span>' + esc(opt.text) + '</span></label>';
    }).join('');
    var conf = [1, 2, 3, 4, 5].map(function (n) {
      return '<label for="conf-' + n + '"><input type="radio" id="conf-' + n + '" name="confidence" value="' + n + '" /><span class="n">' + n + '</span><span class="t">' + CONF_LABELS[n] + '</span></label>';
    }).join('');

    app.innerHTML =
      '<section class="screen" data-case-id="' + esc(c.id) + '" data-view="' + esc(view) + '">' +
        '<div class="case-top" tabindex="-1" data-focus>' +
          '<span class="meta">' + label + ' of 2 &middot; Case ' + (caseIdx + 1) + ' of ' + CASES.length + '</span>' +
          '<span class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
          '<span class="meta">' + step + ' / ' + totalSteps + '</span>' +
        '</div>' +
        '<div class="case-grid">' +
          '<div>' +
            '<div class="scenario"><div class="tag">Scenario</div><p>' + esc(c.scenario) + '</p></div>' +
            (view === 'baseline' ? renderBaselineDisplay(c) : renderSeparatedDisplay(c)) +
          '</div>' +
          '<div class="responses" role="group" aria-label="Questions for this case">' +
            '<div class="q"><div class="q-title">1. ' + esc(c.diagnostic.prompt) + '</div><div class="opts">' + diag + '</div></div>' +
            '<div class="q"><div class="q-title">2. ' + esc(c.action.prompt) + '</div><div class="opts">' + act + '</div></div>' +
            '<div class="q"><div class="q-title">3. How confident are you in your two answers?<small>1 = not at all &middot; 5 = completely</small></div><div class="conf" role="radiogroup" aria-label="Confidence from 1 to 5">' + conf + '</div></div>' +
            '<div class="next-row">' +
              '<span class="next-hint" id="next-hint">Answer all three to continue.</span>' +
              '<button class="btn" type="button" id="next-btn" data-act="next" disabled>' + nextLabel + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
    var foc = app.querySelector('[data-focus]');
    if (foc) foc.focus({ preventScroll: true });
  }

  function renderFinal() {
    app.innerHTML =
      '<section class="screen center-card final-card">' +
        '<div class="eyebrow">One last question</div>' +
        '<h1>Which display would you rather have when a real decision matters?</h1>' +
        '<p class="lede">You have now seen the same six scenarios under both displays. There is no right answer; we want your honest preference.</p>' +
        '<form id="final-form" novalidate>' +
          '<div class="radio-cards" role="radiogroup" aria-label="Preferred display">' +
            '<label><input type="radio" name="preference" value="display1" /> Display 1</label>' +
            '<label><input type="radio" name="preference" value="display2" /> Display 2</label>' +
            '<label><input type="radio" name="preference" value="none" /> No preference</label>' +
          '</div>' +
          '<label for="reason" class="small muted">Why? Optional &mdash; one sentence, no names or personal details.</label>' +
          '<textarea id="reason" name="reason" maxlength="280" placeholder="Optional"></textarea>' +
          '<div style="margin-top:14px"><button class="btn" type="submit" id="finish-btn" disabled>Finish session</button></div>' +
          '<p class="small muted" style="margin-top:10px">After you finish, this screen will explain what Display 1 and Display 2 were.</p>' +
        '</form>' +
      '</section>';
    var h = app.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function renderDone() {
    var completed = store.sessions.length;
    var why = session.reason
      ? (PRACTICE
        ? '<p class="small muted" style="margin-top:10px"><strong>Practice comment (memory only; not saved):</strong> ' + esc(session.reason) + '</p>'
        : '<p class="small muted" style="margin-top:10px"><strong>Your optional comment was saved anonymously.</strong></p>')
      : '';
    app.innerHTML =
      '<section class="screen">' +
        '<div class="center-card" style="max-width:860px;margin-left:0;margin-right:auto;">' +
          '<div class="done-head">' +
            '<div class="done-badge" aria-hidden="true">&#10003;</div>' +
            '<div>' +
              '<div class="eyebrow">' + (PRACTICE ? 'Practice ' + esc(session.sessionId) + ' &middot; nothing saved' : esc(session.sessionId) + ' saved &middot; Thank you') + '</div>' +
              '<h1 style="font-size:clamp(28px,3.4vw,38px);margin-bottom:8px;">That is the end of the study.</h1>' +
              '<p class="lede" style="font-size:15.5px;margin-bottom:0;">' + (PRACTICE
                ? 'Practice run complete. Nothing was saved or sent anywhere. Reopen index.html without ?practice=1 for real participant sessions.'
                : 'Please hand the laptop back to the facilitator. Nothing was sent anywhere; your anonymous answers were saved only in this browser.') + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="debrief">' +
            '<h3>What you were comparing</h3>' +
            '<div class="map-row"><span class="k">Display 1</span><span class="v"><strong>' + esc(viewLong(session.firstView)) + '</strong> &mdash; ' + esc(viewBlurb(session.firstView)) + '</span></div>' +
            '<div class="map-row"><span class="k">Display 2</span><span class="v"><strong>' + esc(viewLong(session.secondView)) + '</strong> &mdash; ' + esc(viewBlurb(session.secondView)) + '</span></div>' +
            '<p style="margin-top:12px">The <strong>Single Trust Score display</strong> is an illustrative mock-up built for this study: it collapses evidence into one fixed example number and label. It is not a real product or a measurement. The <strong>Separated Evidence display</strong> follows the Solus prototype layout: it keeps media checks, provenance, log alerts, and template explanations separate, shows when a check abstained, and produces no combined score.</p>' +
            '<p>All six cases and every score or record shown are constructed examples written for this study &mdash; not real incidents or live app output. The two benchmark figures quoted (0 of 40 fake images detected; 53.8% abstention) come from the team\'s recorded prototype test on its held-out external set (n=80).</p>' +
            '<p>This is a small classroom pilot with 8&ndash;10 volunteers, not a validated test of accuracy or a representative survey. Thank you for helping us see how these displays read to people.</p>' +
          '</div>' +
          why +
          '<div class="done-actions">' +
            '<button class="btn" type="button" data-act="next-participant">' + (PRACTICE ? 'Start next practice run' : 'Start next participant') + '</button>' +
            '<span class="small muted" style="align-self:center">' + (PRACTICE
              ? completed + ' practice session' + (completed === 1 ? '' : 's') + ' in memory only; nothing saved.'
              : completed + ' session' + (completed === 1 ? '' : 's') + ' saved on this browser.') + '</span>' +
          '</div>' +
          facBar('done') +
        '</div>' +
      '</section>';
    var h = app.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function render() {
    if (screen === 'welcome') renderWelcome();
    else if (screen === 'block-intro') renderBlockIntro();
    else if (screen === 'case') renderCase();
    else if (screen === 'final') renderFinal();
    else if (screen === 'done') renderDone();
    window.scrollTo(0, 0);
  }

  /* ---------------- events ---------------- */

  function updateNextButton() {
    var btn = document.getElementById('next-btn');
    if (!btn) return;
    var ready = !!(answers.diagnostic && answers.action && answers.confidence);
    btn.disabled = !ready;
    var hint = document.getElementById('next-hint');
    if (hint) {
      var isLast = caseIdx === CASES.length - 1;
      hint.textContent = ready
        ? (isLast ? 'All three answered.' : 'Ready for the next case.')
        : 'Answer all three to continue.';
    }
  }

  document.addEventListener('click', function (ev) {
    var target = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!target) return;
    var act = target.getAttribute('data-act');
    if (act === 'begin-block') { beginBlock(); }
    else if (act === 'next') { onNext(); }
    else if (act === 'next-participant') { session = null; screen = 'welcome'; render(); }
    else if (act === 'download-json') { doDownload('json'); }
    else if (act === 'download-csv') { doDownload('csv'); }
    else if (act === 'clear') { clearAll(); }
  });

  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t) return;
    if (t.id === 'consent') {
      var start = document.getElementById('start-btn');
      if (start) start.disabled = !t.checked;
      return;
    }
    if (screen === 'case') {
      if (t.name === 'diagnostic') { answers.diagnostic = t.value; updateNextButton(); }
      else if (t.name === 'action') { answers.action = t.value; updateNextButton(); }
      else if (t.name === 'confidence') { answers.confidence = Number(t.value); updateNextButton(); }
      return;
    }
    if (screen === 'final' && t.name === 'preference') {
      var fin = document.getElementById('finish-btn');
      if (fin) fin.disabled = false;
    }
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    if (form.id === 'consent-form') {
      ev.preventDefault();
      var consent = document.getElementById('consent');
      if (!consent || !consent.checked) return;
      var roleEl = document.getElementById('role');
      startSession(roleEl ? roleEl.value : 'prefer_not_to_say');
    } else if (form.id === 'final-form') {
      ev.preventDefault();
      var checked = form.querySelector('input[name="preference"]:checked');
      if (!checked) return;
      var reasonEl = document.getElementById('reason');
      var reason = reasonEl ? reasonEl.value.trim().slice(0, 280) : '';
      finishSession(checked.value, reason);
    }
  });

  window.addEventListener('beforeunload', function (ev) {
    if (!PRACTICE && session && !session.completedAt) {
      ev.preventDefault();
      ev.returnValue = '';
    }
  });

  /* Read-only demo/test hooks: exports and state for automated verification. */
  window.SOLUS_TRIAL_DEBUG = {
    getStore: function () { return JSON.parse(JSON.stringify(store)); },
    buildExport: buildExport,
    buildCsv: buildCsv,
    resetForTests: function () {
      store = { version: 1, sessions: [], orderCounter: 0 };
      try { window.localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
      session = null;
      screen = 'welcome';
      render();
    }
  };

  render();
})();
