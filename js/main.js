// ============================================================
//  main.js — game controller
//
//  START → ASK (context detected live) → TABLE (ready) → ROLLING
//        → RESULT PANEL ⇄ TABLE (after: view / roll again / new question)
//  Restart (logo, ↺ or "Restart game") clears everything and returns to START.
// ============================================================
import { PLANETS, SIGNS, HOUSES } from "./data.js";
import { ALL_DOMAINS, SAMPLE_QUESTIONS } from "./domains.js";
import { rollDice, interpret, detectContext, findDomain, findSub } from "./reading.js";
import { DiceTable } from "./dice3d.js";
import { sound } from "./audio.js";
import { db } from "./storage.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- state ----------
const fresh = () => ({ screen: "start", question: "", manual: null, result: null, reading: null, busy: false, lastCtx: "" });
let state = fresh();
let rollToken = 0;
let table;

// Wait for the symbol font so the dice faces render real glyphs, then build the 3D table.
Promise.race([
  Promise.all(["124px 'Astro Symbols'", "96px 'Uncial Antiqua'"].map((f) => document.fonts.load(f, "☉♈1"))),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => {}).finally(() => {
  table = new DiceTable($("#table"), [
    PLANETS.map((p) => p.glyph),
    SIGNS.map((s) => s.glyph),
    HOUSES.map((h) => h.glyph),
  ]);
});

// ---------- screens ----------
function show(id) {
  state.screen = id;
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === "s-" + id));
}

// ---------- 1 · start ----------
$("#btn-play").addEventListener("click", () => {
  sound.play("start");
  sound.startAmbient();                 // browsers allow audio only after a user gesture
  openAsk();
});

// ---------- 2 · ask ----------
function openAsk() {
  renderIdeas();
  updateContext(true);
  show("ask");
  setTimeout(() => $("#q").focus(), 250);
}
$("#btn-ask-back").addEventListener("click", () => { sound.play("click"); show("start"); });

function renderIdeas() {
  const picks = [...SAMPLE_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 4);
  $("#ideas").innerHTML = picks.map((q) => `<button type="button" class="idea">${esc(q)}</button>`).join("");
}
$("#ideas").addEventListener("click", (e) => {
  const b = e.target.closest(".idea");
  if (!b) return;
  $("#q").value = b.textContent;
  $("#q-n").textContent = b.textContent.length;
  sound.play("click");
  updateContext();
});

let ctxTimer;
$("#q").addEventListener("input", (e) => {
  $("#q-n").textContent = e.target.value.length;
  $("#q-err").hidden = true;
  clearTimeout(ctxTimer);
  ctxTimer = setTimeout(updateContext, 220);
});

/** Show the detected (or manually chosen) domain, sub-domain and psychological lens. */
function updateContext(silent = false) {
  const q = $("#q").value;
  let domain, sub, how;
  if (state.manual) {
    domain = findDomain(state.manual.domainId); sub = findSub(domain, state.manual.subId); how = "chosen by you";
  } else {
    const d = detectContext(q);
    domain = d.domain; sub = d.sub;
    how = d.detected ? `detected from “${d.matched.slice(0, 3).join("”, “")}”` : q.trim().length > 4 ? "no specific domain found" : "";
  }
  const key = domain.id + sub.id;
  $("#ctx-main").textContent = q.trim() || state.manual ? `${domain.label} › ${sub.label}` : "Start typing and I'll read the context…";
  $("#ctx-lens").textContent = q.trim() || state.manual ? `Psychological lens: ${sub.concept}${how ? " · " + how : ""}` : "";
  if (key !== state.lastCtx && q.trim()) {
    $("#ctx-main").classList.remove("pulse"); void $("#ctx-main").offsetWidth; $("#ctx-main").classList.add("pulse");
    if (!silent) sound.play("detect", 0.4);
  }
  state.lastCtx = key;
  syncSelects(domain.id, sub.id);
}

