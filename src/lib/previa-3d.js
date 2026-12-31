// Prévia em 3D dos produtos de PVC: monta as letras que o cliente digitou dentro de uma cena pronta.
// Baixado à parte, depois que a página aparece (ver components/art-editor.tsx).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { parse } from "opentype.js";

// Letra escolhida (LETTERS em lib/options) -> arquivo. A segunda linha usa sempre a reta, que se lê bem pequena.
const FONTS = {
  cursiva: "/fontes/pacifico.ttf",
  delicada: "/fontes/dancing-script-700.ttf",
  classica: "/fontes/playfair-display-700.ttf",
  moderna: "/fontes/montserrat-700.ttf",
  divertida: "/fontes/baloo-2-700.ttf",
  forte: "/fontes/oswald-600.ttf",
};
const SMALL = "moderna";
const fonts = {}; // já baixadas
const waiting = {};
function loadFont(id) {
  waiting[id] ??= fetch(FONTS[id])
    .then((r) => {
      if (!r.ok) throw new Error("fonte " + id);
      return r.arrayBuffer();
    })
    .then((b) => void (fonts[id] = parse(b)));
  waiting[id].catch(() => delete waiting[id]);
  return waiting[id];
}

const matte = (color, roughness = 0.95) => new THREE.MeshStandardMaterial({ color, roughness });
const isGold = (c) => /dourad|ouro/i.test(c.name);
const metal = (color) => new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: 0.32 });
const paint = (c) => (isGold(c) ? metal(0xd8a53a) : /prata|pratead/i.test(c.name) ? metal(0xc6cbd0) : matte(c.hex, 0.42));
function isLight(c) {
  const n = parseInt(c.hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 170;
}

/** Algumas fontes têm contornos que cruzam com eles mesmos (o B, o 1). Separa cada cruzamento para o miolo sair certo. */
function untangle(p) {
  const n = p.length;
  for (let i = 0; i < n - 2; i++) {
    const a = p[i], b = p[i + 1], rx = b.x - a.x, ry = b.y - a.y;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = p[j], d = p[(j + 1) % n], sx = d.x - c.x, sy = d.y - c.y, k = rx * sy - ry * sx;
      if (!k) continue;
      const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / k, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / k;
      if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) continue;
      const x = new THREE.Vector2(a.x + t * rx, a.y + t * ry);
      return [...untangle([x, ...p.slice(i + 1, j + 1)]), ...untangle([...p.slice(0, i + 1), x, ...p.slice(j + 1)])];
    }
  }
  return [p];
}
function outline(sp) {
  const out = new THREE.ShapePath();
  for (const s of sp.subPaths) {
    const pts = s.getPoints(10);
    if (pts.length > 1 && pts[0].distanceTo(pts.at(-1)) < 1e-7) pts.pop();
    if (pts.length > 2) out.subPaths.push(...untangle(pts).map((l) => new THREE.Path([...l, l[0]])));
  }
  return out.toShapes(false);
}
/** Uma linha de letras em relevo, centralizada e apoiada em y = 0. */
function line(str, { font, size, depth, mat, spacing = 0 }) {
  const g = new THREE.Group();
  const k = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(str);
  let x = 0;
  glyphs.forEach((gl, i) => {
    const sp = new THREE.ShapePath();
    for (const c of gl.getPath(0, 0, size).commands) {
      if (c.type === "M") sp.moveTo(c.x, -c.y);
      else if (c.type === "L") sp.lineTo(c.x, -c.y);
      else if (c.type === "Q") sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
      else if (c.type === "C") sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
    }
    const shapes = outline(sp);
    if (shapes.length) {
      const geo = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: size * 0.008, bevelSize: size * 0.006, bevelSegments: 2, curveSegments: 10 });
      const m = new THREE.Mesh(geo, mat);
      m.position.x = x;
      g.add(m);
    }
    x += gl.advanceWidth * k + spacing + (glyphs[i + 1] ? font.getKerningValue(gl, glyphs[i + 1]) * k : 0);
  });
  const b = new THREE.Box3().setFromObject(g);
  if (b.isEmpty()) return { g, w: 0, h: 0 };
  const cx = (b.min.x + b.max.x) / 2;
  g.children.forEach((m) => { m.position.x -= cx; m.position.y -= b.min.y; });
  const out = new THREE.Group();
  out.add(g);
  return { g: out, w: b.max.x - b.min.x, h: b.max.y - b.min.y };
}

