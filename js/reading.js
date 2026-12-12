// ============================================================
//  reading.js — prediction engine (pure functions, no DOM)
//
//  1. detectContext(question)  → domain + sub-domain (+ psychological lens)
//  2. rollDice()               → planet, sign, house (fair crypto RNG)
//  3. interpret(roll, context) → applies traditional rules:
//       essential dignity · benefic/malefic nature · planetary joy ·
//       house strength (angular/succedent/cadent, good/difficult places) ·
//       domain houses and natural significators
// ============================================================
import { PLANETS, SIGNS, HOUSES, ELEMENTS, MODALITIES, HOUSE_TYPES, ordinal } from "./data.js";
import { DOMAINS, GENERAL, ALL_DOMAINS } from "./domains.js";

// ---------- dice ----------
function cryptoRandom() {
  const c = globalThis.crypto;
  if (c?.getRandomValues) { const a = new Uint32Array(1); c.getRandomValues(a); return a[0] / 2 ** 32; }
  return Math.random();
}
export const randomIndex = (n, rng = cryptoRandom) => Math.floor(rng() * n);

export function rollDice(rng) {
  return { planet: PLANETS[randomIndex(12, rng)], sign: SIGNS[randomIndex(12, rng)], house: HOUSES[randomIndex(12, rng)] };
}

// ---------- context detection ----------
const norm = (s) => ((s || "").toLowerCase().match(/[a-z0-9]+/g) || []).join(" ");
const WEAK = new Set(["choice", "timing"]); // generic question words: count for less

/** @returns {{domain, sub, score, matched:string[], detected:boolean}} */
export function detectContext(question) {
  const text = ` ${norm(question)} `;
  const tokens = new Set(text.trim().split(" "));
  let best = { domain: GENERAL, sub: GENERAL.subs[0], score: 0, matched: [] };
  for (const domain of DOMAINS) {
    for (const sub of domain.subs) {
      let score = 0; const matched = [];
      for (const w of sub.words) {
        const k = norm(w);
        if (k.includes(" ") ? text.includes(` ${k} `) : tokens.has(k)) { score += k.includes(" ") ? 2 : 1; matched.push(w); }
      }
      if (WEAK.has(sub.id)) score *= 0.3;
      if (score > best.score) best = { domain, sub, score, matched };
    }
  }
  return { ...best, detected: best.score > 0 };
}

export const findDomain = (id) => ALL_DOMAINS.find((d) => d.id === id) || GENERAL;
export const findSub = (domain, id) => domain.subs.find((s) => s.id === id) || domain.subs[0];

export const isYesNo = (q) => /^(will|should|is|are|can|could|do|does|did|am|shall|would|has|have|was)\b/i.test((q || "").trim());

// ---------- traditional rules ----------
export function dignity(planet, sign) {
  const p = planet.name, s = sign.name;
  if (!planet.rules.length && !planet.exalt) {
    return { key: "none", label: "No rulership", score: 0, text: `The lunar nodes rule no sign; ${p} is read through its sign and house.` };
  }
  const dom = planet.rules.includes(sign.id), ex = planet.exalt === sign.id;
  if (dom && ex) return { key: "domicile", label: "Domicile and exaltation", score: 2.5, text: `${p} both rules and is exalted in ${s}: it is at its strongest.` };
  if (dom) return { key: "domicile", label: "Domicile", score: 2, text: `${p} rules ${s}: it is at home here and works at full strength.` };
  if (ex) return { key: "exaltation", label: "Exaltation", score: 1.5, text: `${p} is exalted in ${s}: honoured, and working at its best.` };
  if (planet.detriment.includes(sign.id)) return { key: "detriment", label: "Detriment", score: -1.5, text: `${p} is in detriment in ${s}, the sign opposite its home: it works in unfamiliar territory, so effort is needed.` };
  if (planet.fall === sign.id) return { key: "fall", label: "Fall", score: -2, text: `${p} is in its fall in ${s}: weakened, its gifts arrive through humility and effort.` };
  return { key: "peregrine", label: "Peregrine", score: 0, text: `${p} has no essential dignity in ${s} (it is 'peregrine'), so it takes on the colour of its surroundings.` };
}

