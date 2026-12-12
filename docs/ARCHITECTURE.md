# Astro Dice: architecture, workflow and rules

![Architecture](architecture.png)
![Workflow](workflow.png)
![Prediction engine](engine.png)

The diagrams are drawn from code in `docs/diagrams.html` (the domain map is generated from
`js/domains.js`, so it always matches the game). Serve the folder and open that page to edit them.

## Languages and frameworks

| Layer | Technology | Why |
|---|---|---|
| Structure | HTML5 | One page; screens are layers over the 3D table |
| Style | CSS3 (grid, custom properties, keyframes, backdrop blur) | Cream tufted look, translucent panels, responsive |
| Logic | JavaScript ES2022 modules, no framework | No build step; GitHub Pages serves the files as they are |
| 3D | Three.js r170 (WebGL), vendored in `js/vendor/` | Real d12 dice, shadows, physics-style throw |
| Fonts | Uncial Antiqua, EB Garamond, Noto Sans Symbols (subset), bundled | Same look on every device, glyphs always render |
| Sound | HTML5 Audio | Named slots for your own MP3 files |
| Database | Browser localStorage behind `js/storage.js` | No server on GitHub Pages; private per device |
| Tests | Node.js built-in test runner | 11 tests for the rules engine, no dependencies |
| CI/CD | GitHub Actions → GitHub Pages | Test on every push; deploy only when tests pass |

## Modules

| File | Responsibility |
|---|---|
| `js/main.js` | State machine, screens, panel, history drawer, restart and clean-up |
| `js/dice3d.js` | Procedural tufted table, ivory dice, throw simulation, gather and idle animations |
| `js/reading.js` | `detectContext`, `rollDice`, `dignity`, `interpret` (pure functions) |
| `js/domains.js` | 11 life domains plus General, 37 sub-domains, psychology concepts and sample questions |
| `js/data.js` | 12 planets, 12 signs, 12 houses with traditional attributes |
| `js/audio.js` | Sound slots, ambient loop, mute |
| `js/storage.js` | Saved readings (`astrodice.history.v2`) and preferences |

## Game flow (state machine)

```
START ─Play─▶ ASK ─valid─▶ TABLE ─Roll/tap/Space─▶ ROLLING ─all dice rest─▶ RESULT PANEL
  ▲            ▲  └ too short: error + shake          ▲                         │ Close
  │            │                                       │                         ▼
  │            └──────────── New question ─────────────┼──────────────── TABLE (after)
  │                                                    └───────── Roll again ───┘
  └──────────── Restart game / ↺ / logo: clears everything, dice gather back ──────────
```

* **The result is decided first.** `rollDice()` uses `crypto.getRandomValues`. The throw is then simulated
  (gravity, hops, friction, bounces off the screen edges and off each other), and each die's rotation is
  worked out backwards from its final face, so the dice roll naturally and always land on that result.
* **Restarting mid-roll is safe.** `rollToken` invalidates the running roll, so nothing from it appears after a restart.
* Every reading is saved automatically and can be reopened from the history.

## How a question becomes a reading

1. **Context.** The question is matched against keywords and phrases of 37 sub-domains (see the engine diagram).
   Phrases count double, and generic "should I / when" words count less. The player can override the result
   with the Change button. If nothing matches, the reading uses *General Life Path*.
2. **Psychological lens.** Each sub-domain has a named concept with its research source, an insight and a practical tip
   (for example, *Exams → Yerkes–Dodson law and retrieval practice*).
3. **Traditional rules.**
   * Essential dignity of the planet in the sign: domicile, exaltation, detriment, fall or peregrine (Ptolemy, Lilly).
     Outer planets use their modern rulerships, and the nodes have no rulership.
   * Planet nature: benefics (Jupiter, Venus), malefics (Saturn, Mars), luminaries, nodes.
   * House: angular, succedent or cadent; the difficult places (6, 8, 12); planetary joys
     (Mercury 1st, Moon 3rd, Venus 5th, Mars 6th, Sun 9th, Jupiter 11th, Saturn 12th).
   * Relevance: whether the house is a natural house of the domain and the planet a natural significator.
4. **Tone.** The rule scores are summed and mapped to Strongly favourable, Favourable, Mixed, Challenging or Testing.
   For yes/no questions this also gives a lean (yes, no, or it depends on your choices).
5. **Text.** Theme = planet *gift* + house *through* + sign *through*. The central message is built from the same three parts.
   For example, Jupiter + 12th + Aquarius gives:
   > "Your greatest discoveries may happen when you step away from the noise and give yourself space to reflect, and dare to question conventional thinking."

## Database

```json
{ "id": "uuid", "createdAt": "2026-12-12T10:00:00.000Z",
  "question": "Should I do a PhD?", "domain": "study", "sub": "admission",
  "planet": "jupiter", "sign": "aquarius", "house": 12,
  "tone": "Favourable", "theme": "Wisdom through solitude and unconventional thinking" }
```

Only ids are stored, and the reading is rebuilt from the data files when reopened. To share history across devices,
replace the methods in `js/storage.js` with Supabase (a `readings` table with these columns plus
`user_id`, with row-level security) or Firebase Firestore. Both have browser SDKs, so this still works on GitHub Pages.

## Clean-up and restart

| Action | Clears |
|---|---|
| Restart game / ↺ / logo | Question, context override, result, panel, running roll and typed message; dice gather back to the centre |
| Close | Panel only; dice stay where they landed |
| Roll again | Result only; same question and context |
| New question | Question and context override |
| History ✕ / Clear all | One saved reading / all of them (asks first, in the page) |
