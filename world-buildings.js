// Akihabara-style street scene: skyscrapers lining a single road, neon
// signage facing -z so every panel is readable with the fixed camera.
import * as THREE from 'three';
import { KIOSKS, MONUMENT, STREET } from './world-data.js';

export const colliders = [];
export const triggers = [];

const NEON = [0xff2d78, 0x00e5ff, 0xffd166, 0xb967ff, 0x05ffa1];
const neon = (i) => NEON[i % NEON.length];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

function makeTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Deterministic pseudo-random so the skyline is the same every load.
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// ---- ground ----------------------------------------------------------------
export function createGround(scene) {
  const L = STREET.maxZ - STREET.minZ + 24;

  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(220, L),
    new THREE.MeshLambertMaterial({ color: 0x05060d })
  );
  base.rotation.x = -Math.PI / 2;
  scene.add(base);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(STREET.halfWidth * 2, L),
    new THREE.MeshLambertMaterial({ color: 0x0b0c14 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  scene.add(road);

  const walkW = STREET.walkOuter - STREET.halfWidth;
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(
      new THREE.PlaneGeometry(walkW, L),
      new THREE.MeshLambertMaterial({ color: 0x14161f })
    );
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(side * (STREET.halfWidth + walkW / 2), 0.02, 0);
    scene.add(walk);
  }

  // dashed center line
  const dashMat = new THREE.MeshBasicMaterial({ color: 0x9aa0b5 });
  const dashGeo = new THREE.PlaneGeometry(0.18, 1.6);
  for (let z = STREET.minZ + 2; z < STREET.maxZ; z += 4) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(0, 0.03, z);
    scene.add(d);
  }

  // night lighting
  scene.add(new THREE.AmbientLight(0x8890c0, 0.9));
  const moon = new THREE.DirectionalLight(0xaab4ff, 0.7);
  moon.position.set(-30, 60, 20);
  scene.add(moon);
}

// ---- canvas textures --------------------------------------------------------
function windowsTexture(rand) {
  return makeTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#0a0b16';
    g.fillRect(0, 0, w, h);
    const cols = 8, rows = 18;
    const cw = w / cols, ch = h / rows;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const r = rand();
        if (r < 0.45) continue;
        g.fillStyle = r < 0.75 ? '#c8d2e8' : hex(neon(Math.floor(rand() * NEON.length)));
        g.globalAlpha = 0.5 + rand() * 0.5;
        g.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
      }
    }
    g.globalAlpha = 1;
  });
}

function bannerTexture(jp, colorIdx) {
  return makeTexture(128, 512, (g, w, h) => {
    g.fillStyle = '#0d0e1a';
    g.fillRect(0, 0, w, h);
    const c = hex(neon(colorIdx));
    g.strokeStyle = c;
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = c;
    g.font = 'bold 84px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const chars = [...jp];
    const step = (h - 40) / chars.length;
    chars.forEach((ch2, i) => g.fillText(ch2, w / 2, 20 + step * (i + 0.5)));
  });
}

function billboardTexture(lines, colorIdx) {
  return makeTexture(512, 192, (g, w, h) => {
    g.fillStyle = '#0d0e1a';
    g.fillRect(0, 0, w, h);
    const c = hex(neon(colorIdx));
    g.strokeStyle = c;
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = c;
    g.textAlign = 'center';
    g.font = 'bold 64px sans-serif';
    g.fillText(lines[0], w / 2, h / 2 - (lines[1] ? 28 : 0));
    if (lines[1]) {
      g.font = 'bold 34px sans-serif';
      g.fillText(lines[1], w / 2, h / 2 + 44);
    }
  });
}

// ---- skyscrapers ------------------------------------------------------------
const BANNERS = ['アキハバラ', 'ラーメン', 'ゲーム', 'カラオケ', '寿司', 'コンビニ', '電気街', 'カフェ'];
const BILLBOARDS = ['AKIHABARA', 'TOKYO NIGHTS', '-electric town-', 'NEON CITY'];

export function createBuildings(scene) {
  const rand = rng(20261209);
  const bracketMat = new THREE.MeshLambertMaterial({ color: 0x2a2d3a });
  let bi = 0;

  for (const side of [-1, 1]) {
    let z = STREET.minZ + 2;
    while (z < STREET.maxZ - 8) {
      const w = 8 + rand() * 6;            // width along z
      const d = 10 + rand() * 4;           // depth away from the street
      const h = 16 + rand() * 26;          // height
      const cz = z + w / 2;
      const cx = side * (STREET.walkOuter + d / 2);

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(d, h, w),
        new THREE.MeshLambertMaterial({ map: windowsTexture(rand) })
      );
      box.position.set(cx, h / 2, cz);
      scene.add(box);

      // neon roof trim on the street-facing edge
      const trimMat = new THREE.MeshBasicMaterial({ color: neon(bi) });
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, w), trimMat);
      trim.position.set(cx - side * d / 2, h + 0.1, cz);
      scene.add(trim);

      // vertical Akiba sign hanging from a bracket arm on the -z face,
      // on every building so the signs read closer together down the street
      const jp = BANNERS[bi % BANNERS.length];
      const bh = Math.min(6, 0.9 * [...jp].length + 0.8);
      const signTop = Math.min(h - 1, 12);
      const sx = cx - side * (d / 2 - 1.0);
      const sz = cz - w / 2;

      // bracket arm sticking out of the facade toward -z
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.4), bracketMat);
      arm.position.set(sx, signTop, sz - 0.7);
      scene.add(arm);

      // the sign hangs from the arm, facing the camera
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, bh),
        new THREE.MeshBasicMaterial({ map: bannerTexture(jp, bi), side: THREE.DoubleSide })
      );
      sign.position.set(sx, signTop - bh / 2 - 0.1, sz - 1.3);
      sign.rotation.y = Math.PI;
      scene.add(sign);

      // rooftop billboard
      if (bi % 3 === 1) {
        const bb = new THREE.Mesh(
          new THREE.PlaneGeometry(7, 2.6),
          new THREE.MeshBasicMaterial({ map: billboardTexture([BILLBOARDS[bi % BILLBOARDS.length], ''], bi + 2), side: THREE.DoubleSide })
        );
        bb.position.set(cx, h + 2, cz - w / 2 + 0.5);
        bb.rotation.y = Math.PI;
        scene.add(bb);
      }

      colliders.push({
        minX: cx - d / 2 - 0.2, maxX: cx + d / 2 + 0.2,
        minZ: cz - w / 2 - 0.2, maxZ: cz + w / 2 + 0.2
      });

      z += w + 1.5;
      bi++;
    }
  }

  // world boundary walls (invisible)
  const X = STREET.walkOuter;
  const Z = STREET.maxZ + 2;
  colliders.push(
    { minX: -X - 40, maxX: X + 40, minZ: -Z - 2, maxZ: -Z },
    { minX: -X - 40, maxX: X + 40, minZ: Z, maxZ: Z + 2 },
    { minX: -X - 2, maxX: -X, minZ: -Z, maxZ: Z },
    { minX: X, maxX: X + 2, minZ: -Z, maxZ: Z }
  );

  createKiosks(scene);
  createStreetLamps(scene);
}

