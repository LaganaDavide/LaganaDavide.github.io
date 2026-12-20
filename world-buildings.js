// Akihabara-style street scene: skyscrapers lining a single road, neon
// signage facing -z so every panel is readable with the fixed camera.
import * as THREE from 'three';
import { KIOSKS, MONUMENT, OBELISK, STREET } from './world-data.js';

export const colliders = [];
export const triggers = [];

// Building slots drawn with GLTF models from assets3d/ (see world-assets.js)
// instead of the procedural box; their colliders are still pushed below.
// Slots chosen so no kiosk banner stands in front of the model while walking:
// bank (2, left) ends before the about kiosk (-24), bar (14, right) ends
// before the profile kiosk (-8); store (16) and pharmacy (17) sit on the
// right after the profile kiosk and end before the contacts kiosk (24).
export const GLB_SLOTS = new Set([2, 14, 16, 17]);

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
    new THREE.MeshLambertMaterial({ color: 0x1c1e30 })
  );
  base.rotation.x = -Math.PI / 2;
  scene.add(base);

  // asphalt tile from assets3d: plain surface, no markings (pedestrian street).
  // ?v= busts the browser cache after the crosswalk stripes were removed
  const roadTex = new THREE.TextureLoader().load('./assets3d/road.png?v=2');
  roadTex.colorSpace = THREE.SRGBColorSpace;
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(1, 6);
  roadTex.anisotropy = 4;
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(STREET.halfWidth * 2, L),
    new THREE.MeshLambertMaterial({ color: 0x666a8a, map: roadTex })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.01;
  scene.add(road);

  const walkW = STREET.walkOuter - STREET.halfWidth;
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(
      new THREE.PlaneGeometry(walkW, L),
      new THREE.MeshLambertMaterial({ color: 0x3a3d55 })
    );
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(side * (STREET.halfWidth + walkW / 2), 0.02, 0);
    scene.add(walk);
  }

  // pedestrian zone: no lane markings, just the neon curb strips edging the walkway
  const curbGeo = new THREE.PlaneGeometry(0.12, L);
  for (const [side, col] of [[-1, 0x00e5ff], [1, 0xff2d78]]) {
    const curb = new THREE.Mesh(
      curbGeo,
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 })
    );
    curb.rotation.x = -Math.PI / 2;
    curb.position.set(side * STREET.halfWidth, 0.025, 0);
    scene.add(curb);
  }

  // shallow neon-tinted puddles reflecting the signs
  const rand = rng(31);
  const puddleGeo = new THREE.CircleGeometry(1, 20);
  for (let i = 0; i < 14; i++) {
    const col = [0x00e5ff, 0xff2d78, 0xb967ff, 0x05ffa1][i % 4];
    const p = new THREE.Mesh(
      puddleGeo,
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07 })
    );
    p.rotation.x = -Math.PI / 2;
    const sc = 0.5 + rand() * 0.9;
    p.scale.set(sc, sc * (0.5 + rand() * 0.4), 1);
    p.position.set((rand() - 0.5) * 7, 0.015, STREET.minZ + 4 + rand() * (STREET.maxZ - STREET.minZ - 8));
    scene.add(p);
  }

  // night lighting — dark ambient base: the visible light comes from the
  // street lamps, the neon signs and the lit windows (see below)
  scene.add(new THREE.AmbientLight(0x3d4468, 0.7));
  scene.add(new THREE.HemisphereLight(0x5a64b8, 0x241d38, 0.35));
  const moon = new THREE.DirectionalLight(0xaab4ff, 0.5);
  moon.position.set(-30, 60, 20);
  scene.add(moon);
}

// ---- canvas textures --------------------------------------------------------
function windowsTexture(rand) {
  return makeTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#1d2033';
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

      // GLTF-replaced slots: the model (world-assets.js) covers this spot,
      // so skip box/trim/signs but keep the collider.
      if (GLB_SLOTS.has(bi)) {
        colliders.push({
          minX: cx - d / 2 - 0.2, maxX: cx + d / 2 + 0.2,
          minZ: cz - w / 2 - 0.2, maxZ: cz + w / 2 + 0.2
        });
        z += w + 1.5;
        bi++;
        continue;
      }

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(d, h, w),
        (() => {
          const winTex = windowsTexture(rand);
          // same texture as emissive map so the lit windows glow in the dark
          return new THREE.MeshLambertMaterial({
            map: winTex, emissiveMap: winTex,
            emissive: 0x8a94c0, emissiveIntensity: 0.5
          });
        })()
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
  createStreetProps(scene);
}

