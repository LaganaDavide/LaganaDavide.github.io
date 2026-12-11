// GLTF assets from assets3d/ integrated into the 3D world.
// Buildings replace the procedural boxes on selected slots (see GLB_SLOTS in
// world-buildings.js); props dress the sidewalks. Loaded async so the
// synchronous collider/trigger setup is untouched.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const BASE = './assets3d/GLTF/';

// Building spots: front face flush with the facade plane (x = ±7), facing the
// street. [file, x, z, rotY] — rotY chosen so each model's front faces +x/-x.
const BUILDING_SPOTS = [
  ['bank.glb', -12.32, -20.31, -Math.PI / 2],   // front -z  -> +x (left row)
  ['pharmacy.glb', -11.93, -44.4, 0],           // front +x  (left row)
  ['bar.glb', 11.55, -20.4, -Math.PI / 2],      // front +z  -> -x (right row)
  ['store.glb', 11.62, 32.4, 0]                 // front -x  (right row)
];

// Street props: [file, x, z, rotY]. Kept off the walking lane and without
// colliders, like the existing procedural street furniture.
const PROP_SPOTS = [
  // cafe set outside the bar (right row, z ≈ -20)
  ['table.glb', 5.6, -18.5, 0.4],
  ['chair.glb', 5.0, -19.3, 1.2],
  ['chair.glb', 6.2, -17.7, -1.9],
  ['table.glb', 5.6, -22.5, 2.2],
  ['chair.glb', 5.0, -23.3, -0.6],
  ['chair.glb', 6.2, -21.7, 2.5],
  // waste containers near the ends of the promenade
  ['trash container.glb', -6.2, -33, 0.3],
  ['trash container.glb', 6.2, 36, -0.4]
];

export function populateAssets(scene) {
  for (const [file, x, z, rotY] of BUILDING_SPOTS) {
    loader.load(encodeURI(BASE + file), (gltf) => {
      const m = gltf.scene;
      m.position.set(x, 0, z);
      m.rotation.y = rotY;
      scene.add(m);
    }, undefined, (err) => console.warn('world-assets: failed to load', file, err));
  }
  for (const [file, x, z, rotY] of PROP_SPOTS) {
    loader.load(encodeURI(BASE + file), (gltf) => {
      const m = gltf.scene;
      m.position.set(x, 0, z);
      m.rotation.y = rotY;
      scene.add(m);
    }, undefined, (err) => console.warn('world-assets: failed to load', file, err));
  }
}