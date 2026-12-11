// GLTF assets from assets3d/ integrated into the 3D world.
// Buildings replace the procedural boxes on selected slots (see GLB_SLOTS in
// world-buildings.js); props dress the sidewalks. Loaded async so the
// synchronous collider/trigger setup is untouched.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const BASE = './assets3d/GLTF/';

// Building spots: [file, x, z, rotY]. Each model sits centered on its GLB slot
// (see the seeded layout in world-buildings.js) with the front flush against
// the facade plane x = ±7, facing the street and away from the info kiosks.
const BUILDING_SPOTS = [
  ['bank.glb', -13.0, -32.6, -Math.PI / 2],     // slot 2  (left);  front (sign) on local -z, extends to -6 → center -13 puts it at x=-7
  ['bar.glb', 11.5, -22.7, Math.PI],            // slot 14 (right); sign on local +x → π faces -x (the street)
  ['store.glb', 11.5, 5.6, Math.PI],            // slot 16 (right); after the profile kiosk (z=-8)
  ['pharmacy.glb', 11.5, 17.2, Math.PI]         // slot 17 (right); after the store, before the contacts kiosk (z=24)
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