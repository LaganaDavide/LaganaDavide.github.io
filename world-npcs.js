// Wandering NPC pedestrians. Simple wireframe figures that patrol
// back and forth along lanes of the street.
import * as THREE from 'three';

const NPC_COLORS = [0xb967ff, 0x05ffa1, 0xffd166, 0x00e5ff];
// deterministic per-NPC human variety: skin, hair and clothing tones
const SKINS = [0xf2c9a0, 0xe0ac69, 0xc68642, 0x8d5524];
const HAIRS = [0x241d33, 0x4a2c1a, 0x8a8a96, 0x14121f];
const CLOTHES = [0x3d4d8f, 0x8f4d6e, 0x4d8f6e, 0x8f7a4d];
const EYE = new THREE.MeshBasicMaterial({ color: 0x14121f });

export function createNPCs(scene) {
  const specs = [
    { x: -3.5, from: -50, to: -16, speed: 1.7 },
    { x:  3.5, from: -30, to:   6, speed: 2.1 },
    { x: -3.5, from:   2, to:  36, speed: 1.5 },
    { x:  3.5, from:  24, to:  54, speed: 1.9 },
    { x: -2.5, from: -44, to: -24, speed: 2.3 },
    { x:  2.5, from: -12, to:  20, speed: 1.6 },
    { x: -2.5, from:  10, to:  48, speed: 2.0 },
    { x:  2.5, from:  40, to:  58, speed: 1.4 },
    { x: -4.5, from: -58, to: -38, speed: 1.8 },
    { x:  4.5, from: -48, to: -30, speed: 1.3 },
    { x: -4.5, from: -14, to:   8, speed: 2.2 },
    { x:  4.5, from:   8, to:  30, speed: 1.6 },
    { x: -4.5, from:  20, to:  44, speed: 1.9 },
    { x:  4.5, from:  34, to:  56, speed: 2.0 },
    { x: -1.5, from: -56, to: -34, speed: 1.5 },
    { x:  1.5, from: -26, to:  -6, speed: 2.4 },
    { x: -1.5, from: -20, to:   4, speed: 1.3 },
    { x:  1.5, from:  12, to:  34, speed: 1.8 },
    { x: -1.5, from:  28, to:  52, speed: 2.1 },
    { x:  1.5, from:  46, to:  60, speed: 1.5 },
    { x: -5.0, from: -48, to: -30, speed: 2.0 },
    { x:  5.0, from: -58, to: -44, speed: 1.6 },
    { x: -5.0, from: -20, to:   2, speed: 1.4 },
    { x:  5.0, from: -10, to:  12, speed: 2.2 },
    { x: -5.0, from:  10, to:  32, speed: 1.8 },
    { x:  5.0, from:  20, to:  42, speed: 1.5 },
    { x: -5.0, from:  38, to:  60, speed: 2.1 },
    { x:  5.0, from:  46, to:  60, speed: 1.7 },
    { x: -1.5, from: -46, to: -26, speed: 1.9 },
    { x:  1.5, from: -40, to: -18, speed: 1.4 },
    { x: -1.5, from: -12, to:  10, speed: 2.3 },
    { x:  1.5, from:   2, to:  24, speed: 1.6 },
    { x: -1.5, from:  16, to:  38, speed: 2.0 },
    { x:  1.5, from:  30, to:  50, speed: 1.3 },
    { x: -2.5, from: -58, to: -40, speed: 1.7 },
    { x:  2.5, from: -48, to: -28, speed: 2.1 },
    { x: -2.5, from:  22, to:  42, speed: 1.5 },
    { x:  2.5, from:  48, to:  60, speed: 1.9 },
    { x: -3.5, from: -34, to: -10, speed: 2.2 },
    { x:  3.5, from: -56, to: -38, speed: 1.4 }
  ];
  return specs.map((s, i) => {
    const group = new THREE.Group();
    const clothMat = new THREE.MeshBasicMaterial({ color: CLOTHES[i % CLOTHES.length] });
    const skinMat = new THREE.MeshBasicMaterial({ color: SKINS[i % SKINS.length] });
    const hairMat = new THREE.MeshBasicMaterial({ color: HAIRS[(i * 2 + 1) % HAIRS.length] });
    const pantsMat = new THREE.MeshBasicMaterial({ color: 0x2a2d40 });
    const color = NPC_COLORS[i % NPC_COLORS.length];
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

    // per-NPC deterministic variation: hat, bag or backpack
    const kind = i % 3;
    if (kind === 0) {
      nb(0.46, 0.08, 0.46, accent, 0, 1.7, 0);               // flat hat brim
      nb(0.3, 0.12, 0.3, hairMat, 0, 1.78, 0);                 // hat top
    } else if (kind === 1) {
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
    group.scale.set(0.95 + (i % 3) * 0.05, 0.94 + (i % 5) * 0.04, 1);

    group.position.set(s.x, 0, s.from);
    scene.add(group);
    return { ...s, group, dir: 1, phase: i * 1.7, armL, armR, legL, legR };
  });
}

export function updateNPCs(npcs, dt) {
  for (const n of npcs) {
    n.group.position.z += n.dir * n.speed * dt;
    if (n.group.position.z > n.to) { n.group.position.z = n.to; n.dir = -1; }
    if (n.group.position.z < n.from) { n.group.position.z = n.from; n.dir = 1; }
    // front of the model is -z, so face the walking direction
    n.group.rotation.y = n.dir > 0 ? Math.PI : 0;
    n.phase += dt * 8;
    const swing = Math.sin(n.phase);
    n.armL.rotation.x = swing * 0.5;
    n.armR.rotation.x = -swing * 0.5;
    n.legL.rotation.x = -swing * 0.55;
    n.legR.rotation.x = swing * 0.55;
    n.group.position.y = Math.abs(Math.cos(n.phase)) * 0.035;
  }
}