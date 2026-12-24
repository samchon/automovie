import type * as THREE from "three";

/** The declared node that each object was built for. An object without one answers to its name. */
export const SCENE_NODE_IDS: WeakMap<THREE.Object3D, string> = new WeakMap();
