// Wandering NPC pedestrians. Simple wireframe figures that patrol
// back and forth along lanes of the street.
import * as THREE from 'three';

const NPC_COLORS = [0xb967ff, 0x05ffa1, 0xffd166, 0x00e5ff];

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
    const mat = new THREE.MeshBasicMaterial({ color: 0x0a0a14 });
    const edge = new THREE.LineBasicMaterial({ color: NPC_COLORS[i % NPC_COLORS.length] });

    const bodyGeo = new THREE.BoxGeometry(0.55, 0.85, 0.38);
    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.y = 0.62;
    const headGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const head = new THREE.Mesh(headGeo, mat);
    head.position.y = 1.28;
    group.add(body, head);

    for (const [geo, y] of [[bodyGeo, 0.62], [headGeo, 1.28]]) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge);
      e.position.y = y;
      group.add(e);
    }
    // small neon visor on the front (-z) so the facing reads clearly
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.07, 0.02),
      new THREE.MeshBasicMaterial({ color: NPC_COLORS[(i + 1) % NPC_COLORS.length] })
    );
    visor.position.set(0, 1.31, -0.21);
    group.add(visor);

    group.position.set(s.x, 0, s.from);
    scene.add(group);
    return { ...s, group, dir: 1, phase: i * 1.7 };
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
    n.group.position.y = Math.sin(n.phase) * 0.04;
  }
}