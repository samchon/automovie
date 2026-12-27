import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import type { AddCollisionPart } from "./AddCollisionPart";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import { affordsCollisionWork } from "./affordsCollisionWork";
import { capsuleSegments } from "./capsuleSegments";
import { collisionCapsule } from "./collisionCapsule";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";

/**
 * Read a drawn mesh as the capsules that enclose it, one body whose parts move
 * against one another, with the drawn triangles as their surface.
 *
 * A round piece between two points lies in the convex capsule of its segment with
 * the larger of the two radii, so the separation of the capsules proves clearance.
 * Nothing asks what the mesh shows: a rope, a net, a branch and a boom are read alike.
 *
 * @param mesh The drawn mesh.
 * @param identity The path of the mesh; segments append `/segment/<i>`.
 * @param capsules The points, their radius and the segments between them.
 * @param budget Parts and posed vertices the frame may still spend.
 * @param add Receives each segment part and its share of the tube surface.
 * @returns Whether the part allowance prevented reading a capsule.
 */
export function readCollisionCapsules(
  mesh: THREE.Mesh,
  identity: string,
  capsules: AutoMovieRenderCollisionSource.ICapsules,
  budget: ICollectCollisionPartsBudget,
  add: AddCollisionPart,
): boolean {
  const { points, radius: given }: AutoMovieRenderCollisionSource.ICapsules = capsules;
  const group: IAutoMovieSceneCollision.IGroup = {
    id: identity,
    kind: "deformable-body",
  };
  const e: number[] = mesh.matrixWorld.elements;
  // The largest singular value of the linear part, bounded by its Frobenius norm.
  const stretch: number = AutoMovieGeometryMath.hypot(
    AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!),
    AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!),
    AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!),
  );
  // The drawn Float32 vertices lie on the radius; keep them inside.
  function radiusAt(point: number): number {
    const radius: number =
      typeof given === "number" ? given : given[point]!;
    return radius * stretch * (1 + (1 / 65536)) + (1 / 1048576);
  }
  if (points.length < 6 || (typeof given === "number" && given <= 0)) {
    if (!affordsCollisionWork(budget, "parts", 1)) return true;
    add({ id: identity, geometry: null }, undefined, "no-displayed-geometry");
    return false;
  }
  const placedPoint = (point: number): THREE.Vector3 =>
    new THREE.Vector3().fromArray(points, 3 * point).applyMatrix4(
      mesh.matrixWorld,
    );
  let surface:
    | AutoMovieRenderInspectionGeometry.IPartSurface["read"]
    | null
    | undefined;
  const axis: THREE.Vector3 = new THREE.Vector3();
  for (const [index, [from, to]] of capsuleSegments(capsules).entries()) {
    const start: THREE.Vector3 = placedPoint(from);
    const end: THREE.Vector3 = placedPoint(to);
    const length: number = axis.subVectors(end, start).length();
    if (length <= 0) continue;
    if (!affordsCollisionWork(budget, "parts", 1)) return true;
    const segment: THREE.Line3 = new THREE.Line3(start, end);
    const radius: number = Math.max(radiusAt(from), radiusAt(to));
    const part: IAutoMovieSceneCollision.IPart = collisionCapsule(
      `${identity}/segment/${index}`,
      group,
      segment,
      axis,
      length,
      radius,
    );
    if (surface === undefined) {
      const topology: ICollisionTopology | null =
        explainUnreadMesh(mesh) === undefined &&
        mesh.constructor === THREE.Mesh
          ? readCollisionTopology(mesh.geometry)
          : null;
      surface =
        topology === null
          ? null
          : prepareLazyCollisionSurface(
              budget,
              topology,
              (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
                target
                  .fromBufferAttribute(topology.positions, vertex)
                  .applyMatrix4(mesh.matrixWorld),
            );
    }
    const closest: THREE.Vector3 = new THREE.Vector3();
    add(
      part,
      surface === null
        ? undefined
        : {
            read: surface,
            owns: (point: THREE.Vector3): boolean =>
              segment
                .closestPointToPoint(point, true, closest)
                .distanceTo(point) <= radius,
          },
    );
  }
  return false;
}