// manual domain / sub-domain choice
$("#sel-domain").innerHTML = ALL_DOMAINS.map((d) => `<option value="${d.id}">${esc(d.label)}</option>`).join("");
function syncSelects(domainId, subId) {
  $("#sel-domain").value = domainId;
  const d = findDomain(domainId);
  $("#sel-sub").innerHTML = d.subs.map((s) => `<option value="${s.id}">${esc(s.label)}</option>`).join("");
  $("#sel-sub").value = subId;
}
$("#btn-ctx-edit").addEventListener("click", () => { $("#ctx-edit").hidden = !$("#ctx-edit").hidden; sound.play("click"); });
$("#sel-domain").addEventListener("change", (e) => { state.manual = { domainId: e.target.value, subId: findDomain(e.target.value).subs[0].id }; updateContext(); });
$("#sel-sub").addEventListener("change", (e) => { state.manual = { domainId: $("#sel-domain").value, subId: e.target.value }; updateContext(); });
$("#btn-ctx-auto").addEventListener("click", () => { state.manual = null; $("#ctx-edit").hidden = true; updateContext(); });

$("#ask-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#q").value.trim();
  if (q.length < 5) {
    $("#q-err").hidden = false;
    $("#q").classList.remove("shake"); void $("#q").offsetWidth; $("#q").classList.add("shake");
    sound.play("error");
    return;
  }
  state.question = q;
  sound.play("click");
  readyTable();
});

// ---------- 3 · table ----------
function readyTable() {
  rollToken++;
  state.result = null; state.reading = null; state.busy = false;
  $("#asked").textContent = `“${state.question}”`;
  $("#btn-roll").hidden = false;
  $("#btn-roll").disabled = false;
  $("#after").hidden = true;
  $("#hint").hidden = false;
  closePanel(true);
  show("table");
}

async function roll() {
  if (state.screen !== "table" || state.busy || state.result || !table) return;
  state.busy = true;
  const token = rollToken;
  state.result = rollDice();                         // 1. decide the result (fair crypto RNG)
  $("#btn-roll").disabled = true;
  $("#hint").hidden = true;

  sound.play("shake");
  await table.shake(550);
  if (token !== rollToken) return;
  sound.play("roll");
  const r = state.result;
  let lastHit = 0;
  await table.roll(                                  // 2. animate the dice onto that result
    [PLANETS.indexOf(r.planet), SIGNS.indexOf(r.sign), HOUSES.indexOf(r.house)],
    () => token === rollToken && sound.play("land", 0.8),
    () => { const t = performance.now(); if (t - lastHit > 120) { lastHit = t; sound.play("hit", 0.5); } },
  );
  if (token !== rollToken) return;

  state.reading = interpret(r, { question: state.question, ...(state.manual || {}) });
  db.add({ question: state.question, domain: state.reading.domain.id, sub: state.reading.sub.id,
    planet: r.planet.id, sign: r.sign.id, house: r.house.number, tone: state.reading.tone.label, theme: state.reading.theme });
  paintCount();
  state.busy = false;
  $("#btn-roll").hidden = true;
  setTimeout(() => token === rollToken && openPanel(), 450);
}
$("#btn-roll").addEventListener("click", roll);
$("#table").addEventListener("click", roll);
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && state.screen === "table" && $("#result").hidden && !["TEXTAREA", "BUTTON", "SELECT"].includes(document.activeElement.tagName)) { e.preventDefault(); roll(); }
  if (e.key === "Escape") { if (!$("#confirm").hidden) $("#confirm").hidden = true; else if (!$("#drawer").hidden) closeDrawer(); else if (!$("#result").hidden) closePanel(); }
});

$("#btn-view").addEventListener("click", () => { sound.play("click"); openPanel(true); });
$("#btn-again").addEventListener("click", () => { sound.play("click"); readyTable(); });
$("#btn-newq").addEventListener("click", () => { sound.play("click"); $("#q").value = ""; $("#q-n").textContent = "0"; state.manual = null; openAsk(); });