// ---- street props ---------------------------------------------------------------
function createStreetProps(scene) {
  const rand = rng(77);
  const dark = new THREE.MeshLambertMaterial({ color: 0x181a24 });

  // overhead cables strung across the street between the facades
  const cableMat = new THREE.LineBasicMaterial({ color: 0x1c1e2a });
  for (let z = STREET.minZ + 6; z < STREET.maxZ; z += 11 + rand() * 6) {
    const x0 = -STREET.walkOuter, x1 = STREET.walkOuter;
    const sag = 0.8 + rand() * 1.2;
    const y0 = 9 + rand() * 3;
    // Skip the cable where it would cross the obelisk shaft, but keep the
    // rand() calls above so the deterministic prop layout stays unchanged.
    if (Math.abs(z - OBELISK.z) >= 4) {
      const pts = [];
      for (let t = 0; t <= 1.001; t += 0.1) {
        const x = x0 + (x1 - x0) * t;
        const y = y0 - Math.sin(t * Math.PI) * sag;
        pts.push(new THREE.Vector3(x, y, z + Math.sin(t * 7) * 0.15));
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cableMat));
    }
  }

  // vending machines against the facades, each with a glowing front
  const vColors = [0xff2d78, 0x00e5ff, 0x05ffa1, 0xffd166];
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = STREET.minZ + 10 + Math.floor(i / 2) * 26 + rand() * 6;
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.7), dark);
    shell.position.y = 0.95;
    const front = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 1.3),
      new THREE.MeshBasicMaterial({ color: vColors[i % 4], transparent: true, opacity: 0.5 })
    );
    front.position.set(0, 1.1, -0.36);
    front.rotation.y = Math.PI;
    g.add(shell, front);
    g.position.set(side * (STREET.walkOuter - 0.5), 0, z);
    g.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(g);
  }

  // AC units bolted to the lower facades
  const acMat = new THREE.MeshLambertMaterial({ color: 0x232633 });
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = STREET.minZ + 5 + rand() * (STREET.maxZ - STREET.minZ - 10);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.7), acMat);
    ac.position.set(side * (STREET.walkOuter - 0.15), 2.2 + rand() * 2.5, z);
    scene.add(ac);
  }

  // trash bins with neon rings along the promenade
  for (const [z, side] of [[-41, -1], [-9, 1], [15, -1], [41, 1]]) {
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.8, 10), dark);
    bin.position.set(side * (STREET.halfWidth + 1.6), 0.4, z);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.025, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.72;
    bin.add(ring);
    scene.add(bin);
  }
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
      // warm pool of light cast by the lamp onto pole, sidewalk and asphalt
      const glow = new THREE.PointLight(0xffd9a0, 26, 15, 2);
      glow.position.set(x - side * 0.3, 4.75, z);
      scene.add(glow);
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
    const wallX = side * STREET.walkOuter; // facade plane (x = ±7)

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

    // colored light cast by the banner onto the street below
    const signLight = new THREE.PointLight(neon(i), 16, 13, 2);
    signLight.position.set(k.x, FRAME_TOP - FRAME_H - 0.4, k.z);
    scene.add(signLight);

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

  // neon frame around the billboard
  const frameMat = new THREE.MeshBasicMaterial({ color: 0xff2d78 });
  const fh = new THREE.BoxGeometry(14.4, 0.12, 0.12);
  const fv = new THREE.BoxGeometry(0.12, 5.5, 0.12);
  for (const [geo, x, y] of [
    [fh, 0, 9.7], [fh, 0, 4.3],
    [fv, -7.15, 7], [fv, 7.15, 7]
  ]) {
    const bar = new THREE.Mesh(geo, frameMat);
    bar.position.set(x, y, z + 0.08);
    scene.add(bar);
  }

  // pink light spilling from the billboard onto the street end
  const boardGlow = new THREE.PointLight(0xff2d78, 30, 22, 2);
  boardGlow.position.set(0, 6.5, z + 1.5);
  scene.add(boardGlow);

  // concrete base under the poles with hazard stripes
  for (const x of [-5, 5]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 1.0),
      new THREE.MeshLambertMaterial({ color: 0x1c1e2a }));
    base.position.set(x, 0.17, z);
    scene.add(base);
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    stripe.position.set(x, 0.28, z - 0.51);
    stripe.rotation.y = Math.PI;
    scene.add(stripe);
  }
}

