// Wandering street NPCs: humans and cats patrolling back and forth
// along lanes of the street. Even-indexed NPCs are humans, odd-indexed
// ones are cats. Front of both models faces -z.
import * as THREE from 'three';

// human palette: neon accent colour shared by wireframe edges / trim
const NPC_COLORS = [0xb967ff, 0x05ffa1, 0xffd166, 0x00e5ff];
// deterministic per-human-index variety: skin, hair and clothing tones
const SKINS = [0xf2c9a0, 0xe0ac69, 0xc68642, 0x8d5524];
const HAIRS = [0x241d33, 0x4a2c1a, 0x8a8a96, 0x14121f];
const CLOTHES = [0x3d4d8f, 0x8f4d6e, 0x4d8f6e, 0x8f7a4d];
const EYE = new THREE.MeshBasicMaterial({ color: 0x14121f });

// cat coat palette: main fur, darker markings, pale trim (muzzle/paws/tail tip)
const COATS = [
  { main: 0xdd7a2e, mark: 0x9a4d14, trim: 0xf6e3c5, eye: 0x00e5ff },              // ginger
  { main: 0x23232f, mark: 0x45455c, trim: 0x9aa0b4, eye: 0xffd166 },              // black
  { main: 0x8b8fa3, mark: 0x55596b, trim: 0xe8e9ef, eye: 0x05ffa1 },              // grey
  { main: 0xefede4, mark: 0xcac3b2, trim: 0xffffff, eye: 0x00e5ff },              // white
  { main: 0xf3ead9, mark: 0xdd7a2e, trim: 0x2b2b33, eye: 0xffd166, calico: true }, // calico-ish
  { main: 0x8a5a34, mark: 0x4f3018, trim: 0xd9b98a, eye: 0x05ffa1 },              // brown tabby
];
const NEON = [0xb967ff, 0x05ffa1, 0xffd166, 0x00e5ff]; // wireframe edges / collar
const NOSE = new THREE.MeshBasicMaterial({ color: 0xff5d8f });
const WHISKERS = new THREE.LineBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.75 });

