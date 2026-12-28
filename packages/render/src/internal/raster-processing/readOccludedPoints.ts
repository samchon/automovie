import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderSceneMotion } from "../../scene/animation/AutoMovieRenderSceneMotion";
import { dominantJoints } from "../collision-inspection/dominantJoints";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { SIGHT_HIDING_SHARE } from "./SIGHT_HIDING_SHARE";
import { readSightStop } from "./readSightStop";

/**
 * Find which world points something hides from a camera.
 *
 * A point is hidden when a visible mesh in the camera's layers crosses the
 * sight line before the point itself and stops at least half of the light
 * there. The surface the point is on, and the parts named as its own, do not
 * hide it. Skinned meshes are hit as they are displayed. Read framing
 * separately with `readFramedPoints`.
 *
 * @param scene The scene with updated world matrices and posed bodies.
 * @param camera The delivery camera, with updated matrices.
 * @param points The world points.
 * @param tolerance Depth before each point that counts as its own surface,
 *   metres. Absent, it is the rounding of the coordinates.
 * @param owners What each point belongs to, in order.
 * @returns One flag per point, in order: true when it is hidden.
 */
export function readOccludedPoints(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
  tolerance?: number,
  owners?: readonly (AutoMovieRenderSceneMotion.IPointOwner | undefined)[],
): boolean[] {
  if (points.length === 0) return [];
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  // The camera looks down its local -z. Parallel sight lines share that
  // direction; a perspective camera's all start at the eye.
  const forward: THREE.Vector3 = new THREE.Vector3()
    .setFromMatrixColumn(camera.matrixWorld, 2)
    .normalize()
    .negate();
  const parallel: boolean = camera.projectionMatrix.elements[15] === 1;
  let meshes: THREE.Mesh[] | undefined;
  function blockers(): THREE.Mesh[] {
    const result: THREE.Mesh[] = [];
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (!isMesh(object) || !object.layers.test(camera.layers)) return;
      const drawn = object.material;
      if (Array.isArray(drawn) ? drawn.some(hides) : hides(drawn))
        result.push(object);
    });
    return result;
  }
  const hits: THREE.Intersection[] = [];
  const raycaster: THREE.Raycaster = new THREE.Raycaster();
  raycaster.layers.mask = camera.layers.mask;
  const joints: Map<THREE.Object3D, ReturnType<typeof dominantJoints>> =
    new Map();
  const origin: THREE.Vector3 = new THREE.Vector3();
  const direction: THREE.Vector3 = new THREE.Vector3();

  /** Whether the point's owner holds the surface that was hit. */
  function owned(
    owner: AutoMovieRenderSceneMotion.IPointOwner,
    hit: THREE.Intersection,
  ): boolean {
    let current: THREE.Object3D | null = hit.object;
    while (current !== null && current !== owner.object)
      current = current.parent;
    if (current === null) return false;
    if (owner.joints === undefined) return true;
    const mesh: THREE.Object3D = hit.object;
    if (
      !isAutoMovieSkinnedMesh(mesh) ||
      hit.face === null ||
      hit.face === undefined
    )
      return false;
    let joint: ReturnType<typeof dominantJoints> = joints.get(mesh);
    if (joint === undefined) {
      joint = dominantJoints(mesh);
      joints.set(mesh, joint);
    }
    return [hit.face.a, hit.face.b, hit.face.c].some(
      (vertex: number): boolean => {
        const name: string | undefined = joint?.(vertex);
        return name !== undefined && owner.joints!.includes(name);
      },
    );
  }

  return points.map((point: IAutoMovieVector3, index: number): boolean => {
    direction.set(point.x, point.y, point.z).sub(eye);
    const distance: number = parallel
      ? direction.dot(forward)
      : direction.length();
    const before: number =
      distance -
      (tolerance ??
        AutoMovieGeometrySingleRounding.reach(point.x, point.y, point.z, eye.x, eye.y, eye.z));
    if (before <= 0) return false;
    if (parallel) {
      direction.copy(forward);
      origin
        .set(point.x, point.y, point.z)
        .addScaledVector(forward, -distance);
    } else {
      direction.divideScalar(distance);
      origin.copy(eye);
    }
    raycaster.set(origin, direction);
    raycaster.near = 0;
    raycaster.far = before;
    const owner: AutoMovieRenderSceneMotion.IPointOwner | undefined =
      owners?.[index];
    // The first mesh that hides the point answers; the order of the hits does not matter.
    return (meshes ??= blockers()).some((mesh: THREE.Mesh): boolean => {
      hits.length = 0;
      mesh.raycast(raycaster, hits);
      return hits.some(
        (hit: THREE.Intersection): boolean =>
          stops(mesh, hit) && (owner === undefined || !owned(owner, hit)),
      );
    });
  });
}

/** Whether the drawn surface that was hit stops at least half of the light. */
function stops(mesh: THREE.Mesh, hit: THREE.Intersection): boolean {
  const drawn: THREE.Material | THREE.Material[] = mesh.material;
  const material: THREE.Material | undefined = Array.isArray(drawn)
    ? drawn[hit.face?.materialIndex ?? 0]
    : drawn;
  return hides(material);
}

function hides(material: THREE.Material | undefined): boolean {
  return material !== undefined &&
    readSightStop(material) >= SIGHT_HIDING_SHARE;
}
