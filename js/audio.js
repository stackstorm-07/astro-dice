// ============================================================
//  audio.js — sound manager
//  Put your own files in assets/sounds/ with exactly these names.
//  A missing file is skipped silently; the game never breaks.
// ============================================================
import { prefs } from "./storage.js";

export const SOUND_FILES = {
  click:   "assets/sounds/click.mp3",        // ordinary button press
  start:   "assets/sounds/start.mp3",        // "Play" on the start screen
  detect:  "assets/sounds/detect.mp3",       // context detected / changed while typing
  error:   "assets/sounds/error.mp3",        // invalid question
  shake:   "assets/sounds/dice-shake.mp3",   // dice rattle before the throw
  roll:    "assets/sounds/dice-roll.mp3",    // dice tumbling across the table
  hit:     "assets/sounds/dice-hit.mp3",     // a die bounces off an edge
  land:    "assets/sounds/dice-land.mp3",    // each die comes to rest (3 times)
  reveal:  "assets/sounds/reveal.mp3",       // result panel opens
  message: "assets/sounds/message.mp3",      // central message is typed out
  close:   "assets/sounds/close.mp3",        // panel closed
  save:    "assets/sounds/save.mp3",         // reading saved to history
  reset:   "assets/sounds/reset.mp3",        // restart game / clear history
  ambient: "assets/sounds/ambient-loop.mp3", // background music (loops)
};

class AudioManager {
  constructor() { this.cache = {}; this.muted = prefs.get("muted", false); this.ambient = null; }

  _get(name) {
    if (!this.cache[name]) {
      const a = new Audio(SOUND_FILES[name]);
      a.preload = "auto";
      a.addEventListener("error", () => { a.dataset.missing = "1"; });
      this.cache[name] = a;
    }
    return this.cache[name];
  }

  preload() { for (const n in SOUND_FILES) if (n !== "ambient") this._get(n); }

  play(name, volume = 0.7) {
    if (this.muted || !SOUND_FILES[name]) return;
    const base = this._get(name);
    if (base.dataset.missing) return;
    const a = base.cloneNode();              // clone so overlapping plays work
    a.volume = volume;
    a.play().catch(() => {});                // autoplay block or missing file: stay silent
  }

  startAmbient() {
    if (this.muted) return;
    if (!this.ambient) { this.ambient = new Audio(SOUND_FILES.ambient); this.ambient.loop = true; this.ambient.volume = 0.22; }
    this.ambient.play().catch(() => {});
  }
  stopAmbient() { this.ambient?.pause(); }

  toggle() {
    this.muted = !this.muted;
    prefs.set("muted", this.muted);
    this.muted ? this.stopAmbient() : this.startAmbient();
    return this.muted;
  }
}

export const sound = new AudioManager();
