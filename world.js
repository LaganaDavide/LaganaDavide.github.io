// Main entry for the 3D portfolio world.
import * as THREE from 'three';
import { PANELS } from './world-data.js';
import {
  createGround, createBuildings, createMonument,
  colliders, triggers
} from './world-buildings.js';
import { createNPCs, updateNPCs } from './world-npcs.js';

const container = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070818);
scene.fog = new THREE.Fog(0x070818, 35, 95);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 300);
const CAM_OFFSET = new THREE.Vector3(0, 12.5, -10.5);

createGround(scene);
createBuildings(scene);
createMonument(scene);
const npcs = createNPCs(scene);

// ---- character -------------------------------------------------------
const character = new THREE.Group();
const bodyMat = new THREE.MeshBasicMaterial({ color: 0x0a0a14 });
const bodyGeo = new THREE.BoxGeometry(0.6, 0.9, 0.4);
const body = new THREE.Mesh(bodyGeo, bodyMat);
body.position.y = 0.65;
const headGeo = new THREE.BoxGeometry(0.42, 0.42, 0.42);
const head = new THREE.Mesh(headGeo, bodyMat);
head.position.y = 1.35;
character.add(body, head);

function charEdges(geo, y) {
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0x00e5ff })
  );
  e.position.y = y;
  character.add(e);
  return e;
}
const bodyEdges = charEdges(bodyGeo, 0.65);
const headEdges = charEdges(headGeo, 1.35);
const visor = new THREE.Mesh(
  new THREE.BoxGeometry(0.3, 0.08, 0.02),
  new THREE.MeshBasicMaterial({ color: 0xff2d78 })
);
visor.position.set(0, 1.38, -0.22);
character.add(visor);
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
    const bob = Math.sin(walkPhase) * 0.05;
    body.position.y = 0.65 + bob;
    head.position.y = 1.35 + bob;
    bodyEdges.position.y = body.position.y;
    headEdges.position.y = head.position.y;
    visor.position.y = head.position.y + 0.03;

    // kiosk trigger zones: open on entry, close on exit (re-arm on re-entry)
    const id = inTrigger(p.x, p.z);
    if (id) {
      if (id !== lastTriggerId) openPanel(id);
      lastTriggerId = id;
    } else {
      lastTriggerId = null;
      if (panelOpen !== null) closePanel();
    }
  }

  // camera follows the character smoothly
  updateNPCs(npcs, dt);
  camTarget.set(character.position.x, 0, character.position.z);
  camera.position.lerp(
    new THREE.Vector3().addVectors(camTarget, CAM_OFFSET),
    Math.min(1, dt * 5)
  );
  camera.lookAt(camTarget.x, 1.2, camTarget.z);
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