function tone(score) {
  const pct = Math.max(0, Math.min(1, (score + 5) / 10));
  const label = score >= 3 ? "Strongly favourable" : score >= 1 ? "Favourable" : score > -1 ? "Mixed" : score > -3 ? "Challenging" : "Testing";
  const verdict = score >= 1 ? "Leaning yes" : score <= -1 ? "Leaning no, or not yet" : "Unclear: it depends on your choices";
  return { score: Math.round(score * 10) / 10, pct, label, verdict };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const lc = (s) => s.toLowerCase();

/**
 * Build the full reading.
 * @param {{planet, sign, house}} roll
 * @param {{question:string, domainId?:string, subId?:string}} ctx  ids override auto-detection
 */
export function interpret({ planet, sign, house }, ctx = {}) {
  const question = (ctx.question || "").trim();
  const auto = detectContext(question);
  const domain = ctx.domainId ? findDomain(ctx.domainId) : auto.domain;
  const sub = ctx.subId ? findSub(domain, ctx.subId) : domain === auto.domain ? auto.sub : domain.subs[0];

  const dig = dignity(planet, sign);
  const joy = planet.joy === house.number;
  const direct = domain.houses.includes(house.number);
  const significator = domain.significators.includes(planet.id);
  const el = ELEMENTS[sign.element];

  const total = planet.score + dig.score + house.score + (joy ? 1 : 0) + (direct && domain !== GENERAL ? 0.5 : 0) + (significator ? 0.5 : 0);
  const t = tone(total);

  const rules = [
    { label: `Dignity: ${dig.label}`, text: dig.text },
    { label: "Planet nature", text: `${planet.name}: ${planet.nature}. Type: ${lc(planet.type)}.` },
    { label: "Sign qualities", text: `${sign.name} (${sign.dates}): ${sign.element}, ${sign.modality}, ${sign.polarity}, ruled by ${sign.ruler}. Temperament: ${el.temperament}. Jungian function: ${el.jung}. ${sign.modality} signs ${MODALITIES[sign.modality]}.` },
    { label: "House strength", text: `${house.name} is ${HOUSE_TYPES[house.type]}. Latin name: ${house.latin}. Hellenistic name: ${house.greek}.` +
        (house.score < 0 ? " Traditionally it is one of the difficult places (the 6th, 8th and 12th)." : "") },
  ];
  if (joy) rules.push({ label: "Planetary joy", text: `${planet.name} rejoices in the ${house.name}: this is its 'joy', a traditional bonus of strength.` });
  if (domain !== GENERAL) {
    rules.push({ label: "Relevance", text: direct
      ? `The ${house.name} is a natural house of ${lc(domain.label)} (${domain.houses.map(ordinal).join(", ")}).`
      : `The ${house.name} is not one of the natural houses of ${lc(domain.label)}, so the answer comes indirectly.` });
    if (significator) rules.push({ label: "Significator", text: `${planet.name} is a natural significator of ${lc(domain.label)}.` });
  }

  const story = [
    `${planet.name} represents ${planet.psych}. In ${sign.name}, a ${lc(sign.modality)} ${lc(sign.element)} sign, it works ${sign.style}. Through the ${house.name}, the ${house.title}, it plays out in ${house.focus}.`,
    domain === GENERAL
      ? "Your question is open, so read this as the main theme of your life right now."
      : (direct
          ? `Because the ${house.name} is a natural house of ${lc(domain.label)}, the dice speak directly to your question about ${lc(sub.label)}.`
          : `The ${house.name} is not a classic house of ${lc(domain.label)}, so the answer comes indirectly: your question about ${lc(sub.label)} is being shaped by ${house.psych}.`) +
        (significator ? ` ${planet.name} is also a natural significator of ${lc(domain.label)}, which strengthens the message.` : ""),
    `${planet.advice} Approach it the ${sign.name} way: ${sign.approach}.`,
  ];

  const ripple = [
    { label: "Relationships", text: `${sign.love}. Arena: ${house.love}.` },
    { label: "Education", text: `${sign.study}. Arena: ${house.study}.` },
    { label: "Career", text: `${sign.career}. Arena: ${house.career}.` },
    { label: "Personal growth", text: `${cap(house.growth)}, through ${sign.through}.` },
    { label: "Challenges", text: `Watch for ${sign.shadow}, and for ${planet.shadow}.` },
  ];

  return {
    question, domain, sub, detected: !ctx.domainId && auto.detected, matched: auto.matched,
    yesNo: isYesNo(question),
    theme: `${planet.gift} through ${house.through} and ${sign.through}`,
    message: `${planet.msg} ${house.msg}, ${sign.msg}.`,
    tone: t, dignity: dig, joy, direct, significator, rules, story, ripple,
    lens: { concept: sub.concept, source: sub.source, insight: sub.insight, tip: sub.tip },
    disclaimer: "Astrology dice give a symbolic reading for reflection, not a guaranteed prediction. For health, money or legal matters, talk to a qualified professional.",
  };
}
