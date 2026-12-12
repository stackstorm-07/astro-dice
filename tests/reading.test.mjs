import { test } from "node:test";
import assert from "node:assert/strict";
import { SIGNS, PLANETS, HOUSES } from "../js/data.js";
import { DOMAINS, ALL_DOMAINS } from "../js/domains.js";
import { rollDice, interpret, detectContext, dignity, isYesNo } from "../js/reading.js";

const P = (id) => PLANETS.find((p) => p.id === id);
const S = (id) => SIGNS.find((s) => s.id === id);

test("each die has 12 unique, complete faces", () => {
  for (const die of [SIGNS, PLANETS, HOUSES]) {
    assert.equal(die.length, 12);
    assert.equal(new Set(die.map((f) => f.id)).size, 12);
    for (const f of die) for (const k of ["desc", "msg", "through"]) assert.ok(f[k] ?? f.gift, `${f.id}.${k}`);
  }
});

test("signs follow the classical element / modality cycle", () => {
  const el = ["Fire", "Earth", "Air", "Water"], mod = ["Cardinal", "Fixed", "Mutable"];
  SIGNS.forEach((s, i) => { assert.equal(s.element, el[i % 4]); assert.equal(s.modality, mod[i % 3]); assert.equal(s.house, i + 1); });
});

test("houses: angular / succedent / cadent and the difficult places", () => {
  assert.deepEqual(HOUSES.filter((h) => h.type === "Angular").map((h) => h.number), [1, 4, 7, 10]);
  assert.deepEqual(HOUSES.filter((h) => h.score < 0).map((h) => h.number), [6, 8, 12]);
});

test("essential dignities match the traditional table", () => {
  assert.equal(dignity(P("sun"), S("leo")).key, "domicile");
  assert.equal(dignity(P("sun"), S("aries")).key, "exaltation");
  assert.equal(dignity(P("venus"), S("pisces")).key, "exaltation");
  assert.equal(dignity(P("mars"), S("cancer")).key, "fall");
  assert.equal(dignity(P("saturn"), S("leo")).key, "detriment");
  assert.equal(dignity(P("jupiter"), S("aquarius")).key, "peregrine");
  assert.equal(dignity(P("mercury"), S("virgo")).label, "Domicile and exaltation");
  assert.equal(dignity(P("northnode"), S("gemini")).key, "none");
});

test("every sub-domain has a psychological concept, source and tip", () => {
  for (const d of ALL_DOMAINS) for (const s of d.subs) for (const k of ["concept", "source", "insight", "tip"]) assert.ok(s[k], `${d.id}/${s.id}.${k}`);
});

test("context detection picks domain and sub-domain", () => {
  const cases = {
    "Will I clear my exams this semester?": ["study", "exams"],
    "Should I apply for a master's abroad?": ["study", "admission"],
    "When will I get a job?": ["career", "jobsearch"],
    "Does my crush like me back?": ["love", "attraction"],
    "How do I move on from my ex?": ["love", "breakup"],
    "How can I stop overthinking?": ["health", "mood"],
    "Should I invest my savings now?": ["money", "income"],
    "What does today hold?": ["general", "overall"],
  };
  for (const [q, [d, s]] of Object.entries(cases)) {
    const r = detectContext(q);
    assert.deepEqual([r.domain.id, r.sub.id], [d, s], q);
  }
  assert.ok(DOMAINS.length >= 10);
});

test("yes/no questions are recognised", () => {
  assert.ok(isYesNo("Will I pass?"));
  assert.ok(!isYesNo("How can I improve?"));
});

test("rollDice is fair enough to reach every face", () => {
  const seen = new Set();
  for (let i = 0; i < 3000; i++) seen.add(rollDice().house.number);
  assert.equal(seen.size, 12);
});

test("the Aquarius + Jupiter + 12th house example", () => {
  const rd = interpret({ sign: S("aquarius"), planet: P("jupiter"), house: HOUSES[11] }, { question: "Should I do a PhD?" });
  assert.equal(rd.theme, "Wisdom through solitude and unconventional thinking");
  assert.match(rd.message, /^Your greatest discoveries may happen when you step away from the noise/);
  assert.match(rd.message, /question conventional thinking\.$/);
  assert.equal(rd.domain.id, "study");
  assert.ok(rd.significator);   // Jupiter signifies higher learning
  assert.ok(!rd.direct);        // 12th is not a study house
  assert.equal(rd.ripple.length, 5);
});

test("planetary joy adds strength", () => {
  const a = interpret({ planet: P("venus"), sign: S("gemini"), house: HOUSES[4] }, { question: "x" });
  const b = interpret({ planet: P("venus"), sign: S("gemini"), house: HOUSES[0] }, { question: "x" });
  assert.ok(a.joy && !b.joy);
  assert.ok(a.tone.score > b.tone.score);
});

test("manual domain overrides auto-detection", () => {
  const rd = interpret(rollDice(), { question: "Will I pass my exam?", domainId: "love", subId: "breakup" });
  assert.deepEqual([rd.domain.id, rd.sub.id], ["love", "breakup"]);
});
