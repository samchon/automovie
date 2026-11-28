import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineExpressionPresets,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "../AutoMovieRenderThreeKind";
import type { IAutoMovieRenderExpressionReadiness } from "../IAutoMovieRenderExpressionReadiness";
import type { IAutoMovieRenderModelObject } from "../IAutoMovieRenderModelObject";

/*
 * Which of a performance's essential expression channels a model can display,
 * matched as `applyExpression` matches them: a mesh morph target by exact or
 * case-insensitive name, or a VRM-style expression sink for a preset or ARKit
 * name. A channel nothing matches would be silently dropped, so a production
 * reports it before calling the performance legible.
 * Parameter target: The built model.
 * Parameter channels: The channels the performance needs.
 * Returns: The carried and missing channels, in the order asked.
 */
export function readExpressionChannels(
  target: IAutoMovieRenderModelObject,
  channels: readonly string[],
): IAutoMovieRenderExpressionReadiness.IChannels {
  const names: Set<string> = new Set();
  target.object.traverse((object: THREE.Object3D): void => {
    if (!AutoMovieRenderThreeKind.isMesh(object)) return;
    for (const name of Object.keys(object.morphTargetDictionary ?? {}))
      names.add(name.toLowerCase());
  });
  const sunk: boolean = (target.expressionTargets ?? []).length > 0;
  const carried: string[] = [];
  const missing: string[] = [];
  for (const channel of channels)
    (names.has(channel.toLowerCase()) || (sunk && SINK.has(channel))
      ? carried
      : missing
    ).push(channel);
  return { carried, missing };
}

/*
 * Which world points a camera frames, such as the hand bones a signed
 * handshape needs: each point projects inside the frame and its depth range.
 * Read occlusion separately with `readOccludedPoints`.
 * Parameter camera: The delivery camera, with updated matrices.
 * Parameter points: The world points.
 * Returns: One flag per point, in order.
 */
export function readFramedPoints(
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
): boolean[] {
  return points.map((point: IAutoMovieVector3): boolean => {
    const projected: THREE.Vector3 = new THREE.Vector3(
      point.x,
      point.y,
      point.z,
    ).project(camera);
    return (
      Math.abs(projected.x) <= 1 &&
      Math.abs(projected.y) <= 1 &&
      Math.abs(projected.z) <= 1
    );
  });
}

/*
 * Which world points something hides from a camera: a visible mesh of the
 * scene, the signer's own body included, crosses the sight line from the
 * camera to the point before the point itself. A hit within `tolerance` of
 * the point is the point's own surface, such as the skin of the hand whose
 * pad is the point, and does not hide it. Skinned meshes are hit as they are
 * displayed. Read framing separately with `readFramedPoints`.
 * Parameter scene: The scene with updated world matrices and posed bodies.
 * Parameter camera: The delivery camera, with updated matrices.
 * Parameter points: The world points.
 * Parameter tolerance: Depth around each point that counts as its own
 * surface, metres.
 * Returns: One flag per point, in order: true when it is hidden.
 */
export function readOccludedPoints(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
  tolerance: number,
): boolean[] {
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const raycaster: THREE.Raycaster = new THREE.Raycaster();
  return points.map((point: IAutoMovieVector3): boolean => {
    const target: THREE.Vector3 = new THREE.Vector3(point.x, point.y, point.z);
    const distance: number = eye.distanceTo(target);
    if (distance <= tolerance) return false;
    raycaster.set(eye, target.clone().sub(eye).normalize());
    raycaster.near = 0;
    raycaster.far = distance - tolerance;
    return raycaster
      .intersectObject(scene, true)
      .some((hit: THREE.Intersection): boolean => shown(hit.object));
  });
}

// The raycaster tests hidden objects too; only displayed geometry hides.
function shown(object: THREE.Object3D): boolean {
  for (let at: THREE.Object3D | null = object; at !== null; at = at.parent)
    if (!at.visible) return false;
  return true;
}

// The names a VRM-style expression sink receives.
const SINK: ReadonlySet<string> = new Set([
  ...AutoMovieEngineExpressionPresets,
  ...AutoMovieEngineArkitChannels,
]);
