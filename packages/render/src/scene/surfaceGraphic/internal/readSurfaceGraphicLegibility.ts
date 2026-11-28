import { AutoMovieEngineRenderNode } from "@automovie/engine";
import * as THREE from "three";

import type { IAutoMovieRenderSurfaceGraphicLegibility } from "../../IAutoMovieRenderSurfaceGraphicLegibility";

/*
 * Read how a mounted graphic shows through a camera. The rectangle is the
 * surface's `width` by `depth` in its root's reading frame, read from the
 * frame's +Y side; its corners are projected with the camera's current
 * matrices, so call it after the scene's world matrices are updated for the
 * sampled pose. A graphic on an articulated panel is read where the panel is
 * posed now.
 * Parameter scene: The scene holding the mounted graphics.
 * Parameter camera: The delivery camera, with updated matrices.
 * Parameter node: The placed prop's node id.
 * Parameter surface: The surface affordance id.
 * Parameter size: The surface's width and depth, metres.
 * Parameter viewport: The frame's width and height, pixels.
 * Returns: The legibility reading; not found when the root is absent.
 */
export function readSurfaceGraphicLegibility(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  node: string,
  surface: string,
  size: IAutoMovieRenderSurfaceGraphicLegibility.ISize,
  viewport: IAutoMovieRenderSurfaceGraphicLegibility.IViewport,
): IAutoMovieRenderSurfaceGraphicLegibility {
  const root: THREE.Object3D | undefined = scene.getObjectByName(
    AutoMovieEngineRenderNode.autoMovieSurfaceGraphicNodeName(node, surface),
  );
  if (root === undefined)
    return {
      found: false,
      inFrame: false,
      facing: 0,
      pixels: { width: 0, height: 0 },
    };
  const corners: THREE.Vector3[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(
    ([x, z]: number[]): THREE.Vector3 =>
      new THREE.Vector3(
        (x! * size.width) / 2,
        0,
        (z! * size.depth) / 2,
      ).applyMatrix4(root.matrixWorld),
  );
  const centre: THREE.Vector3 = new THREE.Vector3().applyMatrix4(
    root.matrixWorld,
  );
  const normal: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
    .transformDirection(root.matrixWorld)
    .normalize();
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const toward: THREE.Vector3 = eye.sub(centre).normalize();
  const facing: number = normal.dot(toward);
  const projected: THREE.Vector3[] = corners.map(
    (corner: THREE.Vector3): THREE.Vector3 => corner.clone().project(camera),
  );
  const inside: boolean = projected.every(
    (point: THREE.Vector3): boolean =>
      Math.abs(point.x) <= 1 &&
      Math.abs(point.y) <= 1 &&
      Math.abs(point.z) <= 1,
  );
  const xs: number[] = projected.map((point: THREE.Vector3): number => point.x);
  const ys: number[] = projected.map((point: THREE.Vector3): number => point.y);
  return {
    found: true,
    inFrame: inside && facing > 0,
    facing,
    pixels: {
      width: ((Math.max(...xs) - Math.min(...xs)) * viewport.width) / 2,
      height: ((Math.max(...ys) - Math.min(...ys)) * viewport.height) / 2,
    },
  };
}
