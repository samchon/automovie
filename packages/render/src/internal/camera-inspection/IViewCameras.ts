import * as THREE from "three";

/** The two projections a drawing purpose may need in succession. */
export interface IViewCameras {
  perspective?: THREE.PerspectiveCamera;
  orthographic?: THREE.OrthographicCamera;
}