// ---- street lamps -------------------------------------------------------------
function createStreetLamps(scene) {
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x2a2d3a });
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 5, 6);
  const headMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0 });
  const headGeo = new THREE.BoxGeometry(0.5, 0.15, 0.25);
  for (const side of [-1, 1]) {
    for (let z = STREET.minZ + 8; z < STREET.maxZ; z += 16) {
      const x = side * (STREET.walkOuter - 0.4);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, 2.5, z);
      scene.add(pole);
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(x - side * 0.3, 5, z);
      scene.add(head);
    }
  }
}

// ---- info kiosks: tall vertical Akiba banners hung off the facades ----------
function createKiosks(scene) {
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x171927 });
  const armMat = new THREE.MeshLambertMaterial({ color: 0x2a2d3a });
  const FRAME_TOP = 13.0;   // banners hang well above head height
  KIOSKS.forEach((k, i) => {
    const BH = 7.5;
    const FRAME_H = BH + 0.4;
    const frameCY = FRAME_TOP - FRAME_H / 2;
    const side = Math.sign(k.x);          // -1 left row, +1 right row
    const wallX = side * STREET.walkOuter; // facade plane (x = ±11)

    // horizontal bracket arm sticking out of the facade toward the road
    const armLen = Math.abs(wallX - k.x) + 0.3;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.14, 0.14), armMat);
    arm.position.set((wallX + k.x) / 2, FRAME_TOP + 0.35, k.z);
    scene.add(arm);

    // short strap joining the arm to the top of the frame
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), armMat);
    strap.position.set(k.x, FRAME_TOP + 0.15, k.z);
    scene.add(strap);

    // dark frame slab carrying the banner
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, FRAME_H, 0.3), frameMat);
    frame.position.set(k.x, frameCY, k.z);
    scene.add(frame);

    // tall vertical banner (canvas 256x1024), facing -z toward the camera
    const tex = makeTexture(256, 1024, (g, w, h) => {
      const c = hex(neon(i));
      g.fillStyle = '#0d0e1a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = c;
      g.lineWidth = 14;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = c;
      // Japanese label, one character per line down the banner
      const chars = [...k.jp];
      const step = 640 / chars.length;
      g.font = 'bold 120px sans-serif';
      chars.forEach((ch, j) => g.fillText(ch, w / 2, 90 + step * (j + 0.5)));
      // English label at the bottom
      g.font = 'bold 40px sans-serif';
      g.fillText(k.label, w / 2, h - 110);
      g.strokeStyle = c;
      g.lineWidth = 6;
      g.strokeRect(30, h - 170, w - 60, 120);
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, BH),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    screen.position.set(k.x, frameCY, k.z - 0.16);
    screen.rotation.y = Math.PI;
    scene.add(screen);

    // thin neon strip under the frame (part of the hanging sign, not on the ground)
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.12, 0.34),
      new THREE.MeshBasicMaterial({ color: neon(i) })
    );
    glow.position.set(k.x, FRAME_TOP - FRAME_H - 0.06, k.z);
    scene.add(glow);

    // the banner hangs overhead: no ground collider needed.
    // trigger zone on the street under/around it (walk away to close the panel)
    triggers.push({
      minX: k.x - 2.5, maxX: k.x + 2.5,
      minZ: k.z - 3, maxZ: k.z + 3,
      id: k.id
    });
  });
}

// ---- monument billboard at the north end of the street -------------------------
export function createMonument(scene) {
  const z = MONUMENT.z;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 5.2),
    new THREE.MeshBasicMaterial({
      map: billboardTexture(MONUMENT.lines, 0),
      side: THREE.DoubleSide
    })
  );
  board.position.set(0, 7, z);
  board.rotation.y = Math.PI; // face the front (-z) so the text reads from the spawn side
  scene.add(board);

  const poleMat = new THREE.MeshLambertMaterial({ color: 0x2a2d3a });
  for (const x of [-5, 5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.4, 8), poleMat);
    pole.position.set(x, 2.2, z);
    scene.add(pole);
    colliders.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 });
  }
}