/** Parte a frase em n linhas de tamanho parecido, sem quebrar palavras. */
function wrap(str, n) {
  const words = str.split(" ");
  if (n === 1 || words.length < 2) return [str];
  let best = [str], size = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const m = Math.max(l[0].length, l[1].length);
    if (m < size) { size = m; best = l; }
  }
  return best;
}

/** O texto no maior tamanho que cabe em maxW x maxH, em 1 ou até `lines` linhas. */
function block(str, opts, maxW, maxH, lines = 1) {
  let best = null;
  for (let n = 1; n <= lines; n++) {
    const parts = wrap(str, n).map((t) => line(t, opts));
    const gap = opts.size * 0.14;
    const w = Math.max(...parts.map((p) => p.w));
    const h = parts.reduce((a, p) => a + p.h, 0) + gap * (parts.length - 1);
    const scale = w && h ? Math.min(maxW / w, maxH / h) : 1;
    if (best && scale <= best.scale * 1.15) { parts.forEach((p) => free(p.g)); continue; }
    if (best) free(best.g);
    const g = new THREE.Group();
    let y = h;
    for (const p of parts) { y -= p.h; p.g.position.y = y; g.add(p.g); y -= gap; }
    g.scale.setScalar(scale);
    best = { g, scale, h: h * scale };
  }
  return best;
}
function free(o) {
  o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
}