// a box with its top edge pinched in reads as a triangle ear
function earGeometry(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    if (pos.getY(j) > 0) pos.setX(j, pos.getX(j) * 0.08);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Deterministic scattered start along [from, to]: a golden-ratio
// fractional hash of the NPC index spreads starts along the lane, and
// stays stable across reloads (no random calls).
function startZ(s, i) {
  const frac = ((i + 1) * 0.6180339887498949) % 1;
  return s.from + frac * (s.to - s.from);
}

// Human wireframe pedestrian. `i` is the overall NPC index, `humanIndex`
// counts only humans (0, 1, 2, ...) so colour variety cycles fully.
function createHuman(scene, s, i, humanIndex) {
  const group = new THREE.Group();
  const clothMat = new THREE.MeshBasicMaterial({ color: CLOTHES[humanIndex % CLOTHES.length] });
  const skinMat = new THREE.MeshBasicMaterial({ color: SKINS[humanIndex % SKINS.length] });
  const hairMat = new THREE.MeshBasicMaterial({ color: HAIRS[(humanIndex * 2 + 1) % HAIRS.length] });
  const pantsMat = new THREE.MeshBasicMaterial({ color: 0x2a2d40 });
  const color = NPC_COLORS[humanIndex % NPC_COLORS.length];
  const accent = new THREE.MeshBasicMaterial({ color });
  const edge = new THREE.LineBasicMaterial({ color });

  const nb = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  // torso, head (skin), hair, eyes (front is -z)
  nb(0.55, 0.7, 0.36, clothMat, 0, 0.85, 0);
  nb(0.38, 0.38, 0.38, skinMat, 0, 1.42, 0);
  nb(0.42, 0.12, 0.42, hairMat, 0, 1.6, 0);                   // hair
  nb(0.06, 0.05, 0.02, EYE, -0.08, 1.45, -0.2);               // eye L
  nb(0.06, 0.05, 0.02, EYE, 0.08, 1.45, -0.2);                // eye R
  nb(0.57, 0.06, 0.38, accent, 0, 1.17, 0);                   // collar stripe

  // per-human deterministic variation: hat, bag or backpack
  const accessory = humanIndex % 3;
  if (accessory === 0) {
    nb(0.46, 0.08, 0.46, accent, 0, 1.7, 0);               // flat hat brim
    nb(0.3, 0.12, 0.3, hairMat, 0, 1.78, 0);                 // hat top
  } else if (accessory === 1) {
    nb(0.14, 0.2, 0.16, accent, 0.34, 0.62, 0);            // shoulder bag
  } else {
    nb(0.34, 0.36, 0.14, accent, 0, 0.9, 0.25);            // backpack
  }

  for (const [w, h, d, x, y] of [[0.55, 0.7, 0.36, 0, 0.85], [0.38, 0.38, 0.38, 0, 1.42]]) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), edge);
    e.position.set(x, y, 0);
    group.add(e);
  }

  // limbs on pivot groups so they can swing while walking
  const limb = (w, h, d, x, y, m) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.y = -h / 2;
    g.add(mesh);
    group.add(g);
    return g;
  };
  const nb2 = (parent, w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const armL = limb(0.12, 0.55, 0.12, -0.35, 1.14, clothMat);
  const armR = limb(0.12, 0.55, 0.12, 0.35, 1.14, clothMat);
  const legL = limb(0.16, 0.5, 0.18, -0.15, 0.5, pantsMat);
  const legR = limb(0.16, 0.5, 0.18, 0.15, 0.5, pantsMat);
  for (const a of [armL, armR]) {
    nb2(a, 0.11, 0.09, 0.11, skinMat, 0, -0.58, 0);          // hand
  }
  for (const l of [legL, legR]) {
    nb2(l, 0.18, 0.09, 0.26, EYE, 0, -0.48, -0.03);          // shoe, toe -z
  }

  // deterministic height/build variation, kept subtle
  group.scale.set(0.95 + (humanIndex % 3) * 0.05, 0.94 + (humanIndex % 5) * 0.04, 1);

  group.position.set(s.x, 0, startZ(s, i));
  group.rotation.y = Math.PI; // initial dir is +1, so face +z (front is -z)
  scene.add(group);
  return {
    ...s, kind: 'human', isCat: false, group, dir: 1,
    phase: i * 1.7, seed: i * 1.37, armL, armR, legL, legR,
  };
}

