// Main entry for the 3D portfolio world.
import * as THREE from 'three';
import { PANELS, PROFILE } from './world-data.js';

document.title = `${PROFILE.name} | 3D World`;
import {
  createGround, createBuildings, createMonument, createObelisk,
  colliders, triggers
} from './world-buildings.js';
import { createNPCs, updateNPCs } from './world-npcs.js';
import { populateAssets } from './world-assets.js';

const container = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070818);
scene.fog = new THREE.Fog(0x070818, 35, 95);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
const CAM_OFFSET = new THREE.Vector3(0, 11.5, -10.5);

createGround(scene);
createBuildings(scene);
createMonument(scene);
createObelisk(scene);
populateAssets(scene);
const npcs = createNPCs(scene);

// ---- character -------------------------------------------------------
const character = new THREE.Group();
const bodyMat = new THREE.MeshBasicMaterial({ color: 0x2f3b6e }); // jacket, indigo
const pantsMat = new THREE.MeshBasicMaterial({ color: 0x2a2d40 });
const skinMat = new THREE.MeshBasicMaterial({ color: 0xf2c9a0 });
const hairMat = new THREE.MeshBasicMaterial({ color: 0x241d33 });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x14121f });
const cyanMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
const pinkMat = new THREE.MeshBasicMaterial({ color: 0xff2d78 });

function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  (parent || character).add(m);
  return m;
}

const TORSO_Y = 0.93;
// torso (jacket) + neon stripes on the front
const body = box(0.6, 0.75, 0.38, bodyMat, 0, TORSO_Y, 0);
box(0.05, 0.55, 0.02, cyanMat, -0.14, TORSO_Y, -0.2);
box(0.05, 0.55, 0.02, cyanMat, 0.14, TORSO_Y, -0.2);
box(0.34, 0.05, 0.02, pinkMat, 0, TORSO_Y + 0.28, -0.2);
// scarf at the neck
box(0.64, 0.1, 0.42, pinkMat, 0, 1.33, 0);

// head rig: everything above the neck bobs together
const headRig = new THREE.Group();
character.add(headRig);
const head = box(0.4, 0.4, 0.4, skinMat, 0, 1.55, 0, headRig);
box(0.44, 0.14, 0.44, hairMat, 0, 1.74, 0, headRig);        // hair top
box(0.44, 0.1, 0.06, hairMat, 0, 1.68, -0.21, headRig);     // fringe (front is -z)
box(0.08, 0.3, 0.44, hairMat, -0.24, 1.56, 0, headRig);     // side hair L
box(0.08, 0.3, 0.44, hairMat, 0.24, 1.56, 0, headRig);      // side hair R
box(0.07, 0.06, 0.02, eyeMat, -0.09, 1.58, -0.21, headRig); // eye L
box(0.07, 0.06, 0.02, eyeMat, 0.09, 1.58, -0.21, headRig);  // eye R
box(0.1, 0.03, 0.02, pinkMat, 0, 1.46, -0.21, headRig);     // mouth
box(0.42, 0.45, 0.18, pantsMat, 0, 0.98, 0.28, headRig);    // backpack
box(0.3, 0.04, 0.04, cyanMat, 0, 1.12, 0.38, headRig);      // backpack glow strip

// limbs hang from pivot groups so they can swing while walking
function limb(w, h, d, x, y, mat) {
  const g = new THREE.Group();
  g.position.set(x, y, 0);
  box(w, h, d, mat || bodyMat, 0, -h / 2, 0, g);
  character.add(g);
  return g;
}
const armL = limb(0.14, 0.6, 0.14, -0.38, 1.24);
const armR = limb(0.14, 0.6, 0.14, 0.38, 1.24);
const legL = limb(0.18, 0.55, 0.2, -0.16, 0.55, pantsMat);
const legR = limb(0.18, 0.55, 0.2, 0.16, 0.55, pantsMat);
for (const a of [armL, armR]) {
  box(0.15, 0.04, 0.15, cyanMat, 0, -0.52, 0, a);   // neon cuff
  box(0.12, 0.1, 0.12, skinMat, 0, -0.63, 0, a);    // hand
}
for (const l of [legL, legR]) {
  box(0.2, 0.1, 0.3, eyeMat, 0, -0.5, -0.04, l);    // shoe, toe toward -z
}

function charEdges(geo, parent, y) {
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0x00e5ff })
  );
  e.position.y = y;
  parent.add(e);
  return e;
}
const bodyEdges = charEdges(new THREE.BoxGeometry(0.6, 0.75, 0.38), character, TORSO_Y);
const headEdges = charEdges(new THREE.BoxGeometry(0.4, 0.4, 0.4), headRig, 1.55);
// Start just behind the monument billboard so it greets the player.
character.position.set(0, 0, -57);
scene.add(character);

const camTarget = new THREE.Vector3().copy(character.position);

// ---- input ------------------------------------------------------------
const keys = new Set();
let started = false;
const intro = document.getElementById('intro');

function dismissIntro() {
  if (started) return;
  started = true;
  intro.classList.add('hidden');
}

