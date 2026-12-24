import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import { placeDisplayedBox } from "../displayed-geometry/placeDisplayedBox";
import { readRigidDisplayedGeometry } from "../displayed-geometry/readRigidDisplayedGeometry";
import type { AddCollisionPart } from "./AddCollisionPart";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { IPosedCollisionPart } from "./IPosedCollisionPart";
import { isPosedMesh } from "./isPosedMesh";
import { prepareRigidCollisionSurface } from "./prepareRigidCollisionSurface";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { readPosedCollisionPart } from "./readPosedCollisionPart";

/**
 * Read one ordinary drawn mesh: an exact box, a static surface or a posed one.
 *
 * A box is an exact displayed solid. A static mesh, open or closed, and a skin are
 * conservative world envelopes whose drawn surface is posed only when a
 * candidate pair needs it. A rigid mesh's surface is posed from its world
 * matrix copied at collection (a snapshot); a skin's from the live pose. A
 * skin labels each vertex with its dominant joint, so a named allowance can be
 * scoped to bones.
 *
 * @param mesh The drawn mesh.
 * @param identity Its collision identity and ownership.
 * @param budget Posed vertices available for exact bounds and surfaces.
 * @param add Receives the part, its surface and any coverage reason.
 * @param readings The calling reader's rigid geometry readings.
 */
export function readCollisionMesh(
  mesh: THREE.Mesh,
  identity: Omit<IAutoMovieSceneCollision.IPart, "geometry">,
  budget: ICollectCollisionPartsBudget,
  add: AddCollisionPart,
  readings: ICollisionGeometryReadings,
): void {
  function withoutGeometry(reason: string): void {
    return add({ ...identity, geometry: null }, undefined, reason);
  }
  const unread: string | undefined = explainUnreadMesh(mesh);
  if (unread !== undefined) return withoutGeometry(unread);
  if (isPosedMesh(mesh)) {
    const posed: IPosedCollisionPart | string = readPosedCollisionPart(
      mesh,
      budget,
      readings,
    );
    return typeof posed === "string"
      ? withoutGeometry(posed)
      : add(
          { ...identity, geometry: { kind: "envelope", bounds: posed.bounds } },
          posed.surface,
        );
  }
  let rigid: IRigidGeometry | undefined =
    readings.readRigid !== undefined
      ? readings.readRigid(mesh.geometry)
      : readings.rigid.get(mesh.geometry);
  if (rigid === undefined)
    readings.rigid.set(
      mesh.geometry,
      (rigid = readRigidDisplayedGeometry(mesh.geometry)),
    );
  // A rigid mesh's surface is its fixed topology under its world matrix,
  // copied here, so a lazy read poses it where it stood at collection even
  // after the scene has been placed at another instant.
  const world: THREE.Matrix4 = mesh.matrixWorld.clone();
  const { topology, localBox }: IRigidGeometry = rigid;
  const box: IAutoMoviePreparePhysicalGeometry.ICollider | null =
    localBox === null ? null : placeDisplayedBox(identity.id, localBox, world);
  if (box !== null)
    return add(
      {
        ...identity,
        geometry: { kind: "shape", basis: "displayed", collider: box },
      },
      topology === null
        ? undefined
        : prepareRigidCollisionSurface(budget, topology, world),
    );
  if (topology === null) return withoutGeometry("no-displayed-geometry");
  const bounds: IAutoMovieSubjectBox | null = readCollisionWorldBox(
    topology.bounds,
    world,
  );
  if (bounds === null) return withoutGeometry("no-displayed-geometry");
  add(
    { ...identity, geometry: { kind: "envelope", bounds } },
    prepareRigidCollisionSurface(budget, topology, world),
  );
}
