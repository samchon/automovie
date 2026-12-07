import { AutoMovieEngineRenderNode } from "@automovie/engine";
import * as THREE from "three";
import type { IAutoMovieRenderSurfaceGraphicLegibility } from "../../scene/IAutoMovieRenderSurfaceGraphicLegibility";

/**
 * Read how a mounted graphic shows through a delivery camera at the current
 * pose: whether the surface's whole rectangle is in frame with its printed
 * side toward the camera, how squarely it faces the camera and how many
 * pixels it spans. A graphic on an articulated panel is read where the panel
 * is posed now. Update the scene's world matrices and the camera's projection
 * first.
 *
 * @param scene The scene holding the mounted graphics.
 * @param camera The delivery camera.
 * @param node The placed prop's node id.
 * @param surface The surface affordance id.
 * @param size The surface's width and depth, metres.
 * @param viewport The delivered frame's size, pixels.
 * @returns The reading; `found` is false when the graphic is not mounted.
 */
export function measureSurfaceGraphicLegibility(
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
  const xs: number[] = projected.map(
    (point: THREE.Vector3): number => point.x,
  );
  const ys: number[] = projected.map(
    (point: THREE.Vector3): number => point.y,
  );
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
