import { affordsCollisionWork } from "./affordsCollisionWork";
import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import { supportsStockDisplayedMaterial } from "../displayed-geometry/supportsStockDisplayedMaterial";
import type { AddCollisionPart } from "./AddCollisionPart";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionTopology } from "./ICollisionTopology";
import { collisionCapsule } from "./collisionCapsule";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";

/**
 * Read a drawn cord as enclosing capsules around consecutive points of it, one
 * deformable body, with the tube drawn through them as their surface.
 *
 * The tube's ring vertices lie on the radius around each point, and every quad
 * between two rings lies in the convex capsule of their segment with the larger
 * of the two radii, so the capsules enclose the drawn tube: their separation
 * proves clearance.
 *
 * @param mesh The drawn tube.
 * @param identity The cord's path; segments append `/segment/<i>`.
 * @param cord The points and radius recorded with the tube.
 * @param budget Parts and posed vertices the frame may still spend.
 * @param add Receives each segment part and its share of the tube surface.
 * @returns Whether the part allowance prevented reading a cord part.
 */
export function readCollisionCord(
  mesh: THREE.Mesh,
  identity: string,
  cord: AutoMovieRenderCollisionSource.ICord,
  budget: ICollectCollisionPartsBudget,
  add: AddCollisionPart,
): boolean {
  const group: IAutoMovieSceneCollision.IGroup = {
    id: identity,
    kind: "deformable-body",
  };
  const e: number[] = mesh.matrixWorld.elements;
  // The largest singular value of the linear part, bounded by its Frobenius norm.
  const stretch: number = Math.hypot(
    e[0]!,
    e[1]!,
    e[2]!,
    e[4]!,
    e[5]!,
    e[6]!,
    e[8]!,
    e[9]!,
    e[10]!,
  );
  // The tube's Float32 ring vertices lie on the radius; keep them inside.
  function radiusAt(point: number): number {
    const radius: number =
      typeof cord.radius === "number" ? cord.radius : cord.radius[point]!;
    return radius * stretch * (1 + 2 ** -16) + 2 ** -20;
  }
  if (cord.points.length < 6 || (typeof cord.radius === "number" && cord.radius <= 0)) {
    if (!affordsCollisionWork(budget, "parts", 1)) return true;
    add({ id: identity, geometry: null }, undefined, "no-displayed-geometry");
    return false;
  }
  function placedPoint(offset: number): THREE.Vector3 {
    return new THREE.Vector3(
      cord.points[offset],
      cord.points[offset + 1],
      cord.points[offset + 2],
    ).applyMatrix4(mesh.matrixWorld);
  }
  let surface:
    | AutoMovieRenderInspectionGeometry.IPartSurface["read"]
    | null
    | undefined;
  const axis: THREE.Vector3 = new THREE.Vector3();
  let end: THREE.Vector3 = placedPoint(0);
  for (let offset: number = 3; offset + 2 < cord.points.length; offset += 3) {
    const start: THREE.Vector3 = end;
    end = placedPoint(offset);
    const length: number = axis.subVectors(end, start).length();
    if (length <= 0) continue;
    if (!affordsCollisionWork(budget, "parts", 1)) return true;
    const segment: THREE.Line3 = new THREE.Line3(start, end);
    const radius: number = Math.max(
      radiusAt(offset / 3 - 1),
      radiusAt(offset / 3),
    );
    const part: IAutoMovieSceneCollision.IPart = collisionCapsule(
      `${identity}/segment/${offset / 3 - 1}`,
      group,
      segment,
      axis,
      length,
      radius,
    );
    if (surface === undefined) {
      const topology: ICollisionTopology | null =
        supportsStockDisplayedMaterial(mesh, "collision") &&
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