// Cat wireframe feline. `i` is the overall NPC index, `catIndex` counts
// only cats (0, 1, 2, ...) so all six coats cycle through the street.
function createCat(scene, s, i, catIndex) {
  const coat = COATS[catIndex % COATS.length];
  const neon = NEON[catIndex % NEON.length];
  const furMat = new THREE.MeshBasicMaterial({ color: coat.main });
  const markMat = new THREE.MeshBasicMaterial({ color: coat.mark });
  const trimMat = new THREE.MeshBasicMaterial({ color: coat.trim });
  const eyeMat = new THREE.MeshBasicMaterial({ color: coat.eye });
  const collarMat = new THREE.MeshBasicMaterial({ color: neon });
  const edgeMat = new THREE.LineBasicMaterial({ color: neon });
  const group = new THREE.Group();

  const box = (parent, w, h, d, m, x, y, z, edges = false) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    if (edges) {
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeMat));
    }
    parent.add(mesh);
    return mesh;
  };

  // body: low and long along z (head at -z, tail at +z), wider haunches
  box(group, 0.34, 0.3, 0.62, furMat, 0, 0.32, 0.02, true);
  box(group, 0.1, 0.22, 0.28, furMat, -0.17, 0.3, 0.16);
  box(group, 0.1, 0.22, 0.28, furMat, 0.17, 0.3, 0.16);

  // deterministic markings: tabby bands, or calico patches
  const off = ((catIndex % 3) - 1) * 0.05;
  if (coat.calico) {
    box(group, 0.36, 0.06, 0.22, markMat, 0, 0.46, 0.1 + off);
    box(group, 0.04, 0.18, 0.24, trimMat, catIndex % 2 ? -0.17 : 0.17, 0.34, -0.05 + off);
    box(group, 0.04, 0.14, 0.18, markMat, catIndex % 2 ? 0.17 : -0.17, 0.3, 0.2 - off);
  } else {
    for (const dz of [-0.14, 0.02, 0.18]) {
      box(group, 0.37, 0.07, 0.07, markMat, 0, 0.44, dz + off);
    }
  }

  // neon collar + glowing bell where head meets body
  box(group, 0.32, 0.24, 0.06, collarMat, 0, 0.4, -0.28);
  box(group, 0.07, 0.07, 0.03, eyeMat, 0, 0.25, -0.3);

  // head on a neck pivot so it can bob and look around (front is -z)
  const head = new THREE.Group();
  head.position.set(0, 0.42, -0.34);
  group.add(head);
  box(head, 0.34, 0.3, 0.3, furMat, 0, 0.02, 0, true);
  box(head, 0.2, 0.14, 0.1, trimMat, 0, -0.05, -0.16);          // muzzle
  box(head, 0.06, 0.04, 0.02, NOSE, 0, -0.02, -0.22);           // nose
  box(head, 0.05, 0.06, 0.02, eyeMat, -0.08, 0.06, -0.16);      // glowing eye L
  box(head, 0.05, 0.06, 0.02, eyeMat, 0.08, 0.06, -0.16);       // glowing eye R

  // triangle ears on pivots so they can twitch
  const ear = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(0.11 * side, 0.15, 0.01);
    pivot.rotation.z = side < 0 ? 0.18 : -0.18;
    const geo = earGeometry(0.17, 0.18, 0.05);
    const mesh = new THREE.Mesh(geo, furMat);
    mesh.position.y = 0.07;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
    pivot.add(mesh);
    const inner = new THREE.Mesh(earGeometry(0.09, 0.1, 0.015), trimMat);
    inner.position.set(0, 0.05, -0.03);
    pivot.add(inner);
    head.add(pivot);
    return pivot;
  };
  const earL = ear(-1);
  const earR = ear(1);

  // whiskers fanning out from the muzzle
  const pts = [];
  for (const side of [-1, 1]) {
    for (const k of [-1, 0, 1]) {
      pts.push(
        new THREE.Vector3(side * 0.08, -0.04 + k * 0.035, -0.2),
        new THREE.Vector3(side * 0.3, -0.08 + k * 0.07, -0.25)
      );
    }
  }
  head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), WHISKERS));

  // short stubby legs on pivots at the body corners
  const leg = (x, z) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.2, z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.1), furMat);
    mesh.position.y = -0.09;
    pivot.add(mesh);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.16), trimMat);
    paw.position.set(0, -0.175, -0.03);                          // toe -z
    pivot.add(paw);
    group.add(pivot);
    return pivot;
  };
  const legFL = leg(-0.11, -0.19);
  const legFR = leg(0.11, -0.19);
  const legRL = leg(-0.11, 0.2);
  const legRR = leg(0.11, 0.2);

  // curved segmented tail behind the cat (+z), chained pivots curling up
  const tailSeg = (parent, x, y, z, w, m) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, w, 0.2), m);
    mesh.position.z = 0.1;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeMat));
    pivot.add(mesh);
    parent.add(pivot);
    return pivot;
  };
  const tailBase = tailSeg(group, 0, 0.4, 0.31, 0.08, furMat);
  tailBase.rotation.x = -0.55;
  const tailMid = tailSeg(tailBase, 0, 0, 0.2, 0.07, furMat);
  tailMid.rotation.x = -0.45;
  const tailTip = tailSeg(tailMid, 0, 0, 0.2, 0.06, trimMat);
  tailTip.rotation.x = -0.35;

  // deterministic size variation, kept subtle
  const k = 0.92 + (catIndex % 4) * 0.05;
  group.scale.set(k, k, 0.96 + (catIndex % 3) * 0.03);

  group.position.set(s.x, 0, startZ(s, i));
  group.rotation.y = Math.PI; // initial dir is +1, so face +z (front is -z)
  scene.add(group);
  return {
    ...s, kind: 'cat', isCat: true, group, dir: 1, phase: i * 1.7, seed: i * 1.37,
    legFL, legFR, legRL, legRR, earL, earR,
    tailBase, tailMid, tailTip, head,
  };
}

