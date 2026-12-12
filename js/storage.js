// ============================================================
//  storage.js — the "database" layer
//  GitHub Pages serves only static files, so readings are stored in the
//  player's browser (localStorage), private to that device.
//  All access goes through this module, so it can later be swapped for a
//  cloud database (Supabase / Firebase) without touching the game code.
//  Storage may be unavailable (private mode, sandboxed frames): every call
//  is wrapped so the game keeps working without it.
// ============================================================
const KEY = "astrodice.history.v2";
const MAX_ITEMS = 100;

function read() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; }
  catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}

export const db = {
  /** All readings, newest first. */
  all: read,

  /**
   * Record shape:
   * { id, createdAt, question, domain, sub, planet, sign, house, tone, theme }
   * Only ids are stored; the full text is rebuilt from data.js on demand.
   */
  add(record) {
    const item = { id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()), createdAt: new Date().toISOString(), ...record };
    write([item, ...read()].slice(0, MAX_ITEMS));
    return item;
  },
  remove(id) { write(read().filter((r) => r.id !== id)); },
  clear() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
  count() { return read().length; },
  toJSON() { return JSON.stringify(read(), null, 2); },
};

/** Small key/value settings (mute etc.). */
export const prefs = {
  get(k, d) { try { const v = localStorage.getItem("astrodice." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("astrodice." + k, JSON.stringify(v)); } catch { /* ignore */ } },
};
