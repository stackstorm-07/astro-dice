// ============================================================
//  dice3d.js — top-down 3D dice table (Three.js / WebGL)
//
//  • Tufted cream table generated procedurally (no image files).
//  • Ivory twelve-sided dice with dark-red symbols and real shadows.
//  • Roll = physics pre-simulation: gravity, hops, friction, bounces off the
//    screen edges and off each other. Rotation is then integrated BACKWARDS
//    from the chosen face, so every die rolls naturally and still lands
//    exactly on the result decided by reading.js.
// ============================================================
import * as THREE from "./vendor/three.module.min.js";

const PHI = (1 + Math.sqrt(5)) / 2;
const R = 0.62;               // die circumradius (world units)
const INR = R * 0.7947;       // inradius: centre height when resting on a face
const DT = 1 / 120;           // simulation step
const INK = "#7b1d1d";        // symbol colour (dark red)

// ---------- geometry ----------
function dodecahedronFaces(radius) {
  const a = 1 / PHI, b = PHI, V = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push(new THREE.Vector3(x, y, z));
  for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
    V.push(new THREE.Vector3(0, s1 * a, s2 * b), new THREE.Vector3(s1 * a, s2 * b, 0), new THREE.Vector3(s1 * b, 0, s2 * a));
  }
  V.forEach((v) => v.multiplyScalar(radius / Math.sqrt(3)));
  const N = [];
  for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
    N.push(new THREE.Vector3(0, s1 * PHI, s2).normalize(), new THREE.Vector3(s2, 0, s1 * PHI).normalize(), new THREE.Vector3(s1 * PHI, s2, 0).normalize());
  }
  return N.map((n) => {
    const verts = [...V].sort((p, q) => q.dot(n) - p.dot(n)).slice(0, 5);
    const center = verts.reduce((acc, v) => acc.add(v), new THREE.Vector3()).divideScalar(5);
    const up = verts[0].clone().sub(center).normalize();
    const right = new THREE.Vector3().crossVectors(up, n).normalize();
    const ang = (v) => { const d = v.clone().sub(center); return Math.atan2(d.dot(up), d.dot(right)); };
    verts.sort((p, q) => ang(p) - ang(q));
    return { normal: n, up, right, center, verts, r: verts[0].distanceTo(center) };
  });
}