function box(w, h, d, mat, x, y, z, r = 0.02) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  m.position.set(x, y, z);
  return m;
}
function textured(base, amp, scale, stretch, roughness = 0.92) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = base;
  x.fillRect(0, 0, 512, 512);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1800; i++) {
    const v = r() > 0.5 ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${r() * amp * 0.55})`;
    const q = (2 + r() * 16) * scale;
    x.beginPath();
    x.ellipse(r() * 512, r() * 512, q * stretch, q, 0, 0, 7);
    x.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, roughness });
}
const wood = () => textured("#a9794c", 0.05, 0.12, 30, 0.6);
function wall(color, amp) {
  const m = textured(color, amp, 1, 1);
  m.map.repeat.set(3, 3);
  return new THREE.Mesh(new THREE.PlaneGeometry(30, 20), m);
}
function desk(s, color) {
  const w = wall(color, 0.03);
  w.position.z = -2.6;
  const m = wood();
  m.map.repeat.set(3, 2);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), m);
  d.rotation.x = -Math.PI / 2;
  s.add(w, d);
}
function vase(x, y, z, color, h) {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.3, 0], [0.4, 0.25], [0.38, 0.55], [0.2, 0.85], [0.17, 1], [0.21, 1.05]].map(([a, b]) => new THREE.Vector2(a * h, b * h));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide })));
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.quadraticCurveTo(0.16, 0.3, 0, 0.75);
  leaf.quadraticCurveTo(-0.16, 0.3, 0, 0);
  const geo = new THREE.ExtrudeGeometry(leaf, { depth: 0.008, bevelEnabled: false });
  const greens = [0x4c7a4f, 0x5d8c5a, 0x3f6b45].map((c) => matte(c, 0.7));
  for (let i = 0; i < 13; i++) {
    const m = new THREE.Mesh(geo, greens[i % 3]);
    m.position.y = h * (1 + (i % 4) * 0.09);
    m.rotation.set(Math.sin(i * 1.7) * 0.55, i * 2.4, Math.cos(i * 2.1) * 0.6);
    m.scale.setScalar(h * 0.95);
    g.add(m);
  }
  g.position.set(x, y, z);
  return g;
}

// Cada cena: `set` monta o cenário uma vez; `letters` põe em `g` o que muda e devolve o grupo de cada linha.
const SCENES = {
  letreiro: {
    cam: [1.3, 0.35, 7.3], look: [0, 0.05, 0], sun: [-3.5, 5, 6],
    set: (s) => s.add(wall("#b9b4ac", 0.05)),
    letters(g, [a, b], c, F) {
      const mat = paint(c);
      const top = block(a, { font: F.main, size: 1.5, depth: 0.16, mat }, 4.6, 2, 2);
      const sub = b ? block(b, { font: F.sans, size: 0.3, depth: 0.1, mat, spacing: 0.05 }, 4, 0.3) : null;
      const total = top.h + (sub ? sub.h + 0.24 : 0);
      top.g.position.set(0, 0.05 + total / 2 - top.h, 0.1);
      g.add(top.g);
      if (sub) { sub.g.position.set(0, 0.05 - total / 2, 0.1); g.add(sub.g); }
      return [top.g, sub?.g];
    },
  },
  plaquinha: {
    cam: [-1.1, 1.35, 6], look: [0.05, 0.78, 0], sun: [-4, 6, 5],
    set(s) {
      desk(s, "#d9d5cf");
      s.add(vase(1.95, 0, -1.5, 0xe9e4dc, 1.15), box(1.7, 0.16, 1.15, matte(0x33415c, 0.7), -1.9, 0.08, -1.45), box(1.5, 0.14, 1, matte(0xe8e2d6, 0.8), -1.85, 0.23, -1.45));
    },
    letters(g, [a, b], c, F) {
      const mat = paint(c);
      const top = block(a, { font: F.main, size: 1.05, depth: 0.2, mat }, 3.4, 1.15);
      top.g.position.set(0, 0.41, 0);
      g.add(top.g, box(3.6, 0.42, 0.42, mat, 0, 0.21, 0, 0.03));
      if (b) {
        const sub = block(b, { font: F.sans, size: 0.2, depth: 0.02, mat: matte(isLight(c) && !isGold(c) ? 0x222222 : 0xffffff, 0.5), spacing: 0.05 }, 3.2, 0.2);
        sub.g.position.set(0, 0.21 - sub.h / 2, 0.21);
        g.add(sub.g);
        return [top.g, sub.g];
      }
      return [top.g];
    },
  },
  nome: {
    cam: [1.1, 0.1, 8], look: [0, -0.35, 0], sun: [-3.5, 5, 6],
    set(s) {
      s.add(wall("#cfdcd6", 0.03), box(4.8, 0.14, 0.95, wood(), 0, -1.75, 0.5, 0.03), vase(1.95, -1.68, 0.55, 0xffffff, 0.72));
      [[0xd98c7a, 0.95], [0xe8c17a, 1.08], [0x7fa3b5, 0.88], [0xf3ede2, 1]].forEach(([k, h], i) => s.add(box(0.17, h, 0.62, matte(k, 0.8), -2.1 + i * 0.19, -1.68 + h / 2, 0.5)));
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 40, 24), matte(0xe3b7a8, 0.6));
      ball.position.set(-1, -1.44, 0.55);
      s.add(ball);
    },
    letters(g, [a], c, F) {
      const t = block(a, { font: F.main, size: 2, depth: 0.16, mat: paint(c) }, 4.6, 1.65, 2);
      t.g.position.set(0, 0.5 - t.h / 2, 0.06);
      g.add(t.g);
      return [t.g];
    },
  },
  palavra: {
    cam: [1.2, 1.7, 6.4], look: [0, 0.85, 0], sun: [-4, 6, 5],
    set(s) {
      desk(s, "#c9bfb2");
      s.add(vase(1.95, 0, -1.35, 0xf1ece4, 1.3), box(1.5, 1.9, 0.1, matte(0x2a2724, 0.6), -1.75, 0.95, -1.6), box(1.28, 1.68, 0.04, matte(0xf5f1ea), -1.75, 0.95, -1.53, 0.01));
    },
    letters(g, [a], c, F) {
      const t = block(a, { font: F.main, size: 1.75, depth: 0.34, mat: paint(c) }, 3.6, 1.5);
      t.g.position.set(0, 0.01, 0.1);
      g.add(t.g);
      return [t.g];
    },
  },
  numero: {
    cam: [1.5, 0.4, 7.6], look: [0, 0, 0], sun: [-3.5, 5, 6],
    set(s) {
      s.add(wall("#a65f45", 0.06));
      const grout = matte(0xc9b9a8);
      const row = new THREE.InstancedMesh(new THREE.BoxGeometry(16, 0.035, 0.02), grout, 19);
      const col = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.5, 0.02), grout, 19 * 11);
      const m = new THREE.Matrix4();
      let n = 0;
      for (let i = -9; i < 10; i++) {
        row.setMatrixAt(i + 9, m.makeTranslation(0, i * 0.52, 0.005));
        for (let j = -5; j < 6; j++) col.setMatrixAt(n++, m.makeTranslation(j * 1.5 + (i % 2 ? 0.75 : 0), i * 0.52 + 0.26, 0.005));
      }
      s.add(row, col);
      for (const x of [-1.8, 1.8]) for (const y of [-1.15, 1.15]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), matte("#9a9a9a", 0.42));
        p.rotation.x = Math.PI / 2;
        p.position.set(x, y, 0.22);
        s.add(p);
      }
    },
    letters(g, [a, b], c, F) {
      const mat = paint(c);
      g.add(box(4, 2.7, 0.14, matte(isGold(c) || isLight(c) ? 0x24282c : 0xf0ede6, 0.55), 0, 0, 0.13, 0.06));
      const top = block(a, { font: F.main, size: 1.75, depth: 0.16, mat }, 3.3, 1.3);
      const sub = b ? block(b, { font: F.sans, size: 0.27, depth: 0.06, mat, spacing: 0.04 }, 3.3, 0.27) : null;
      const total = top.h + (sub ? sub.h + 0.3 : 0);
      top.g.position.set(0, total / 2 - top.h, 0.21);
      g.add(top.g);
      if (sub) { sub.g.position.set(0, -total / 2, 0.21); g.add(sub.g); }
      return [top.g, sub?.g];
    },
  },
};

/** Prepara a cena no canvas. `draw` desenha um quadro só; não há animação gastando bateria. */
export async function createPreview(canvas, kind, font, onLost) {
  await Promise.all([loadFont(font), loadFont(SMALL)]);
  const def = SCENES[kind];
  const R = new THREE.WebGLRenderer({ canvas, antialias: true });
  canvas.addEventListener("webglcontextlost", onLost);
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.VSMShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 0.86;

  const s = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  s.environmentIntensity = 0.42;
  def.set(s);
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.6);
  sun.position.set(...def.sun);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 0.5, far: 20 });
  sun.shadow.radius = 4;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.0006;
  s.add(sun);
  const cam = new THREE.PerspectiveCamera(36, 4 / 3, 0.1, 60);
  const look = new THREE.Vector3(...def.look);
  cam.position.set(...def.cam).sub(look).multiplyScalar(0.82).add(look);
  cam.lookAt(look);
  cam.updateMatrixWorld();

  let letters = null;
  return {
    load: loadFont,
    draw(lines, color, font) {
      const F = { main: fonts[font], sans: fonts[SMALL] };
      let missing = false;
      const clean = lines.map(({ text }, i) => {
        const f = i ? F.sans : F.main;
        const known = [...text].filter((ch) => ch === " " || f.charToGlyphIndex(ch) > 0).join("");
        if (known !== text) missing = true;
        return known.replace(/\s+/g, " ").trim();
      });
      if (letters) { free(letters); s.remove(letters); }
      letters = new THREE.Group();
      const groups = def.letters(letters, clean.map((t, i) => t || lines[i].ghost), color, F);
      s.add(letters);
      s.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      s.updateMatrixWorld(true);
      const spots = groups.map((g, i) => {
        const b = new THREE.Box3().setFromObject(g);
        g.visible = !!clean[i];
        let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
          const v = new THREE.Vector3(x, y, z).project(cam);
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
        }
        const left = Math.max(2, (x0 + 1) * 50 - 1), top = Math.max(2, (1 - y1) * 50 - 1);
        return { x: left, y: top, w: Math.min(98, (x1 + 1) * 50 + 1) - left, h: Math.min(98, (1 - y0) * 50 + 1) - top, empty: !clean[i] };
      });
      const w = canvas.parentElement.clientWidth;
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      R.setSize(w, Math.round(w * 0.75), false);
      R.render(s, cam);
      return { spots, missing };
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
      s.environment.dispose();
      R.dispose();
      R.forceContextLoss();
    },
  };
}