// ---------- 4 · result panel ----------
function openPanel(instant = false) {
  const { planet, sign, house } = state.result, rd = state.reading;
  const sec = (html, i) => `<div class="r-sec" style="animation-delay:${instant ? 0 : i * 0.18}s">${html}</div>`;
  const parts = [
    `<p class="r-ctx">${esc(rd.domain.label)} › ${esc(rd.sub.label)}</p><p class="r-q">“${esc(rd.question)}”</p>
     <h2 class="r-title" id="r-house">${house.number}. ${esc(house.title)}</h2>
     <p class="r-desc">${esc(house.desc)}</p>
     <p class="r-meta">${house.type} house · ${esc(house.latin)}</p>`,
    `<div class="r-row"><b>${esc(planet.name)}</b><span class="g">${planet.glyph}</span></div>
     <p class="r-desc">${esc(planet.desc)}</p><span class="dign">${esc(rd.dignity.label)}${rd.joy ? " · in its joy" : ""}</span>`,
    `<div class="r-row"><b>${esc(sign.name)}</b><span class="g">${sign.glyph}</span></div>
     <p class="r-desc">${esc(sign.desc)}</p><p class="r-meta">${sign.element} · ${sign.modality} · ${esc(sign.dates)}</p>`,
    `<div class="rule"></div><p class="h">Your cosmic theme</p><p class="theme">${esc(rd.theme)}</p>`,
    `<div class="tone"><p class="h">Cosmic tone: ${esc(rd.tone.label)}</p>
       <div class="meter"><i id="meter-dot"></i></div>
       <div class="meter-l"><span>Challenging</span><span>Mixed</span><span>Favourable</span></div>
       ${rd.yesNo ? `<p class="verdict">${esc(rd.tone.verdict)}</p>` : ""}</div>`,
    `<div class="rule"></div><p class="h">The reading</p><div class="story">${rd.story.map((p) => `<p>${esc(p)}</p>`).join("")}</div>`,
    `<div class="lens"><small>Psychological lens · ${esc(rd.sub.label)}</small><b>${esc(rd.lens.concept)}</b>
       <p>${esc(rd.lens.insight)}</p><p><strong>Try this:</strong> ${esc(rd.lens.tip)}</p><small>Source: ${esc(rd.lens.source)}</small></div>`,
    `<div class="rule"></div><p class="h">Across your life</p>
     <table class="ripple">${rd.ripple.map((r) => `<tr><th>${esc(r.label)}</th><td>${esc(r.text)}</td></tr>`).join("")}</table>`,
    `<div class="rule"></div><p class="h">Astrological rules applied</p>
     <div class="rules">${rd.rules.map((r) => `<details><summary>${esc(r.label)}</summary><p>${esc(r.text)}</p></details>`).join("")}</div>`,
    `<div class="rule"></div><p class="h">Your central message</p><p class="msg" id="msg"></p>
     <p class="disc">${esc(rd.disclaimer)}</p>
     <div class="share"><button class="btn small" id="btn-copy">Copy reading</button></div>`,
  ];
  $("#result-body").innerHTML = parts.map(sec).join("");
  $("#result-body").scrollTop = 0;
  $("#result").hidden = false;
  $("#after").hidden = true;
  sound.play("reveal");
  requestAnimationFrame(() => requestAnimationFrame(() => { $("#meter-dot").style.left = rd.tone.pct * 100 + "%"; }));
  typeMessage(`“${rd.message}”`, instant ? 0 : parts.length * 180);
  $("#btn-copy").addEventListener("click", copyReading);
  $("#btn-close").focus({ preventScroll: true });
}

let typeTimer;
function typeMessage(text, delay) {
  clearTimeout(typeTimer);
  const el = $("#msg");
  let i = 0;
  const step = () => {
    if (!el.isConnected) return;
    el.textContent = text.slice(0, ++i);
    if (i < text.length) typeTimer = setTimeout(step, 22); else el.classList.add("done");
  };
  typeTimer = setTimeout(() => { sound.play("message", 0.5); step(); }, delay);
}

function closePanel(silent = false) {
  if ($("#result").hidden) return;
  $("#result").hidden = true;
  clearTimeout(typeTimer);
  if (!silent) sound.play("close");
  if (state.reading) { $("#after").hidden = false; $("#hint").hidden = true; }
}
$("#btn-close").addEventListener("click", () => closePanel());

async function copyReading() {
  const { planet, sign, house } = state.result, rd = state.reading;
  const text = [
    `Astro Dice: “${rd.question}”`,
    `${rd.domain.label} › ${rd.sub.label}`,
    `${planet.name} · ${sign.name} · ${house.name} (${house.title})`,
    `Theme: ${rd.theme}`, `Cosmic tone: ${rd.tone.label}${rd.yesNo ? ` (${rd.tone.verdict})` : ""}`,
    ...rd.story, `Psychological lens: ${rd.lens.concept}. ${rd.lens.insight} Try this: ${rd.lens.tip}`,
    `“${rd.message}”`,
  ].join("\n\n");
  try { await navigator.clipboard.writeText(text); toast("Reading copied"); } catch { toast("Copy is blocked here"); }
  sound.play("click");
}

