// HackDev Build Quest: game engine.
// Hash routes: #/ title, #/map world map, #/level/<id> a stage, #/end credits.
(() => {
  "use strict";

  const STORE = "hdbq-v1";
  const POINTS = { quest: 100, quizFirst: 200, quizRetry: 100, clear: 500, final: 1000 };
  const app = document.getElementById("app");

  // ───────── state ─────────
  const defaults = () => ({
    name: "", started: false, quests: {}, quiz: {}, cleared: {}, cards: {},
    unlockAll: false, sound: true, crt: true, finish: { rank: null, next: "" },
  });
  let S = load();

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || "{}");
      return { ...defaults(), ...raw, finish: { ...defaults().finish, ...(raw.finish || {}) } };
    } catch { return defaults(); }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch { /* private mode: play without saving */ }
  }

  const qKey = (lv, id) => `${lv.id}:${id}`;
  const zKey = (lv, i) => `${lv.id}:q${i}`;
  const indexOf = (id) => LEVELS.findIndex((l) => l.id === id);
  const worldOf = (lv) => WORLDS.find((w) => w.n === lv.world);

  function score() {
    let s = 0;
    for (const k in S.quests) if (S.quests[k]) s += POINTS.quest;
    for (const k in S.quiz) if (S.quiz[k] && S.quiz[k].done) s += S.quiz[k].tries <= 1 ? POINTS.quizFirst : POINTS.quizRetry;
    for (const k in S.cleared) if (S.cleared[k]) s += POINTS.clear;
    if (S.cleared["4-5"]) s += POINTS.final;
    return s;
  }
  function coins() {
    let c = 0;
    for (const k in S.quests) if (S.quests[k]) c++;
    for (const k in S.quiz) if (S.quiz[k] && S.quiz[k].done) c++;
    return c;
  }
  const clearedCount = () => LEVELS.filter((l) => S.cleared[l.id]).length;
  const isUnlocked = (i) => S.unlockAll || i === 0 || !!S.cleared[LEVELS[i - 1].id];
  function currentLevel() {
    const i = LEVELS.findIndex((l, n) => isUnlocked(n) && !S.cleared[l.id]);
    return LEVELS[i === -1 ? LEVELS.length - 1 : i];
  }

  function progressOf(lv) {
    const quests = lv.quests || [];
    const quiz = lv.quiz || [];
    const qDone = quests.filter((q) => S.quests[qKey(lv, q.id)]).length;
    const zDone = quiz.filter((_, i) => S.quiz[zKey(lv, i)] && S.quiz[zKey(lv, i)].done).length;
    const finalOk = !lv.final || (S.finish.rank !== null && S.finish.next.trim().length > 0);
    return { qDone, qTotal: quests.length, zDone, zTotal: quiz.length, finalOk,
      done: qDone === quests.length && zDone === quiz.length && finalOk };
  }

  // ───────── helpers ─────────
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n, w) => String(n).padStart(w, "0");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  function floatText(el, text, cls = "") {
    if (reduced || !el) return;
    const r = el.getBoundingClientRect();
    const f = document.createElement("span");
    f.className = `float-pts ${cls}`;
    f.textContent = text;
    f.style.left = `${r.left + r.width / 2}px`;
    f.style.top = `${r.top}px`;
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }

  // ───────── chiptune sfx ─────────
  let ac;
  function tone(freqs, dur = 0.08, type = "square", vol = 0.04) {
    if (!S.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = ac.currentTime;
      freqs.forEach((f, i) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type;
        o.frequency.value = f;
        g.gain.setValueAtTime(vol, t0 + i * dur);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + (i + 1) * dur);
        o.connect(g).connect(ac.destination);
        o.start(t0 + i * dur);
        o.stop(t0 + (i + 1) * dur);
      });
    } catch { /* audio unavailable */ }
  }
  const SFX = {
    coin: () => tone([988, 1319], 0.07),
    undo: () => tone([523, 392], 0.06),
    bad: () => tone([196, 147], 0.12, "sawtooth", 0.03),
    select: () => tone([660], 0.04),
    locked: () => tone([220, 208], 0.09, "triangle", 0.06),
    start: () => tone([392, 523, 659, 784], 0.09),
    clear: () => tone([523, 659, 784, 1047, 784, 1047, 1319], 0.1),
    unlock: () => tone([659, 784, 988, 1319, 1568], 0.07),
  };

  // ───────── HUD ─────────
  function renderHud(levelId) {
    document.getElementById("hud-name").textContent = (S.name || "-----").toUpperCase().slice(0, 12);
    document.getElementById("hud-score").textContent = pad(score(), 6);
    document.getElementById("hud-coins").textContent = `x${pad(coins(), 2)}`;
    document.getElementById("hud-world").textContent = levelId || currentLevel().id;
    document.body.classList.toggle("crt", S.crt);
    document.getElementById("opt-sound").textContent = `SOUND: ${S.sound ? "ON" : "OFF"}`;
    document.getElementById("opt-crt").textContent = `SCANLINES: ${S.crt ? "ON" : "OFF"}`;
  }

  // ───────── sprite ─────────
  // 12x14 pixel hacker in a green hoodie holding a shield.
  const SPRITE = [
    "....GGGG....",
    "...GGGGGG...",
    "..GGDDDDGG..",
    "..GDSSSSDG..",
    "..GDSKSKDG..",
    "..GDSSSSDG..",
    "...GDDDDG...",
    ".GGGGGGGGGG.",
    "GGGGGGGWWWWW",
    "GG.GGGGWWLWW",
    "...GGGGWLLLW",
    "...GG.GGWWW.",
    "...DD..DD...",
    "..DDD..DDD..",
  ];
  const PAL = { G: "#3ecf8e", D: "#0b2a1c", S: "#e8c39e", K: "#0b0e0d", W: "#edf1ee", L: "#536440" };
  function spriteSvg(cls = "sprite") {
    let rects = "";
    SPRITE.forEach((row, y) => [...row].forEach((c, x) => {
      if (PAL[c]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${PAL[c]}"/>`;
    }));
    return `<svg class="${cls}" viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  }

  // ───────── screens ─────────
  function renderTitle() {
    const cont = S.started;
    app.innerHTML = `
      <section class="screen title-screen">
        <div class="stars" aria-hidden="true"></div>
        <img class="title-logo" src="assets/hackdev-logo-white.png" alt="HackDev logo. Hack. Develop. Defend." width="872" height="506">
        <p class="eyebrow">HACKDEV MALAYSIA PRESENTS</p>
        <h1 class="pixel title-h1"><span>BUILD</span><span>QUEST</span></h1>
        <p class="tagline">Build and ship your first app with AI.<br>4 worlds · 15 stages · about 3 hours.</p>
        <form class="start-form" id="start-form" autocomplete="off">
          <label for="player-name" class="pixel small">ENTER PLAYER NAME</label>
          <input id="player-name" name="name" maxlength="12" placeholder="PLAYER 1" value="${esc(S.name)}" spellcheck="false">
          <button class="btn btn-primary btn-xl blink-soft" type="submit">${cont ? "▶ CONTINUE" : "▶ PRESS START"}</button>
          ${cont ? `<button class="btn btn-ghost" type="button" id="btn-newgame">NEW GAME</button>` : ""}
        </form>
        <ul class="how">
          <li><span class="coin-ico" aria-hidden="true"></span>Tick a quest when it is true. Each one is a coin.</li>
          <li><span class="q-ico" aria-hidden="true">?</span>Answer the stage quiz to prove you got it.</li>
          <li><span class="flag-ico" aria-hidden="true"></span>Raise the flag to unlock the next stage.</li>
        </ul>
        <p class="legal">© 2026 HackDev Malaysia · Hack. Develop. Defend.<br>Your progress saves in this browser only.</p>
      </section>`;
    const input = document.getElementById("player-name");
    document.getElementById("start-form").addEventListener("submit", (e) => {
      e.preventDefault();
      S.name = input.value.trim().slice(0, 12) || "PLAYER 1";
      S.started = true;
      save();
      SFX.start();
      location.hash = "#/map";
    });
    const ng = document.getElementById("btn-newgame");
    if (ng) ng.addEventListener("click", resetGame);
    renderHud();
  }

  function renderMap() {
    if (!S.started) { location.hash = "#/"; return; }
    const cur = currentLevel();
    const total = LEVELS.length;
    const done = clearedCount();
    app.innerHTML = `
      <section class="screen map">
        <header class="map-head">
          <h1 class="pixel">WORLD MAP</h1>
          <p class="map-sub">${done} / ${total} stages cleared${S.unlockAll ? " · HOST MODE" : ""}</p>
          <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="Stages cleared"><span style="width:${(done / total) * 100}%"></span></div>
        </header>
        ${WORLDS.map((w) => {
          const lvls = LEVELS.filter((l) => l.world === w.n);
          const wDone = lvls.every((l) => S.cleared[l.id]);
          return `
          <section class="world world--${w.theme}${wDone ? " world--done" : ""}" aria-labelledby="w${w.n}">
            <header class="world-banner">
              <span class="pixel world-no">WORLD ${w.n}</span>
              <h2 id="w${w.n}" class="pixel">${w.name}</h2>
              <span class="world-time">${w.time}</span>
            </header>
            <p class="world-goal">${esc(w.goal)}</p>
            <ol class="path">
              ${lvls.map((l) => {
                const i = indexOf(l.id);
                const locked = !isUnlocked(i);
                const cleared = !!S.cleared[l.id];
                const isCur = l.id === cur.id && !cleared;
                const state = locked ? "locked" : cleared ? "cleared" : isCur ? "current" : "open";
                const label = `Stage ${l.id}, ${l.short}${l.boss ? ", boss" : ""}, ${state}`;
                return `
                <li class="stop">
                  ${isCur ? `<span class="player">${spriteSvg()}</span>` : ""}
                  <button class="node node--${state}${l.boss ? " node--boss" : ""}" data-id="${l.id}" aria-label="${esc(label)}">
                    <span class="block" aria-hidden="true">${locked ? '<i class="lock"></i>' : cleared ? '<i class="flag"></i>' : l.boss ? "!" : l.id.split("-")[1]}</span>
                    <span class="node-label"><b>${l.id}</b>${esc(l.short)}</span>
                  </button>
                </li>`;
              }).join("")}
            </ol>
          </section>`;
        }).join("")}
        <p class="map-foot">Tip: use ← → to move, Enter to play. Hosts: <kbd>↑↑↓↓←→←→BA</kbd></p>
      </section>`;

    const nodes = [...app.querySelectorAll(".node")];
    nodes.forEach((n, idx) => {
      n.addEventListener("click", () => {
        const i = indexOf(n.dataset.id);
        if (!isUnlocked(i)) {
          SFX.locked();
          n.classList.remove("shake"); void n.offsetWidth; n.classList.add("shake");
          toast(`LOCKED · clear ${LEVELS[i - 1].id} first`);
          return;
        }
        SFX.select();
        location.hash = `#/level/${n.dataset.id}`;
      });
      n.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); nodes[Math.min(idx + 1, nodes.length - 1)].focus(); SFX.select(); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); nodes[Math.max(idx - 1, 0)].focus(); SFX.select(); }
      });
    });
    const curBtn = app.querySelector(`.node[data-id="${cur.id}"]`);
    if (curBtn) {
      curBtn.focus({ preventScroll: true });
      curBtn.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    }
    renderHud();
  }

  // ───── level blocks ─────
  function renderBlock(b, lv) {
    switch (b.type) {
      case "rule":
        return `<aside class="box box--rule"><p class="box-title pixel">${esc(b.title)}</p><p class="rule-text">${esc(b.text)}</p></aside>`;
      case "warn":
        return `<aside class="box box--warn"><p class="box-title pixel">⚠ ${esc(b.title)}</p><p>${esc(b.text)}</p></aside>`;
      case "note":
        return `<aside class="box box--note"><p class="box-title pixel">${esc(b.title)}</p><p>${esc(b.text)}</p></aside>`;
      case "list": {
        const tag = b.ordered ? "ol" : "ul";
        return `<section class="box"><p class="box-title pixel">${esc(b.title)}</p><${tag} class="loot">${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</${tag}></section>`;
      }
      case "table":
        return `<section class="box"><p class="box-title pixel">${esc(b.title)}</p>
          <div class="table-wrap"><table>
            <thead><tr>${b.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
            <tbody>${b.rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
          </table></div></section>`;
      case "copy":
        return `<section class="box box--copy"><p class="box-title pixel">${esc(b.title)}</p>
          <pre class="term"><code>${esc(b.text)}</code></pre>
          <div class="copy-row"><button class="btn btn-primary copy-btn" type="button" data-copy="${esc(b.text)}">⧉ ${esc(b.label)}</button>
          ${b.hint ? `<p class="hint">${esc(b.hint)}</p>` : ""}</div></section>`;
      case "glossary":
        return `<section class="box"><p class="box-title pixel">${esc(b.title)} · tap to flip</p>
          <div class="cards">${b.items.map(([t, d], i) => {
            const k = `${lv.id}:c${i}`;
            return `<button class="card${S.cards[k] ? " flipped" : ""}" type="button" data-card="${k}" aria-pressed="${!!S.cards[k]}">
              <span class="card-front pixel">${esc(t)}</span><span class="card-back"><b>${esc(t)}</b>${esc(d)}</span></button>`;
          }).join("")}</div></section>`;
      case "quests":
        return renderQuests(lv);
      default:
        return "";
    }
  }

  function renderQuests(lv) {
    if (!lv.quests || !lv.quests.length) return "";
    return `<section class="quests" aria-label="Quests">
      <h2 class="section-title pixel">QUESTS</h2>
      ${lv.quests.map((q, i) => {
        const k = qKey(lv, q.id);
        const on = !!S.quests[k];
        return `<article class="quest${on ? " done" : ""}${q.highlight ? " quest--hd" : ""}">
          <header class="quest-head"><span class="quest-num pixel">${pad(i + 1, 2)}</span><h3>${esc(q.title)}</h3>${q.highlight ? '<span class="tag">HACKDEV</span>' : ""}</header>
          <dl class="quest-body">
            <div><dt>DO THIS</dt><dd>${esc(q.do)}</dd></div>
            <div><dt>READY WHEN</dt><dd>${esc(q.ready)}</dd></div>
            <div><dt>IF IT FAILS</dt><dd>${esc(q.fallback)}</dd></div>
          </dl>
          ${q.links ? `<div class="links">${q.links.map(([t, u, icon]) => `<a class="btn btn-link" href="${esc(u)}" target="_blank" rel="noopener">${icon ? `<img class="link-ico" src="assets/icons/${esc(icon)}" alt="" width="22" height="22">` : ""}${esc(t)} ↗</a>`).join("")}</div>` : ""}
          <label class="tick">
            <input type="checkbox" data-quest="${k}" ${on ? "checked" : ""}>
            <span class="tick-box" aria-hidden="true"></span>
            <span class="tick-text">${esc(q.tick)}</span>
          </label>
        </article>`;
      }).join("")}
    </section>`;
  }

  function renderQuiz(lv) {
    if (!lv.quiz || !lv.quiz.length) return "";
    return `<section class="quiz" aria-label="Stage quiz">
      <h2 class="section-title pixel">? QUIZ BLOCK</h2>
      ${lv.quiz.map((z, i) => {
        const k = zKey(lv, i);
        const st = S.quiz[k];
        const done = st && st.done;
        return `<div class="quiz-q${done ? " solved" : ""}" data-quiz="${k}" data-answer="${z.answer}">
          <p class="q"><span class="pixel">Q${i + 1}</span> ${esc(z.q)}</p>
          <div class="opts">${z.options.map((o, j) => `<button class="opt${done && j === z.answer ? " right" : ""}" type="button" data-opt="${j}" ${done ? "disabled" : ""}>${String.fromCharCode(65 + j)}. ${esc(o)}</button>`).join("")}</div>
          <p class="explain" ${done ? "" : "hidden"}>✓ ${esc(z.explain)}</p>
        </div>`;
      }).join("")}
    </section>`;
  }

  function renderFinal(lv) {
    if (!lv.final) return "";
    return `<section class="final" aria-label="How far did you get">
      <h2 class="section-title pixel">HOW FAR DID YOU GET?</h2>
      <p class="muted">Every one of these is a real result. Pick the highest one that is honestly true.</p>
      <div class="ranks" role="radiogroup" aria-label="Your rank today">
        ${lv.ranks.map(([t, d], i) => `<label class="rank${S.finish.rank === i ? " picked" : ""}">
          <input type="radio" name="rank" value="${i}" ${S.finish.rank === i ? "checked" : ""}>
          <span class="rank-lv pixel">LV${i + 1}</span><span class="rank-t pixel">${esc(t)}</span><span class="rank-d">${esc(d)}</span></label>`).join("")}
      </div>
      <label class="next-label" for="next-step"><span class="pixel small">MY NEXT STEP</span>
        <span class="muted">One thing, small enough to do this week.</span></label>
      <textarea id="next-step" rows="3" maxlength="280" placeholder="e.g. Add a search box to my event list">${esc(S.finish.next)}</textarea>
    </section>`;
  }

  function renderLevel(id) {
    if (!S.started) { location.hash = "#/"; return; }
    const i = indexOf(id);
    if (i === -1) { location.hash = "#/map"; return; }
    if (!isUnlocked(i)) { toast(`LOCKED · clear ${LEVELS[i - 1].id} first`); location.hash = "#/map"; return; }
    const lv = LEVELS[i];
    const w = worldOf(lv);
    const prev = LEVELS[i - 1];
    const next = LEVELS[i + 1];
    const inlineQuests = (lv.blocks || []).some((b) => b.type === "quests");

    app.innerHTML = `
      <section class="screen level level--${w.theme}${lv.boss ? " level--boss" : ""}">
        <nav class="crumbs" aria-label="Stage navigation">
          <a href="#/map" class="btn btn-ghost">◀ MAP</a>
          <span class="pixel small">WORLD ${w.n} · ${w.name}</span>
          <span class="world-time">${w.time}</span>
        </nav>
        <header class="stage-head">
          <div class="stage-badge pixel" aria-hidden="true">${lv.boss ? "<small>BOSS</small>" : ""}${lv.id}</div>
          <div>
            <p class="eyebrow">${esc(lv.kicker)}</p>
            <h1>${esc(lv.title)}</h1>
            <p class="lead">${esc(lv.lead)}</p>
          </div>
        </header>
        <div class="meter" id="meter"></div>
        ${(lv.blocks || []).map((b) => renderBlock(b, lv)).join("")}
        ${inlineQuests ? "" : renderQuests(lv)}
        ${renderQuiz(lv)}
        ${renderFinal(lv)}
        <section class="goal" id="goal">
          <div class="flagpole" aria-hidden="true"><span class="pole"></span><span class="pflag"></span></div>
          <div class="goal-body">
            <p class="box-title pixel">CLEAR CONDITION</p>
            <p>${esc(lv.clear)}</p>
            <button class="btn btn-primary btn-xl" id="btn-clear" type="button">⚑ RAISE THE FLAG</button>
            <p class="goal-hint muted" id="goal-hint"></p>
          </div>
        </section>
        <nav class="stage-nav" aria-label="Previous and next stage">
          ${prev ? `<a class="btn btn-ghost" href="#/level/${prev.id}">◀ ${prev.id} ${esc(prev.short)}</a>` : "<span></span>"}
          ${next && isUnlocked(i + 1) ? `<a class="btn btn-ghost" href="#/level/${next.id}">${next.id} ${esc(next.short)} ▶</a>` : "<span></span>"}
        </nav>
      </section>`;

    bindLevel(lv);
    refreshLevel(lv);
    renderHud(lv.id);
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function refreshLevel(lv) {
    const p = progressOf(lv);
    const parts = [];
    if (p.qTotal) parts.push(`<span><b class="pixel">QUESTS</b> ${p.qDone}/${p.qTotal}</span>`);
    if (p.zTotal) parts.push(`<span><b class="pixel">QUIZ</b> ${p.zDone}/${p.zTotal}</span>`);
    if (lv.final) parts.push(`<span><b class="pixel">RANK</b> ${p.finalOk ? "SET" : "-"}</span>`);
    const total = p.qTotal + p.zTotal + (lv.final ? 1 : 0);
    const have = p.qDone + p.zDone + (lv.final && p.finalOk ? 1 : 0);
    document.getElementById("meter").innerHTML = `${parts.join("")}
      <div class="bar" aria-hidden="true"><span style="width:${total ? (have / total) * 100 : 100}%"></span></div>
      ${S.cleared[lv.id] ? '<span class="cleared-tag pixel">CLEARED</span>' : ""}`;
    const btn = document.getElementById("btn-clear");
    btn.disabled = !p.done;
    btn.textContent = S.cleared[lv.id] ? "⚑ FLAG RAISED · CONTINUE" : "⚑ RAISE THE FLAG";
    const hint = [];
    if (p.qDone < p.qTotal) hint.push(`${p.qTotal - p.qDone} quest${p.qTotal - p.qDone > 1 ? "s" : ""} left`);
    if (p.zDone < p.zTotal) hint.push(`${p.zTotal - p.zDone} quiz question${p.zTotal - p.zDone > 1 ? "s" : ""} left`);
    if (!p.finalOk) hint.push("pick your rank and write a next step");
    document.getElementById("goal-hint").textContent = hint.length ? `Still to do: ${hint.join(", ")}.` : "All set. Raise it!";
    document.getElementById("goal").classList.toggle("ready", p.done);
    renderHud(lv.id);
  }

  function bindLevel(lv) {
    app.querySelectorAll("[data-quest]").forEach((cb) => cb.addEventListener("change", () => {
      S.quests[cb.dataset.quest] = cb.checked;
      cb.closest(".quest").classList.toggle("done", cb.checked);
      save();
      if (cb.checked) { SFX.coin(); floatText(cb.nextElementSibling, `+${POINTS.quest}`); }
      else SFX.undo();
      refreshLevel(lv);
    }));

    app.querySelectorAll(".quiz-q").forEach((qEl) => {
      const k = qEl.dataset.quiz;
      const ans = Number(qEl.dataset.answer);
      qEl.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
        const st = S.quiz[k] || { done: false, tries: 0 };
        if (st.done) return;
        st.tries += 1;
        if (Number(b.dataset.opt) === ans) {
          st.done = true;
          b.classList.add("right");
          qEl.classList.add("solved");
          qEl.querySelectorAll(".opt").forEach((o) => { o.disabled = true; });
          qEl.querySelector(".explain").hidden = false;
          SFX.coin();
          floatText(b, `+${st.tries <= 1 ? POINTS.quizFirst : POINTS.quizRetry}`);
        } else {
          b.classList.add("wrong");
          b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
          SFX.bad();
          toast("MISS! Try another answer.");
        }
        S.quiz[k] = st;
        save();
        refreshLevel(lv);
      }));
    });

    app.querySelectorAll("[data-card]").forEach((c) => c.addEventListener("click", () => {
      const on = !c.classList.contains("flipped");
      c.classList.toggle("flipped", on);
      c.setAttribute("aria-pressed", on);
      S.cards[c.dataset.card] = on;
      save();
      SFX.select();
    }));

    app.querySelectorAll(".copy-btn").forEach((b) => b.addEventListener("click", async () => {
      const text = b.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand("copy"); } catch { ok = false; }
        ta.remove();
      }
      toast(ok ? "COPIED TO CLIPBOARD" : "Copy failed. Select the text and copy it.");
      if (ok) SFX.select();
    }));

    if (lv.final) {
      app.querySelectorAll('input[name="rank"]').forEach((r) => r.addEventListener("change", () => {
        S.finish.rank = Number(r.value);
        app.querySelectorAll(".rank").forEach((l) => l.classList.toggle("picked", l.contains(r)));
        save(); SFX.select(); refreshLevel(lv);
      }));
      const ta = document.getElementById("next-step");
      ta.addEventListener("input", () => { S.finish.next = ta.value; save(); refreshLevel(lv); });
    }

    document.getElementById("btn-clear").addEventListener("click", () => {
      if (!progressOf(lv).done) return;
      const first = !S.cleared[lv.id];
      S.cleared[lv.id] = true;
      save();
      renderHud(lv.id);
      if (lv.final) { SFX.clear(); location.hash = "#/end"; return; }
      showClear(lv, first);
    });
  }

  function showClear(lv, first) {
    const i = indexOf(lv.id);
    const next = LEVELS[i + 1];
    const p = progressOf(lv);
    const zPts = (lv.quiz || []).reduce((s, _, n) => {
      const st = S.quiz[zKey(lv, n)];
      return s + (st && st.done ? (st.tries <= 1 ? POINTS.quizFirst : POINTS.quizRetry) : 0);
    }, 0);
    const worldEnd = next && next.world !== lv.world;
    SFX.clear();
    const ov = document.createElement("div");
    ov.className = "overlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Stage clear");
    ov.innerHTML = `
      <div class="clear-box">
        <p class="pixel clear-title">${worldEnd ? `WORLD ${lv.world} CLEAR!` : "STAGE CLEAR!"}</p>
        <div class="clear-sprite">${spriteSvg("sprite sprite-jump")}</div>
        <dl class="tally">
          ${p.qTotal ? `<div><dt>QUESTS ${p.qDone} × ${POINTS.quest}</dt><dd>${p.qDone * POINTS.quest}</dd></div>` : ""}
          ${p.zTotal ? `<div><dt>QUIZ</dt><dd>${zPts}</dd></div>` : ""}
          <div><dt>FLAG BONUS</dt><dd>${first ? POINTS.clear : "-"}</dd></div>
          <div class="tally-total"><dt>SCORE</dt><dd>${pad(score(), 6)}</dd></div>
        </dl>
        ${next ? `<p class="muted">Unlocked: <b>${next.id} ${esc(next.short)}</b></p>` : ""}
        <div class="clear-actions">
          ${next ? `<a class="btn btn-primary btn-xl" href="#/level/${next.id}" id="ov-next">NEXT STAGE ▶</a>` : ""}
          <a class="btn btn-ghost" href="#/map">WORLD MAP</a>
        </div>
      </div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); window.removeEventListener("hashchange", close); };
    window.addEventListener("hashchange", close);
    ov.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); } });
    (document.getElementById("ov-next") || ov.querySelector("a")).focus();
  }

  function renderEnd() {
    if (!S.cleared["4-5"]) { location.hash = "#/map"; return; }
    const ranks = LEVELS[LEVELS.length - 1].ranks;
    const rank = S.finish.rank !== null ? ranks[S.finish.rank] : null;
    app.innerHTML = `
      <section class="screen end">
        <div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 0.35}s;--c:${["#3ecf8e", "#f2c94c", "#edf1ee", "#7d9460"][i % 4]}"></i>`).join("")}</div>
        <p class="pixel end-kicker">CONGRATULATIONS</p>
        <h1 class="pixel end-name">${esc((S.name || "PLAYER 1").toUpperCase())}</h1>
        <div class="end-sprite">${spriteSvg("sprite sprite-jump")}</div>
        <p class="end-line">AI gave you a draft. You turned it into proof.</p>
        <dl class="end-stats">
          <div><dt>FINAL SCORE</dt><dd class="pixel">${pad(score(), 6)}</dd></div>
          <div><dt>COINS</dt><dd class="pixel">x${pad(coins(), 2)}</dd></div>
          <div><dt>STAGES</dt><dd class="pixel">${clearedCount()}/${LEVELS.length}</dd></div>
          <div><dt>RANK TODAY</dt><dd class="pixel">${rank ? `LV${S.finish.rank + 1} ${esc(rank[0])}` : "-"}</dd></div>
        </dl>
        ${S.finish.next ? `<aside class="box box--rule end-next"><p class="box-title pixel">YOUR NEXT QUEST</p><p>${esc(S.finish.next)}</p></aside>` : ""}
        <p class="muted">Show what you built to one person today, and say what you would build next.</p>
        <div class="end-actions">
          <a class="btn btn-primary btn-xl" href="${LINKS.hackdevProjects}" target="_blank" rel="noopener"><img class="link-ico" src="assets/icons/hackdev.png" alt="" width="22" height="22">SHARE ON HACKDEV PROJECTS ↗</a>
          <a class="btn btn-ghost" href="${LINKS.community}" target="_blank" rel="noopener">JOIN THE COMMUNITY ↗</a>
          <a class="btn btn-ghost" href="${LINKS.hackdevEvents}" target="_blank" rel="noopener">NEXT HACKDEV EVENT ↗</a>
          <a class="btn btn-ghost" href="#/map">WORLD MAP</a>
        </div>
      </section>`;
    renderHud("END");
  }

  // ───────── router ─────────
  function route() {
    document.querySelectorAll(".overlay").forEach((o) => o.remove());
    const h = location.hash.replace(/^#\/?/, "");
    const [page, arg] = h.split("/");
    if (page === "map") renderMap();
    else if (page === "level") renderLevel(arg);
    else if (page === "end") renderEnd();
    else renderTitle();
  }

  function resetGame() {
    if (!confirm("Reset all progress? Your score, quests and quiz answers are cleared on this browser.")) return;
    const keep = { sound: S.sound, crt: S.crt };
    S = { ...defaults(), ...keep };
    save();
    document.getElementById("pause").close();
    location.hash = "#/";
    route();
    toast("GAME RESET");
  }

  // ───────── pause menu ─────────
  const pause = document.getElementById("pause");
  document.getElementById("btn-pause").addEventListener("click", () => { SFX.select(); pause.showModal(); });
  document.getElementById("opt-sound").addEventListener("click", () => { S.sound = !S.sound; save(); renderHud(); SFX.select(); });
  document.getElementById("opt-crt").addEventListener("click", () => { S.crt = !S.crt; save(); renderHud(); });
  document.getElementById("opt-map").addEventListener("click", () => { pause.close(); location.hash = S.started ? "#/map" : "#/"; });
  document.getElementById("opt-unlock").addEventListener("click", () => { pause.close(); unlockAll(); });
  document.getElementById("opt-reset").addEventListener("click", resetGame);

  function unlockAll() {
    if (S.unlockAll) { toast("ALL STAGES ALREADY UNLOCKED"); return; }
    S.unlockAll = true;
    S.started = true;
    if (!S.name) S.name = "HOST";
    save();
    SFX.unlock();
    toast("HOST MODE · ALL STAGES UNLOCKED");
    route();
  }

  // Konami code: hosts can jump to any stage.
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kPos = 0;
  document.addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kPos = k === KONAMI[kPos] ? kPos + 1 : k === KONAMI[0] ? 1 : 0;
    if (kPos === KONAMI.length) { kPos = 0; unlockAll(); }
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (!typing && (k === "p" || (k === "Escape" && !document.querySelector(".overlay") && !pause.open && location.hash.startsWith("#/level")))) {
      if (k === "Escape") { location.hash = "#/map"; return; }
      if (!pause.open) pause.showModal();
    }
  });

  window.addEventListener("hashchange", route);
  route();
})();