// ---------- textures ----------
function faceTexture(label) {
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(S * 0.4, S * 0.35, 10, S / 2, S / 2, S * 0.7);
  grad.addColorStop(0, "#fbf8f2");
  grad.addColorStop(1, "#e4dccd");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) {             // faint resin speckle
    g.fillStyle = `rgba(150,130,110,${Math.random() * 0.08})`;
    g.fillRect(Math.random() * S, Math.random() * S, 1.5, 1.5);
  }
  const isNum = /^\d+$/.test(label);
  g.font = `${isNum ? (label.length > 1 ? 96 : 116) : 124}px ${isNum ? '"Uncial Antiqua",' : ""}"Astro Symbols","Noto Sans Symbols","Segoe UI Symbol","DejaVu Sans",serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(255,255,255,0.8)";      // engraved look: light edge below …
  g.fillText(label, S / 2 + 2, S / 2 + 10);
  g.fillStyle = INK;                          // … dark ink on top
  g.fillText(label, S / 2, S / 2 + 7);
  if (label === "6" || label === "9") g.fillRect(S / 2 - 26, S / 2 + 66, 52, 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Procedural tufted cushion: buttons on a jittered diamond lattice, puffy
 * padding between them and star-shaped pinches at each button.
 * Seamless tile (wraps on both axes).
 */
export function tuftedCanvas(size = 512, cells = 3) {
  const s = size / cells;
  const hash = (i, j, k) => { const x = Math.sin(((i + cells) % cells) * 127.1 + ((j + cells) % cells) * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x); };
  const buttons = [];                                     // two sub-lattices: corners + centres
  for (let j = -1; j <= cells; j++) for (let i = -1; i <= cells; i++) for (const o of [0, 0.5]) {
    const ii = o ? i : i, jj = o ? j : j;
    buttons.push([(i + o + (hash(ii, jj, o * 2 + 1) - 0.5) * 0.22) * s, (j + o + (hash(ii, jj, o * 2 + 2) - 0.5) * 0.22) * s, hash(ii, jj, o + 5)]);
  }
  const H = new Float32Array(size * size), A = new Float32Array(size * size), D = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let d = 1e9, ang = 0, ph = 0;
    for (const [bx, by, r] of buttons) {
      const dx = x - bx, dy = y - by, dd = dx * dx + dy * dy;
      if (dd < d) { d = dd; ang = Math.atan2(dy, dx); ph = r; }
    }
    d = Math.sqrt(d);
    const t = Math.min(d / (s * 0.46), 1);
    H[y * size + x] = 1 - (1 - t) ** 2.2;                // puffy profile
    A[y * size + x] = ang + ph * 6.283;
    D[y * size + x] = d;
  }
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d"), img = g.createImageData(size, size);
  const L = [-0.45, -0.55, 0.7];
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const nx = -(at(x + 2, y) - at(x - 2, y)) * 9, ny = -(at(x, y + 2) - at(x, y - 2)) * 9;
    const shade = (nx * L[0] + ny * L[1] + L[2]) / Math.hypot(nx, ny, 1) / Math.hypot(...L);
    const d = D[i];
    const star = Math.max(0, Math.cos(A[i] * 3)) ** 4 * Math.exp(-d / 13) * 0.6;   // folds radiating from the button
    const hole = Math.exp(-((d / 6) ** 2));
    const dark = Math.min(1, hole * 0.95 + star);
    const k = (0.5 + 0.5 * shade) * (1 - dark * 0.85) + (Math.random() - 0.5) * 0.035;
    const o = i * 4;
    img.data[o] = 250 * k; img.data[o + 1] = 242 * k; img.data[o + 2] = 230 * k * (1 - dark * 0.1); img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.filter = "blur(0.6px)";
  g.drawImage(c, 0, 0);
  return c;
}

// ---------- orientation helpers ----------
const WORLD = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
/** Quaternion that puts face i on top with its symbol upright on screen, then turns it by `yaw`. */
function faceUp(face, yaw = 0) {
  const local = new THREE.Matrix4().makeBasis(face.right, face.up, face.normal);
  const m = WORLD.clone().multiply(local.invert());
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(q);
}

// ---------- stage ----------
export class DiceTable {
  /**
   * @param {HTMLElement} host  full-screen container
   * @param {string[][]} labels one array of 12 face labels per die
   */
  constructor(host, labels) {
    this.host = host;
    this.faces = dodecahedronFaces(R);
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 200);
    this.camera.up.set(0, 0, -1);

    // Bluish ambient + warm key light gives the soft blue shadows of the reference.
    this.scene.add(new THREE.HemisphereLight(0xc4cfff, 0xa3b2ee, 0.85));
    const key = new THREE.DirectionalLight(0xfff4e4, 2.0);
    key.position.set(5, 14, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 60 });
    key.shadow.radius = 4;
    key.shadow.bias = -0.0008;
    this.scene.add(key);

    const tex = new THREE.CanvasTexture(tuftedCanvas());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 9);
    // Emissive base keeps the cream bright; the bluish ambient tints only the shadows.
    const table = new THREE.Mesh(new THREE.PlaneGeometry(64, 64),
      new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 1 }));
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);

    this.dice = labels.map((faceLabels) => this._buildDie(faceLabels));
    this.mode = "idle";
    this.resize();
    this.home();
    this.dice.forEach((d) => { d.position.copy(d.userData.home); d.quaternion.copy(faceUp(this.faces[(Math.random() * 12) | 0], (Math.random() - 0.5) * 0.6)); });
    this._onResize = () => this.resize();
    addEventListener("resize", this._onResize);
    this.last = performance.now();
    r.setAnimationLoop(() => this.tick());
  }

  _buildDie(labels) {
    const pos = [], nor = [], uv = [], geo = new THREE.BufferGeometry();
    this.faces.forEach((f, i) => {
      const toUV = (v) => { const d = v.clone().sub(f.center); return [d.dot(f.right) / (2.2 * f.r) + 0.5, d.dot(f.up) / (2.2 * f.r) + 0.5]; };
      for (let k = 1; k < 4; k++) for (const v of [f.verts[0], f.verts[k], f.verts[k + 1]]) {
        pos.push(v.x, v.y, v.z); nor.push(f.normal.x, f.normal.y, f.normal.z); uv.push(...toUV(v));
      }
      geo.addGroup(i * 9, 9, i);
    });
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, labels.map((l) => (() => { const t = faceTexture(l); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0 }); })()));
    mesh.castShadow = true;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 10), new THREE.LineBasicMaterial({ color: 0xb9ad9a, transparent: true, opacity: 0.6 })));
    this.scene.add(mesh);
    return mesh;
  }

  /** Fit the camera so the shorter screen side always shows ~8.4 units of table. */
  resize() {
    const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    const a = w / h, t = Math.tan(THREE.MathUtils.degToRad(15));
    const height = Math.max(3.7 / (t * Math.min(1, a)), 5.4 / t);   // smaller dice on wide screens
    this.camera.aspect = a;
    this.camera.position.set(0, height, 0);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.halfH = height * t;
    this.halfW = this.halfH * a;
    this.home();
  }

  /** Resting spots in a row, a little above the screen centre (above the Roll button). */
  home() {
    const gap = Math.min(1.9, this.halfW * 0.55);
    this.dice?.forEach((d, i) => { d.userData.home = new THREE.Vector3((i - 1) * gap, INR, -Math.min(1.4, this.halfH * 0.18)); });
  }

  /** Bring the dice back to their resting row (used on restart). */
  gather() {
    this.mode = "gather";
    this.anim = this.dice.map((d) => ({ fromP: d.position.clone(), fromQ: d.quaternion.clone(),
      toQ: faceUp(this.faces[(Math.random() * 12) | 0], (Math.random() - 0.5) * 0.6) }));
    this.t0 = performance.now();
  }

  shake(ms = 550) { this.mode = "shake"; return new Promise((res) => setTimeout(res, ms)); }

  /**
   * Throw the dice. results[i] = face index (0–11) that must end on top of die i.
   * onLand(i) fires as each die comes to rest. Resolves when all have stopped.
   */
  roll(results, onLand = () => {}, onHit = () => {}) {
    const n = this.dice.length, maxSteps = 4.5 / DT;
    const bx = this.halfW * 0.93 - R, bz = this.halfH * 0.9 - R;     // perspective margin
    const speed = 3.3 * Math.max(this.halfH, this.halfW * 0.8);
    const S = this.dice.map((d, i) => {
      const ang = (Math.random() - 0.5) * 1.2 + (i - 1) * 0.35;              // fan out upward
      const v = speed * (0.85 + Math.random() * 0.35);
      return { p: new THREE.Vector3((i - 1) * 0.9, 1.4 + Math.random(), bz * 0.75), v: new THREE.Vector3(Math.sin(ang) * v, 3 + Math.random() * 3, -Math.cos(ang) * v),
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), stop: -1, frames: [], dqs: [], hits: [] };
    });
    const axis = new THREE.Vector3(), tmp = new THREE.Vector3();
    for (let step = 0; step < maxSteps && S.some((s) => s.stop < 0); step++) {
      for (const s of S) {
        if (s.stop >= 0) { s.frames.push(s.p.clone()); s.dqs.push(null); continue; }
        const v = s.v, p = s.p;
        v.y -= 32 * DT;
        p.addScaledVector(v, DT);
        const grounded = p.y <= INR + 1e-3;
        if (p.y < INR) {                                                     // hop
          p.y = INR;
          if (v.y < -1.2) { v.y = -v.y * 0.42; v.x *= 0.88; v.z *= 0.88; } else v.y = 0;
        }
        const f = Math.exp(-(grounded ? 1.9 : 0.15) * DT);
        v.x *= f; v.z *= f;
        const vin = Math.hypot(v.x, v.z), hitBefore = [v.x, v.z].join();
        if (p.x > bx) { p.x = bx; v.x = -Math.abs(v.x) * 0.72; }              // screen edges
        if (p.x < -bx) { p.x = -bx; v.x = Math.abs(v.x) * 0.72; }
        if (p.z > bz) { p.z = bz; v.z = -Math.abs(v.z) * 0.72; }
        if (p.z < -bz) { p.z = -bz; v.z = Math.abs(v.z) * 0.72; }
        if (hitBefore !== [v.x, v.z].join() && vin > 3) s.hits.push(step);
        // rotation this step: rolling about (up × v) on the ground, tumbling in the air
        const hs = Math.hypot(v.x, v.z);
        let dq = null;
        if (grounded && hs > 1e-3) dq = new THREE.Quaternion().setFromAxisAngle(axis.set(v.z, 0, -v.x).normalize(), (hs / R) * DT);
        else if (!grounded) dq = new THREE.Quaternion().setFromAxisAngle(s.spin, (6 + hs / R) * DT);
        if (grounded && v.y === 0 && hs < 0.3) { v.set(0, 0, 0); s.stop = step; }
        s.frames.push(p.clone()); s.dqs.push(dq);
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {           // die–die collisions
        const a = S[i], b = S[j];
        tmp.subVectors(b.p, a.p); tmp.y = 0;
        const dist = tmp.length(), min = 2 * R * 0.95;
        if (dist > 0 && dist < min) {
          tmp.divideScalar(dist);
          a.p.addScaledVector(tmp, -(min - dist) / 2); b.p.addScaledVector(tmp, (min - dist) / 2);
          const rel = (b.v.x - a.v.x) * tmp.x + (b.v.z - a.v.z) * tmp.z;
          if (rel < 0) {
            const k = -rel * 0.85;
            if (rel < -2) a.hits.push(step);
            a.v.x -= tmp.x * k; a.v.z -= tmp.z * k; b.v.x += tmp.x * k; b.v.z += tmp.z * k;
            if (a.stop >= 0) a.stop = -1;
            if (b.stop >= 0) b.stop = -1;
          }
        }
      }
    }
    // Integrate rotation backwards from the required final face.
    S.forEach((s, i) => {
      if (s.stop < 0) s.stop = s.frames.length - 1;
      const q = faceUp(this.faces[results[i]], (Math.random() - 0.5) * 0.7);
      s.quats = new Array(s.frames.length);
      s.quats[s.frames.length - 1] = q.clone();
      for (let k = s.frames.length - 1; k > 0; k--) {
        const dq = s.dqs[k];
        q.copy(dq ? dq.clone().invert().multiply(q) : q);
        s.quats[k - 1] = q.clone();
      }
    });
    this.sim = S;
    this.onHit = onHit;
    this.lastK = -1;
    this.t0 = performance.now();
    this.mode = "roll";
    return new Promise((resolve) => {
      this._onLand = (i) => { onLand(i); if (S.every((s) => s.landed)) { this.mode = "rest"; resolve(); } };
    });
  }

  idle() { this.mode = "idle"; this.sim = null; }

  tick() {
    const now = performance.now(), dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    if (this.mode === "idle") {
      this.dice.forEach((d, i) => d.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), dt * 0.18 * (i % 2 ? -1 : 1)));
    } else if (this.mode === "shake") {
      this.dice.forEach((d) => {
        d.position.set(d.userData.home.x + (Math.random() - 0.5) * 0.16, INR + Math.random() * 0.25, d.userData.home.z + (Math.random() - 0.5) * 0.16);
        d.rotateOnWorldAxis(new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(), 0.25);
      });
    } else if (this.mode === "roll" && this.sim) {
      const k = Math.floor((now - this.t0) / 1000 / DT);
      if (this.sim.some((s) => s.hits.some((h) => h > this.lastK && h <= k))) this.onHit?.();
      this.lastK = k;
      this.sim.forEach((s, i) => {
        const j = Math.min(k, s.frames.length - 1);
        this.dice[i].position.copy(s.frames[j]);
        this.dice[i].quaternion.copy(s.quats[j]);
        if (j >= s.stop && !s.landed) { s.landed = true; this._onLand?.(i); }
      });
    } else if (this.mode === "gather") {
      const p = Math.min((now - this.t0) / 600, 1), e = 1 - (1 - p) ** 3;
      this.dice.forEach((d, i) => {
        const a = this.anim[i];
        d.position.lerpVectors(a.fromP, d.userData.home, e);
        d.position.y = INR + Math.sin(p * Math.PI) * 0.8;
        d.quaternion.slerpQuaternions(a.fromQ, a.toQ, e);
      });
      if (p >= 1) this.mode = "idle";
    }
    this.renderer.render(this.scene, this.camera);
  }
}
