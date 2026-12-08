import * as THREE from "three";

/** The scene and camera a trail sample reads. */
export interface IReadMotionTrailSampleSubject {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}
