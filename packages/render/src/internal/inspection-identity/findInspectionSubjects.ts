import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { ICollisionPartLayer } from "../collision-inspection/ICollisionPartLayer";
import { capsuleSegments } from "../collision-inspection/capsuleSegments";
import { readBoundCollisionCapsules } from "../collision-inspection/readBoundCollisionCapsules";
import { readBoundCollisionInstances } from "../collision-inspection/readBoundCollisionInstances";
import { readInstancePlacement } from "../formation-instancing/readInstancePlacement";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { inspectionEntityPathOfImplementation } from "./inspectionEntityPathOfImplementation";
import { instanceSlotPath } from "./instanceSlotPath";
import { joinInspectionPath } from "./joinInspectionPath";
import { readInspectionIdentities } from "./readInspectionIdentities";

/**
 * Find which drawn object, and which part of it, each identity of a check
 * stands for.
 *
 * The checks write an identity from the scene, so this writes every identity
 * the scene's objects can have and compares each whole. No identity is taken
 * apart, so a name may hold any character. An identity that is the inspection
 * path of an object stands for that object and is left out, as is one the scene
 * does not have.
 *
 * @param root The root the checks read their identities from.
 * @param wanted The identities asked for.
 * @param declared Identities the root's owner gave its objects itself.
 */
export function findInspectionSubjects(
  root: THREE.Object3D,
  wanted: ReadonlySet<string>,
  declared: Pick<ICollisionPartLayer, "ownership" | "opaque"> = {},
): Map<string, IAutoMovieInspectionDiagnostics.ISubject> {
  const found: Map<string, IAutoMovieInspectionDiagnostics.ISubject> = new Map();
  const { objects: identities } = readInspectionIdentities(root);
  const frontiers: NonNullable<
    Parameters<typeof inspectionEntityPathOfImplementation>[2]
  > = new Map();
  const paths: Map<THREE.Object3D, string> = new Map([[root, pathAbove(root)]]);
  const counts: Map<string, number> = new Map();
  function offer(
    identity: string,
    subject: () => IAutoMovieInspectionDiagnostics.ISubject,
  ): void {
    if (wanted.has(identity) && !found.has(identity))
      found.set(identity, subject());
  }
  root.traverse((object: THREE.Object3D): void => {
    if (object === root) return;
    const parent: string = paths.get(object.parent!)!;
    const path: string =
      object.name === "" ? parent : joinInspectionPath(parent, object.name);
    paths.set(object, path);
    const index: number = counts.get(path) ?? 0;
    counts.set(path, index + 1);
    offer(
      identities.get(object)!,
      (): IAutoMovieInspectionDiagnostics.ISubject => ({ path }),
    );
    const entity: string = inspectionEntityPathOfImplementation(
      root,
      object,
      frontiers,
    );
    // Several objects can share a path; their order tells them apart.
    offer(
      entity,
      (): IAutoMovieInspectionDiagnostics.ISubject => ({
        path,
        part: part("object", index, new THREE.Box3().setFromObject(object, true)),
      }),
    );
    for (const { id } of declared.opaque?.get(object) ?? [])
      offer(id, () => ({ path, part: { name: id } }));
    if (!isMesh(object)) return;
    const identity: string = declared.ownership?.get(object)?.id ?? entity;
    offer(identity, () => ({ path }));
    const capsules: AutoMovieRenderCollisionSource.ICapsules | undefined =
      readBoundCollisionCapsules(object);
    if (capsules !== undefined)
      for (const [at, ends] of capsuleSegments(capsules).entries())
        offer(`${identity}/segment/${at}`, () => ({
          path,
          part: part("segment", at, segmentBox(object, capsules, ends)),
        }));
    else if (isInstancedMesh(object)) {
      const source: AutoMovieRenderCollisionSource.IInstances | undefined =
        readBoundCollisionInstances(object);
      for (let at: number = 0; at < object.count; ++at) {
        const slot: number = source?.slots[at] ?? at;
        offer(
          source === undefined
            ? `${identity}/instance/${at}`
            : instanceSlotPath(source.id, slot),
          () => ({ path, part: part("instance", slot, instanceBox(object, at)) }),
        );
      }
    }
  });
  for (const path of counts.keys()) found.delete(path);
  return found;
}

/** The inspection path of the root itself in the whole scene it stands in. */
function pathAbove(root: THREE.Object3D): string {
  let path: string = "";
  for (
    let object: THREE.Object3D = root;
    object.parent !== null;
    object = object.parent
  )
    if (object.name !== "")
      path = path === "" ? object.name : `${object.name}/${path}`;
  return path;
}

function part(
  name: string,
  index: number,
  box: THREE.Box3,
): IAutoMovieInspectionDiagnostics.ISubjectPart {
  if (box.isEmpty()) return { name, index };
  const bounds: IAutoMovieSubjectBox = {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
  return { name, index, bounds };
}

/** The world box of one capsule that encloses a part of a mesh. */
function segmentBox(
  mesh: THREE.Mesh,
  { points, radius }: AutoMovieRenderCollisionSource.ICapsules,
  ends: readonly [from: number, to: number],
): THREE.Box3 {
  return new THREE.Box3()
    .setFromPoints(
      ends.map(
        (point: number): THREE.Vector3 =>
          new THREE.Vector3().fromArray(points, 3 * point).applyMatrix4(mesh.matrixWorld),
      ),
    )
    .expandByScalar(
      (typeof radius === "number"
        ? radius
        : Math.max(...ends.map((point: number): number => radius[point]!))) *
        mesh.matrixWorld.getMaxScaleOnAxis(),
    );
}

/** The world box of one copy, at rest for a copy that bends as it moves. */
function instanceBox(mesh: THREE.InstancedMesh, at: number): THREE.Box3 {
  if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();
  return mesh.geometry
    .boundingBox!.clone()
    .applyMatrix4(
      readInstancePlacement(mesh, at, new THREE.Matrix4()).premultiply(
        mesh.matrixWorld,
      ),
    );
}
