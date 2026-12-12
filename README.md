# 🔮 Astro Dice: Ask the Cosmos

An interactive astrology dice game that runs in the browser and is hosted for free on **GitHub Pages**.

1. **Ask.** Type a question. The game reads its *context* as you type: one of **11 life domains and 37 sub-domains**
   (for example *Academics › Exams & results*, *Love › Breakup & healing*, *Career › Job search*). Each sub-domain is
   linked to a real **psychology concept** with its research source.
2. **Roll.** Three ivory 12-sided dice (**Planet · Zodiac sign · House**) are thrown across a cream tufted table.
   They bounce off the screen edges and off each other, then settle on the result.
3. **Read.** A results panel explains the combination using **traditional astrology rules**
   (essential dignities, benefic/malefic planets, planetary joys, house strength). It also gives a cosmic-tone meter,
   a yes/no lean, a psychological lens with a practical tip, effects across your whole life, and a personal **central message**.

> Readings are symbolic, for fun and self-reflection. They are not predictions or professional advice.

| Ask | Roll | Read | Close |
|---|---|---|---|
| ![](report/img/p04-ask-detected.jpg) | ![](report/img/p08-rolling.jpg) | ![](report/img/p09-panel-top.jpg) | ![](report/img/p16-closed.jpg) |

---

## Quick start

The page uses JavaScript modules, so it must be opened through a local web server. Double-clicking `index.html` won't work.

```bash
# option 1: Node.js
npm start                     # → http://localhost:8080

# option 2: Python
python3 -m http.server 8080   # → http://localhost:8080
```

Run the tests (Node.js 18 or newer, no install needed):

```bash
npm test
```

## Publish on GitHub Pages

1. Create a new repository on GitHub, e.g. `astro-dice`.
2. Upload or push this folder to the `main` branch:
   ```bash
   git remote add origin https://github.com/<your-username>/astro-dice.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` runs the tests and publishes the site to
   `https://<your-username>.github.io/astro-dice/`. Every later push updates it automatically.
   If a test fails, the old version stays online.

## Add your sounds and music

The game ships **without audio files**, so you can choose your own. Put MP3 files in `assets/sounds/` using
these exact names. Any file you leave out is simply silent.

| File | Plays when |
|---|---|
| `ambient-loop.mp3` | background music, loops quietly from "Play" onwards |
| `start.mp3` | the Play button |
| `click.mp3` | ordinary buttons |
| `detect.mp3` | the question's context changes while typing |
| `error.mp3` | the question is too short |
| `dice-shake.mp3` | dice rattle before the throw |
| `dice-roll.mp3` | dice tumbling |
| `dice-hit.mp3` | a die hits an edge or another die |
| `dice-land.mp3` | each die comes to rest |
| `reveal.mp3` | the results panel opens |
| `message.mp3` | the central message starts typing |
| `close.mp3` | the panel closes |
| `reset.mp3` | restart / clear history |

There is a mute button in the top bar, and the player's choice is remembered.
See **[CUSTOMIZE.md](CUSTOMIZE.md)** for volumes, renaming and adding new sounds.

## Controls

| Action | How |
|---|---|
| Roll | **Roll** button, tap the table, or press **Space** |
| Close the reading | **Close** or **Esc**; the dice stay where they landed |
| Restart everything | **Restart game**, the ↺ button, or the *Astro Dice* logo |
| Saved readings | 📄 button: reopen, delete one, copy all as JSON, clear all |
| Change context | **Change** under *Context* on the question screen |

## Built with

| | |
|---|---|
| Languages | HTML5, CSS3, JavaScript (ES2022 modules), no framework and no build step |
| 3D | [Three.js](https://threejs.org) r170 (WebGL), bundled in `js/vendor/` |
| Fonts | Uncial Antiqua, EB Garamond, Noto Sans Symbols (subset), bundled in `assets/fonts/` (SIL OFL) |
| Sound | HTML5 Audio |
| Database | Browser `localStorage` (private to each device), behind `js/storage.js` |
| Tests | Node.js built-in test runner, 11 tests |
| Hosting | GitHub Actions → GitHub Pages |

## Project structure

```
astro-dice/
├── index.html                 page: start, ask, table, results panel, history drawer
├── css/style.css              theme: cream table, ivory buttons, dark-red ink
├── js/
│   ├── main.js                game controller (state machine, panel, history, restart)
│   ├── dice3d.js              3D table + dice + throw simulation (Three.js)
│   ├── reading.js             context detection, dice roll, astrology rules, reading text
│   ├── domains.js             11 domains / 37 sub-domains + psychology lenses + sample questions
│   ├── data.js                12 planets, 12 signs, 12 houses (traditional attributes)
│   ├── audio.js               sound file names and player
│   ├── storage.js             saved readings (database layer)
│   └── vendor/                Three.js (MIT licence)
├── assets/
│   ├── sounds/                your MP3 files (see README inside)
│   └── fonts/                 bundled fonts (see README inside)
├── tests/reading.test.mjs     unit tests for the rules engine
├── docs/
│   ├── ARCHITECTURE.md        technical design
│   ├── architecture.png       system diagram
│   ├── workflow.png           game and deployment workflow
│   ├── engine.png             domain map and scoring rules
│   └── diagrams.html          source of the diagrams
├── report/
│   ├── Astro-Dice-Report.pdf  full project report
│   ├── report.html            same report as a web page
│   └── img/                   screenshots of every phase
├── CUSTOMIZE.md               how to change music, colours, domains, meanings, rules
├── CHANGELOG.md               what changed between versions
├── .github/workflows/deploy.yml
└── package.json
```

## Documentation

* **[report/Astro-Dice-Report.pdf](report/Astro-Dice-Report.pdf):** how the game was made and how each phase works, with screenshots
* **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):** modules, state machine, rules engine, database
* **[CUSTOMIZE.md](CUSTOMIZE.md):** change sounds, colours, fonts, domains, keywords, meanings and scoring
* **[CHANGELOG.md](CHANGELOG.md):** version history

## Licences

Game code: yours to use. Three.js: MIT. Fonts: SIL Open Font License 1.1.
Any sounds you add must have licences that allow use on a public website.