export function createNPCs(scene) {
  // chase: true on ~1/4 of the specs (indices 0, 3, 8, 11, ... — one
  // human and one cat in every eight) makes those NPCs walk toward the
  // player instead of patrolling. x/from/to/speed are unchanged.
  const specs = [
    { x: -3.5, from: -50, to: -16, speed: 1.7, chase: true },
    { x:  3.5, from: -30, to:   6, speed: 2.1 },
    { x: -3.5, from:   2, to:  36, speed: 1.5 },
    { x:  3.5, from:  24, to:  54, speed: 1.9, chase: true },
    { x: -2.5, from: -44, to: -24, speed: 2.3 },
    { x:  2.5, from: -12, to:  20, speed: 1.6 },
    { x: -2.5, from:  10, to:  48, speed: 2.0 },
    { x:  2.5, from:  40, to:  58, speed: 1.4 },
    { x: -4.5, from: -58, to: -38, speed: 1.8, chase: true },
    { x:  4.5, from: -48, to: -30, speed: 1.3 },
    { x: -4.5, from: -14, to:   8, speed: 2.2 },
    { x:  4.5, from:   8, to:  30, speed: 1.6, chase: true },
    { x: -4.5, from:  20, to:  44, speed: 1.9 },
    { x:  4.5, from:  34, to:  56, speed: 2.0 },
    { x: -1.5, from: -56, to: -34, speed: 1.5 },
    { x:  1.5, from: -26, to:  -6, speed: 2.4 },
    { x: -1.5, from: -20, to:   4, speed: 1.3, chase: true },
    { x:  1.5, from:  12, to:  34, speed: 1.8 },
    { x: -1.5, from:  28, to:  52, speed: 2.1 },
    { x:  1.5, from:  46, to:  60, speed: 1.5, chase: true },
    { x: -5.0, from: -48, to: -30, speed: 2.0 },
    { x:  5.0, from: -58, to: -44, speed: 1.6 },
    { x: -5.0, from: -20, to:   2, speed: 1.4 },
    { x:  5.0, from: -10, to:  12, speed: 2.2 },
    { x: -5.0, from:  10, to:  32, speed: 1.8, chase: true },
    { x:  5.0, from:  20, to:  42, speed: 1.5 },
    { x: -5.0, from:  38, to:  60, speed: 2.1 },
    { x:  5.0, from:  46, to:  60, speed: 1.7, chase: true },
    { x: -1.5, from: -46, to: -26, speed: 1.9 },
    { x:  1.5, from: -40, to: -18, speed: 1.4 },
    { x: -1.5, from: -12, to:  10, speed: 2.3 },
    { x:  1.5, from:   2, to:  24, speed: 1.6 },
    { x: -1.5, from:  16, to:  38, speed: 2.0, chase: true },
    { x:  1.5, from:  30, to:  50, speed: 1.3 },
    { x: -2.5, from: -58, to: -40, speed: 1.7 },
    { x:  2.5, from: -48, to: -28, speed: 2.1, chase: true },
    { x: -2.5, from:  22, to:  42, speed: 1.5 },
    { x:  2.5, from:  48, to:  60, speed: 1.9 },
    { x: -3.5, from: -34, to: -10, speed: 2.2 },
    { x:  3.5, from: -56, to: -38, speed: 1.4 }
  ];
  return specs.map((s, i) => {
    // floor(i / 2) counts within the species: humans 0, 1, 2... on even
    // indices, cats 0, 1, 2... on odd indices.
    const speciesIndex = Math.floor(i / 2);
    return i % 2 === 0
      ? createHuman(scene, s, i, speciesIndex)
      : createCat(scene, s, i, speciesIndex);
  });
}