// ---- easter-egg obelisk monument in the middle of the street -------------------
export function createObelisk(scene) {
  // dark stone pedestal, same palette as the monument base
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x1c1e2a });
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.4, 3), stoneMat);
  step1.position.set(OBELISK.x, 0.2, OBELISK.z);
  scene.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2), stoneMat);
  step2.position.set(OBELISK.x, 0.65, OBELISK.z);
  scene.add(step2);

  // glowing pink neon strip edging the first step
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xff2d78 });
  const stripX = new THREE.BoxGeometry(3.1, 0.12, 0.12);
  const stripZ = new THREE.BoxGeometry(0.12, 0.12, 3.1);
  for (const [geo, x, z] of [
    [stripX, OBELISK.x, OBELISK.z - 1.5],
    [stripX, OBELISK.x, OBELISK.z + 1.5],
    [stripZ, OBELISK.x - 1.5, OBELISK.z],
    [stripZ, OBELISK.x + 1.5, OBELISK.z]
  ]) {
    const strip = new THREE.Mesh(geo, stripMat);
    strip.position.set(x, 0.42, z);
    scene.add(strip);
  }

  // plaque on the -z face of the pedestal, facing the spawn side like every sign
  const plaqueTex = makeTexture(256, 80, (g, w, h) => {
    const c = hex(0xff2d78);
    g.fillStyle = '#0d0e1a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = c;
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = c;
    g.font = 'bold 34px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('IL MONUMENTO', w / 2, h / 2);
  });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.55),
    new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide })
  );
  plaque.position.set(OBELISK.x, 0.65, OBELISK.z - 1.51);
  plaque.rotation.y = Math.PI;
  scene.add(plaque);

  // warm skin-tone shaft, slightly emissive so it reads at night
  const skinMat = new THREE.MeshLambertMaterial({
    color: 0xe0a87e, emissive: 0x7a4a30, emissiveIntensity: 0.45
  });
  const pts = [
    new THREE.Vector2(0.95, 0),
    new THREE.Vector2(1.02, 1.2),   // light bulge low on the shaft
    new THREE.Vector2(0.92, 3.5),
    new THREE.Vector2(0.78, 7),
    new THREE.Vector2(0.62, 10.5),
    new THREE.Vector2(0.54, 12.5),
    new THREE.Vector2(0.5, 13)
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), skinMat);
  shaft.position.set(OBELISK.x, 0.9, OBELISK.z); // starts on top of the pedestal
  scene.add(shaft);

  // glans + the groove (corona) between shaft and head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 16), skinMat);
  head.scale.set(1, 1.25, 1);
  head.position.set(OBELISK.x, 14.35, OBELISK.z);
  scene.add(head);

  const crownMat = new THREE.MeshLambertMaterial({
    color: 0xcf9668, emissive: 0x7a4a30, emissiveIntensity: 0.45
  });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.13, 10, 24), crownMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.set(OBELISK.x, 13.75, OBELISK.z);
  scene.add(crown);

  // pink up-light at the base
  const glow = new THREE.PointLight(0xff2d78, 22, 20, 2);
  glow.position.set(OBELISK.x, 1.2, OBELISK.z);
  scene.add(glow);

  // solid collider for the pedestal + trigger zone that opens the panel
  colliders.push({
    minX: OBELISK.x - 1.6, maxX: OBELISK.x + 1.6,
    minZ: OBELISK.z - 1.6, maxZ: OBELISK.z + 1.6
  });
  triggers.push({
    minX: OBELISK.x - 3, maxX: OBELISK.x + 3,
    minZ: OBELISK.z - 3, maxZ: OBELISK.z + 3,
    id: 'obelisco'
  });
}