// ---------- restart: clear everything ----------
function restart() {
  rollToken++;
  sound.play("reset");
  state = fresh();
  clearTimeout(typeTimer);
  $("#result").hidden = true;
  $("#result-body").innerHTML = "";
  closeDrawer();
  $("#ask-form").reset();
  $("#q-n").textContent = "0";
  $("#q-err").hidden = true;
  $("#ctx-edit").hidden = true;
  $("#after").hidden = true;
  $("#btn-roll").hidden = false;
  table?.gather();
  show("start");
}
["#btn-restart", "#btn-restart-top", "#btn-logo"].forEach((id) => $(id).addEventListener("click", restart));

// ---------- history drawer (database UI) ----------
const byId = (list, id) => list.find((x) => x.id === id);
function paintCount() { const n = db.count(); $("#count").textContent = `${n} reading${n === 1 ? "" : "s"}`; }
function renderHistory() {
  const items = db.all();
  $("#hist").innerHTML = items.length ? items.map((r) => {
    const p = byId(PLANETS, r.planet), s = byId(SIGNS, r.sign), d = findDomain(r.domain);
    return `<li><button class="g" data-open="${esc(r.id)}" title="Open reading">${s?.glyph ?? ""}${p?.glyph ?? ""}${esc(r.house)}</button>
      <div><b>${esc(r.question)}</b><small>${esc(d.label)} · ${esc(r.tone)} · ${esc(new Date(r.createdAt).toLocaleDateString())}</small></div>
      <button data-del="${esc(r.id)}" aria-label="Delete reading">✕</button></li>`;
  }).join("") : `<li class="empty">No readings yet. Roll the dice!</li>`;
}
function openDrawer() { renderHistory(); $("#drawer").hidden = false; }
function closeDrawer() { $("#drawer").hidden = true; }
$("#btn-history").addEventListener("click", () => { sound.play("click"); openDrawer(); });
$("#btn-drawer-x").addEventListener("click", closeDrawer);
$("#hist").addEventListener("click", (e) => {
  const del = e.target.closest("[data-del]")?.dataset.del;
  if (del) { db.remove(del); renderHistory(); paintCount(); sound.play("click"); return; }
  const open = e.target.closest("[data-open]")?.dataset.open;
  const r = open && db.all().find((x) => x.id === open);
  if (r) {                                          // rebuild a saved reading from its ids
    const result = { planet: byId(PLANETS, r.planet), sign: byId(SIGNS, r.sign), house: HOUSES[r.house - 1] };
    if (!result.planet || !result.sign || !result.house) return;
    rollToken++;
    state.question = r.question;
    state.result = result;
    state.reading = interpret(result, { question: r.question, domainId: r.domain, subId: r.sub });
    $("#asked").textContent = `“${r.question}”`;
    $("#btn-roll").hidden = true; $("#hint").hidden = true;
    show("table");
    closeDrawer();
    openPanel(true);
  }
});
$("#btn-copy-all").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(db.toJSON()); toast("History copied as JSON"); } catch { toast("Copy is blocked here"); }
});
$("#btn-clear").addEventListener("click", () => { $("#confirm").hidden = false; $("#confirm-no").focus(); });
$("#confirm-no").addEventListener("click", () => { $("#confirm").hidden = true; });
$("#confirm-yes").addEventListener("click", () => {
  db.clear(); $("#confirm").hidden = true; renderHistory(); paintCount(); sound.play("reset"); toast("History cleared");
});

// ---------- sound toggle ----------
function paintSound() { $("#snd-on").toggleAttribute("hidden", sound.muted); $("#snd-off").toggleAttribute("hidden", !sound.muted); }
$("#btn-sound").addEventListener("click", () => { sound.toggle(); paintSound(); });

// ---------- toast ----------
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
}

paintSound();
paintCount();
sound.preload();
window.__astro = { get state() { return state; } }; // handle for automated tests
