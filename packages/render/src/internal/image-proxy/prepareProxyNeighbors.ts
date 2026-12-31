import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isDrawn } from "../three-kinds/isDrawn";
import { isMesh } from "../three-kinds/isMesh";

/** One surface of the scene. A null sphere may reach anywhere. */
interface INeighbor {
  readonly object: THREE.Object3D;
  readonly sphere: THREE.Sphere | null;
}

/**
 * Prepare the question whether another surface may reach into a ball around an object.
 *
 * A baked picture stands on one plane, so its depth is not that of the surface it shows.
 * That changes no pixel as long as nothing else is drawn between the two. The scene is
 * read at the first question, and each further one compares one sphere for each surface.
 *
 * A bounding sphere is widened by the Frobenius norm of the placement, which no stretch or
 * shear exceeds. A surface whose drawn place the CPU does not read reaches everywhere.
 */
export function prepareProxyNeighbors(
  scene: THREE.Object3D,
  camera: THREE.Camera,
): (original: THREE.Object3D, center: THREE.Vector3, radius: number) => boolean {
  let neighbors: readonly INeighbor[] | undefined;
  return (original, center, radius): boolean =>
    (neighbors ??= collect(scene, camera)).some(
      ({ object, sphere }): boolean =>
        !isBelow(object, original) &&
        (sphere === null ||
          sphere.center.distanceTo(center) <= sphere.radius + radius),
    );
}

function collect(
  scene: THREE.Object3D,
  camera: THREE.Camera,
): readonly INeighbor[] {
  const neighbors: INeighbor[] = [];
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isDrawn(object) || !object.layers.test(camera.layers)) return;
    if (isMesh(object)) {
      const unread: string | undefined = explainUnreadMesh(object);
      if (unread === "invisible-surface" || unread === "no-material") return;
      if (unread === undefined && isRigid(object)) {
        neighbors.push({ object, sphere: measure(object) });
        return;
      }
    }
    neighbors.push({ object, sphere: null });
  });
  return neighbors;
}

/** Whether the mesh draws its stored vertices once, at its own place. */
function isRigid(mesh: THREE.Mesh): boolean {
  return (
    !(mesh instanceof THREE.InstancedMesh) &&
    !(mesh instanceof THREE.SkinnedMesh) &&
    Object.keys(mesh.geometry.morphAttributes).length === 0
  );
}

function measure(mesh: THREE.Mesh): THREE.Sphere | null {
  const { geometry }: THREE.Mesh = mesh;
  // The renderer keeps the sphere of a geometry it has drawn. A reader writes none.
  let local: THREE.Sphere | null = geometry.boundingSphere;
  if (local === null) {
    const position = geometry.getAttribute("position");
    if (!(position instanceof THREE.BufferAttribute)) return null;
    local = new THREE.Box3()
      .setFromBufferAttribute(position)
      .getBoundingSphere(new THREE.Sphere());
  }
  updateWorldPlacement(mesh);
  const e: readonly number[] = mesh.matrixWorld.elements;
  const stretch: number = AutoMovieGeometryMath.hypot(
    AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!),
    AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!),
    AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!),
  );
  return new THREE.Sphere(
    local.center.clone().applyMatrix4(mesh.matrixWorld),
    local.radius * stretch,
  );
}

function isBelow(object: THREE.Object3D, root: THREE.Object3D): boolean {
  for (
    let cursor: THREE.Object3D | null = object;
    cursor !== null;
    cursor = cursor.parent
  )
    if (cursor === root) return true;
  return false;
}
