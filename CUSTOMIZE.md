# Customising Astro Dice

Everything below is a small edit to a text file. After a change, reload the page (`npm start`),
run `npm test`, then push to GitHub to update the live site.

---

## 1. Music and sound effects

**Add sounds.** Copy MP3 files into `assets/sounds/` using the names in the README table. Nothing else is needed.

**Change a file name or add a new sound.** Edit `SOUND_FILES` in `js/audio.js`:

```js
export const SOUND_FILES = {
  click:   "assets/sounds/click.mp3",
  ...
  ambient: "assets/sounds/my-space-music.mp3",   // ← your own file name
};
```

To play a new sound somewhere, add a line such as `whoosh: "assets/sounds/whoosh.mp3",` and call
`sound.play("whoosh")` in `js/main.js` at the moment you want it.

**Volumes.**
* Background music: `this.ambient.volume = 0.22;` in `js/audio.js` (0 = silent, 1 = full).
* Each effect: the second argument of `sound.play(name, volume)`, e.g. `sound.play("land", 0.8)` in `js/main.js`.

**Start muted by default:** in `js/audio.js` change `prefs.get("muted", false)` to `prefs.get("muted", true)`.

**Tips:** keep effects short (under 0.5 s) and small (under 200 KB). Make the ambient loop seamless.
Browsers only allow sound after the first tap, which is why music starts when the player presses **Play**.

---

## 2. Colours

All page colours are variables at the top of `css/style.css`:

```css
--cream: #efe8dd;   /* page background */
--ink:   #3b3531;   /* text */
--red:   #7b1d1d;   /* accent: titles, symbols, highlights */
--blue:  #5b6fae;   /* favourable end of the tone meter, focus ring */
--btn:   #fbfaf7;   /* buttons */
```

**3D dice and table** (in `js/dice3d.js`):
* Symbol colour on the dice: `const INK = "#7b1d1d";`
* Dice body: the two colours in `faceTexture()`: `#fbf8f2` (light) and `#e4dccd` (shadow side)
* Table cushion colour: the numbers `250, 242, 230` in `tuftedCanvas()` (red, green, blue)
* Cushion size: `tex.repeat.set(9, 9)` (smaller numbers give bigger cushions)
* Shadow tint: `HemisphereLight(0xc4cfff, ...)` (bluish shadows like the reference photo)

---

## 3. Fonts

`css/style.css` defines `--display` (titles and buttons, *Uncial Antiqua*) and `--body` (text, *EB Garamond*).
To use another Google Font, download its `.woff2` file into `assets/fonts/`, add an `@font-face` rule like the existing
ones, and change the variable.

---

## 4. Domains, sub-domains and keyword detection (`js/domains.js`)

**Teach the detector new words.** Add them to a sub-domain's `words` list. Phrases with spaces count double.

```js
{ id: "exams", label: "Exams & results",
  words: ["exam", "exams", "test", "marks", "neet", "jee", ...,  "viva", "practical exam"],
```

**Add a sub-domain.** Copy an existing one inside a domain's `subs` list and fill in every field:

```js
{ id: "longdistance", label: "Long-distance relationship",
  words: ["long distance", "ldr", "different city", "far away"],
  concept: "Idealisation in long-distance relationships", source: "Stafford & Merolla, 2007",
  insight: "Partners apart tend to idealise each other; regular, honest updates keep expectations real.",
  tip: "Schedule one video call a week about ordinary life, not just feelings." },
```

**Add a whole domain.** Copy a domain block. Choose its traditional `houses` (most relevant first) and
`significators` (planet ids from `js/data.js`). The tests check that every sub-domain has `concept`, `source`,
`insight` and `tip`.

**Sample questions** on the Ask screen: edit `SAMPLE_QUESTIONS` at the bottom of the file.

---

## 5. Meanings of planets, signs and houses (`js/data.js`)

Each face has short texts you can rewrite:

| Field | Used for |
|---|---|
| `desc` | the one-line meaning in the results panel |
| `psych`, `advice`, `shadow` (planets) | the reading paragraphs and challenges |
| `style`, `approach`, `love`, `study`, `career` (signs) | the reading and the "Across your life" table |
| `gift` / `through` | the cosmic theme, e.g. *Wisdom through solitude and unconventional thinking* |
| `msg` | the three parts of the central message |

Keep the traditional facts (`rules`, `exalt`, `detriment`, `fall`, `joy`, `element`, `modality`) as they are.
The tests compare them with the classical tables.

---

## 6. Scoring rules (`js/reading.js` and `js/data.js`)

* Planet nature: `score` on each planet in `data.js` (Jupiter 2, Venus 1.5, …, Saturn −1.5).
* Dignity values: `dignity()` in `reading.js` (domicile 2, exaltation 1.5, detriment −1.5, fall −2).
* House strength: `score:` in the `HOUSES` map in `data.js`.
* Tone labels and thresholds: `tone()` in `reading.js`.

---

## 7. Game behaviour

| Want to… | Change |
|---|---|
| Throw harder or softer | `const speed = 3.3 * …` in `roll()` in `js/dice3d.js` |
| More or less friction | `Math.exp(-(grounded ? 1.9 : 0.15) * DT)` in `js/dice3d.js` |
| Bigger dice | `const R = 0.62;` in `js/dice3d.js` |
| Longer shake before the throw | `table.shake(550)` in `js/main.js` (milliseconds) |
| Faster or slower message typing | `setTimeout(step, 22)` in `typeMessage()` in `js/main.js` |
| Keep more saved readings | `MAX_ITEMS = 100` in `js/storage.js` |
| Minimum question length | `q.length < 5` in `js/main.js` |

---

## 8. Cloud database (optional)

Readings are saved only in each player's browser. To share them across devices, sign up for
[Supabase](https://supabase.com), create a table `readings` with the columns listed in `docs/ARCHITECTURE.md`
plus `user_id`, turn on row-level security, and change the methods `add`, `all`, `remove` and `clear` in
`js/storage.js` to call the Supabase JavaScript client. No other file needs to change.
