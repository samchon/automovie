import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderSceneMotion } from "../../scene/animation/AutoMovieRenderSceneMotion";
import { dominantJoints } from "../collision-inspection/dominantJoints";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { SIGHT_HIDING_SHARE } from "./SIGHT_HIDING_SHARE";
import { prepareSightTree } from "./prepareSightTree";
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
  const forward: THREE.Vector3 | undefined = camera.projectionMatrix.elements[15] === 1
    ? new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).normalize().negate()
    : undefined;
  const direction: THREE.Vector3 = new THREE.Vector3();
  let joints: Map<THREE.Object3D, ReturnType<typeof dominantJoints>> | undefined;
  let cast: ReturnType<typeof prepareCast> | undefined;

  /** Only a point beyond its tolerance needs a scene, material decisions or ray storage. */
  function prepareCast(): (
    point: IAutoMovieVector3, index: number, distance: number, before: number,
  ) => boolean {
    const single: boolean = points.length === 1;
    let first: THREE.Material | undefined;
    let firstHides: boolean = false;
    let others: Map<THREE.Material, boolean> | undefined;
    function hides(material: THREE.Material | undefined): boolean {
      if (material === undefined) return false;
      if (first === material) return firstHides;
      if (!first) {
        first = material;
        firstHides = readSightStop(material) >= SIGHT_HIDING_SHARE;
        return firstHides;
      }
      others ??= new Map();
      let hidden: boolean | undefined = others.get(material);
      if (hidden === undefined) {
        hidden = readSightStop(material) >= SIGHT_HIDING_SHARE;
        others.set(material, hidden);
      }
      return hidden;
    }
    function blocks(drawn: THREE.Material | THREE.Material[]): boolean {
      return Array.isArray(drawn) ? drawn.some(hides) : hides(drawn);
    }
    const meshes: THREE.Mesh[] = [];
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (!isMesh(object) || !object.layers.test(camera.layers)) return;
      // A single ray can finish before it needs the next mesh's material.
      if (single || blocks(object.material)) meshes.push(object);
    });
    if (!meshes.length) return () => false;
    const trees = single ? undefined : new Map<THREE.Mesh, ReturnType<typeof prepareSightTree>>();
    const hits: THREE.Intersection[] = [];
    const raycaster: THREE.Raycaster = new THREE.Raycaster();
    raycaster.layers.mask = camera.layers.mask;
    const origin: THREE.Vector3 = forward ? new THREE.Vector3() : eye;
    return (point, index, distance, before): boolean => {
      if (forward) {
        direction.copy(forward);
        origin.set(point.x, point.y, point.z).addScaledVector(forward, -distance);
      } else direction.divideScalar(distance);
      raycaster.set(origin, direction);
      raycaster.far = before;
      const owner: AutoMovieRenderSceneMotion.IPointOwner | undefined = owners?.[index];
      for (const mesh of meshes) {
        const drawn: THREE.Material | THREE.Material[] = mesh.material;
        if (single && !blocks(drawn)) continue;
        if (trees !== undefined && mesh.raycast === THREE.Mesh.prototype.raycast &&
          mesh.getVertexPosition === THREE.Mesh.prototype.getVertexPosition) {
          if (owner !== undefined && owner.joints === undefined) {
            let parent: THREE.Object3D | null = mesh;
            while (parent !== null && parent !== owner.object) parent = parent.parent;
            if (parent !== null) continue;
          }
          let search = trees.get(mesh);
          if (search === undefined) {
            search = prepareSightTree(mesh, hides);
            trees.set(mesh, search);
          }
          if (search !== null) {
            if (search(raycaster)) return true;
            continue;
          }
        } else {
          // A custom cast may change another mesh before the next ray.
          trees?.clear();
        }
        hits.length = 0;
        mesh.raycast(raycaster, hits);
        for (const hit of hits) {
          if (Array.isArray(drawn) && !hides(drawn[hit.face?.materialIndex ?? 0])) continue;
          if (owner === undefined || !owned(owner, hit)) return true;
        }
      }
      return false;
    };
  }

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
    joints ??= new Map();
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
    const distance: number = forward
      ? direction.dot(forward)
      : direction.length();
    const before: number =
      distance -
      (tolerance ??
        AutoMovieGeometrySingleRounding.reach(point.x, point.y, point.z, eye.x, eye.y, eye.z));
    if (before <= 0) return false;
    cast ??= prepareCast();
    return cast(point, index, distance, before);
  });
}
