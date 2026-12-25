import * as THREE from "three";

import { FACES } from "../film-compositing/FACES";
import type { IFace } from "../film-compositing/IFace";
import { SquareCamera } from "./SquareCamera";
import { updateWorldPlacement } from "./updateWorldPlacement";

/**
 * A camera of the whole sphere around its eye, which `drawPanorama` draws.
 *
 * No single projection shows a sphere. What reads this camera's own projection, such
 * as a pick or a label, sees the square of 90 degrees before it.
 */
export class PanoramaCamera extends SquareCamera {
  private readonly faces: readonly PanoramaCamera.IView[] = FACES.map(
    ({ forward, up }: IFace): PanoramaCamera.IView => {
      const camera: SquareCamera = new SquareCamera();
      camera.matrixAutoUpdate = false;
      return {
        camera,
        turn: new THREE.Matrix4().lookAt(
          new THREE.Vector3(),
          new THREE.Vector3(...forward),
          new THREE.Vector3(...up),
        ),
      };
    },
  );

  /** Its six views, where the camera stands now. */
  public views(): readonly PanoramaCamera.IView[] {
    updateWorldPlacement(this);
    for (const { camera, turn } of this.faces) {
      camera.near = this.near;
      camera.far = this.far;
      camera.layers.mask = this.layers.mask;
      camera.coordinateSystem = this.coordinateSystem;
      camera.updateProjectionMatrix();
      camera.matrix.multiplyMatrices(this.matrixWorld, turn);
      camera.updateMatrixWorld(true);
    }
    return this.faces;
  }
}
export namespace PanoramaCamera {
  /** One of the six views. */
  export interface IView {
    readonly camera: SquareCamera;

    /** From the view's axes to those of the whole camera. */
    readonly turn: THREE.Matrix4;
  }
}