// human walking gait: arms and legs swing in opposition
function updateHuman(n, dt) {
  n.phase += dt * 8;
  const swing = Math.sin(n.phase);
  n.armL.rotation.x = swing * 0.5;
  n.armR.rotation.x = -swing * 0.5;
  n.legL.rotation.x = -swing * 0.55;
  n.legR.rotation.x = swing * 0.55;
  n.group.position.y = Math.abs(Math.cos(n.phase)) * 0.035;
}

// cat trot gait, tail sway and ear twitches
function updateCat(n, dt) {
  const seed = n.seed ?? 0;
  n.phase += dt * 12; // short legs step faster than human legs did
  const swing = Math.sin(n.phase);
  // trot gait: diagonal pairs (FL+RR, FR+RL) swing together
  n.legFL.rotation.x = swing * 0.45;
  n.legRR.rotation.x = swing * 0.45;
  n.legFR.rotation.x = -swing * 0.45;
  n.legRL.rotation.x = -swing * 0.45;
  // tail sway, tips lagging behind the base
  n.tailBase.rotation.y = Math.sin(n.phase * 0.5 + seed) * 0.3;
  n.tailMid.rotation.y = Math.sin(n.phase * 0.5 + seed - 0.6) * 0.2;
  n.tailTip.rotation.y = Math.sin(n.phase * 0.5 + seed - 1.2) * 0.25;
  // occasional ear twitches, one ear at a time
  const twL = Math.pow(Math.max(0, Math.sin(n.phase * 0.35 + seed * 3)), 12);
  const twR = Math.pow(Math.max(0, Math.sin(n.phase * 0.35 + seed * 3 + 2.1)), 12);
  n.earL.rotation.z = 0.18 + twL * 0.4;
  n.earR.rotation.z = -0.18 - twR * 0.4;
  n.earL.rotation.x = -twL * 0.3;
  n.earR.rotation.x = -twR * 0.3;
  // slight body bob, head dipping and glancing around as it walks
  n.group.position.y = Math.abs(Math.cos(n.phase)) * 0.02;
  n.head.rotation.x = Math.sin(n.phase * 2) * 0.03;
  n.head.rotation.y = Math.sin(n.phase * 0.25 + seed) * 0.08;
}

export function updateNPCs(npcs, dt, playerPos) {
  for (const n of npcs) {
    if (n.chase && playerPos) {
      // walk toward the player and face them (front is -z, so the yaw
      // for a direction (dx, dz) is atan2(-dx, -dz)); once within 1.5
      // tiles, stop here — still visible next to the player — until
      // the player moves away again.
      const dx = playerPos.x - n.group.position.x;
      const dz = playerPos.z - n.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist >= 1.5) {
        n.group.position.x += (dx / dist) * n.speed * dt;
        n.group.position.z += (dz / dist) * n.speed * dt;
      }
      if (dist > 0) {
        const yaw = Math.atan2(-dx, -dz);
        n.group.rotation.y = yaw === -Math.PI ? Math.PI : yaw; // canonical +pi for +z (atan2(-0, -x) is -pi)
      }
    } else {
      n.group.position.z += n.dir * n.speed * dt;
      if (n.group.position.z > n.to) { n.group.position.z = n.to; n.dir = -1; }
      if (n.group.position.z < n.from) { n.group.position.z = n.from; n.dir = 1; }
      // front of the model is -z, so face the walking direction
      n.group.rotation.y = n.dir > 0 ? Math.PI : 0;
    }
    const isCat = n.kind === 'cat' || (!n.kind && Boolean(n.tailBase && n.legFL));
    if (isCat) updateCat(n, dt);
    else updateHuman(n, dt);
  }
}