window.addEventListener('keydown', (e) => {
  dismissIntro();
  if (e.code === 'Escape' || e.code === 'KeyE') {
    closePanel();
    return;
  }
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('pointerdown', dismissIntro);
// ---- mobile joystick ---------------------------------------------------
const joyBase = document.getElementById('joystick');
const joyStick = document.getElementById('joystick-stick');
let joyActive = false, joyX = 0, joyY = 0;
const JOY_R = 44;

function joyMove(e) {
  if (!joyActive) return;
  e.preventDefault();
  const t = e.touches ? e.touches[0] : e;
  const rect = joyBase.getBoundingClientRect();
  let dx = t.clientX - (rect.left + rect.width / 2);
  let dy = t.clientY - (rect.top + rect.height / 2);
  const len = Math.hypot(dx, dy);
  if (len > JOY_R) { dx = dx / len * JOY_R; dy = dy / len * JOY_R; }
  joyX = dx / JOY_R;
  joyY = dy / JOY_R;
  joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
}

joyBase.addEventListener('touchstart', (e) => { joyActive = true; dismissIntro(); joyMove(e); }, { passive: false });
joyBase.addEventListener('touchmove', joyMove, { passive: false });
joyBase.addEventListener('touchend', () => {
  joyActive = false; joyX = 0; joyY = 0;
  joyStick.style.transform = '';
});

// ---- collision ----------------------------------------------------------
const SPEED = 8;
const RADIUS = 0.5;

function hitsWall(x, z) {
  for (const c of colliders) {
    const cx = Math.max(c.minX, Math.min(x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
    const dx = x - cx, dz = z - cz;
    if (dx * dx + dz * dz < RADIUS * RADIUS) return true;
  }
  return false;
}

// ---- info panel ----------------------------------------------------------
const panel = document.getElementById('panel');
const panelTitle = document.getElementById('panel-title');
const panelContent = document.getElementById('panel-content');
let panelOpen = null;
let lastTriggerId = null;

function openPanel(id) {
  const data = PANELS[id];
  if (!data) return;
  panelOpen = id;
  panelTitle.textContent = data.title;
  panelContent.innerHTML = data.html;
  panelContent.scrollTop = 0;
  panel.classList.add('open');
  wireSkillTabs();
}

function closePanel() {
  if (panelOpen === null) return;
  panelOpen = null;
  panel.classList.remove('open');
}

function wireSkillTabs() {
  const btns = panelContent.querySelectorAll('.skills-level-btn');
  const rows = panelContent.querySelectorAll('.panel-level');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      btns.forEach((b) => b.classList.toggle('active', b === btn));
      rows.forEach((r) => {
        r.style.display = r.dataset.level === btn.dataset.level ? 'flex' : 'none';
      });
    });
  });
}

document.getElementById('panel-close').addEventListener('click', closePanel);

function inTrigger(x, z) {
  for (const t of triggers) {
    if (x >= t.minX && x <= t.maxX && z >= t.minZ && z <= t.maxZ) return t.id;
  }
  return null;
}

// ---- per-frame update -------------------------------------------------------
const clock = new THREE.Clock();
let walkPhase = 0;

function update(dt) {
  let mx = 0, mz = 0;
  // camera sits at -z of the player, so "up" moves toward +z
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  // camera looks toward +z from behind, so world +x appears on screen left:
  // A moves to +x, D to -x (same for the joystick).
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx += 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx -= 1;
  mx -= joyX;
  mz -= joyY;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }

  // movement stays enabled while a panel is open: walking away closes it
  const moving = started && len > 0.01;
  if (moving) {
    const p = character.position;
    const dx = mx * SPEED * dt;
    const dz = mz * SPEED * dt;
    if (!hitsWall(p.x + dx, p.z)) p.x += dx;
    if (!hitsWall(p.x, p.z + dz)) p.z += dz;

    // face movement direction (character front is -z)
    const target = Math.atan2(-mx, -mz);
    let diff = target - character.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    character.rotation.y += diff * Math.min(1, dt * 12);

    walkPhase += dt * 10;
    const swing = Math.sin(walkPhase);
    legL.rotation.x = swing * 0.6;
    legR.rotation.x = -swing * 0.6;
    armL.rotation.x = -swing * 0.45;
    armR.rotation.x = swing * 0.45;
    const bob = Math.abs(Math.cos(walkPhase)) * 0.04;
    body.position.y = TORSO_Y + bob;
    bodyEdges.position.y = body.position.y;
    headRig.position.y = bob;

    // kiosk trigger zones: open on entry, close on exit (re-arm on re-entry)
    const id = inTrigger(p.x, p.z);
    if (id) {
      if (id !== lastTriggerId) openPanel(id);
      lastTriggerId = id;
    } else {
      lastTriggerId = null;
      if (panelOpen !== null) closePanel();
    }
  } else {
    // settle limbs back to rest when not moving
    const k = Math.max(0, 1 - dt * 8);
    for (const l of [armL, armR, legL, legR]) l.rotation.x *= k;
    body.position.y = TORSO_Y;
    bodyEdges.position.y = TORSO_Y;
    headRig.position.y = 0;
  }

  // camera follows the character smoothly
  updateNPCs(npcs, dt);
  camTarget.set(character.position.x, 0, character.position.z);
  camera.position.lerp(
    new THREE.Vector3().addVectors(camTarget, CAM_OFFSET),
    Math.min(1, dt * 5)
  );
  camera.lookAt(camTarget.x, 3.4, camTarget.z);
}

renderer.setAnimationLoop(() => {
  update(Math.min(clock.getDelta(), 0.05));
  renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
