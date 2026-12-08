import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import { placeDisplayedBox } from "../displayed-geometry/placeDisplayedBox";
import { readRigidDisplayedGeometry } from "../displayed-geometry/readRigidDisplayedGeometry";
import { readSkinnedDisplayEnvelope } from "../displayed-geometry/readSkinnedDisplayEnvelope";
import { supportsStockDisplayedMaterial } from "../displayed-geometry/supportsStockDisplayedMaterial";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { AddCollisionPart } from "./AddCollisionPart";
import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";
import type { ICachedRigidMesh } from "./ICachedRigidMesh";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionTopology } from "./ICollisionTopology";
import { RIGID_SURFACE_SNAPSHOTS } from "./RIGID_SURFACE_SNAPSHOTS";
import { admitCollisionVertices } from "./admitCollisionVertices";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { readSkin } from "./readSkin";
import { sameMatrix16 } from "./sameMatrix16";

/**
 * Read one ordinary drawn mesh: an exact box, a closed static surface or a
 * stock skin.
 *
 * A box is an exact displayed solid. A closed static mesh and a stock skin are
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
  if (!supportsStockDisplayedMaterial(mesh))
    return withoutGeometry("custom-appearance");
  if (mesh.geometry.morphAttributes.position?.length)
    return withoutGeometry("morph-targets");
  const skin: PosedSkinnedMesh | undefined =
    isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
  if (skin === undefined && mesh.constructor !== THREE.Mesh)
    return withoutGeometry("custom-mesh");
  if (skin !== undefined) {
    const topology: ICollisionTopology | null =
      readCollisionTopology(mesh.geometry);
    if (topology === null) return withoutGeometry("no-displayed-geometry");
    let admitted: boolean = false;
    const bounds: IAutoMovieSubjectBox | "budget" | null =
      readSkinnedDisplayEnvelope(skin, (): boolean => {
        admitted = admitCollisionVertices(
          budget,
          topology.positions.count,
        );
        return admitted;
      });
    if (bounds === "budget")
      return withoutGeometry(COLLISION_BOUND_BUDGET_REASON);
    if (bounds === null) return withoutGeometry("no-displayed-geometry");
    return add(
      { ...identity, geometry: { kind: "envelope", bounds } },
      { read: readSkin(skin, topology, budget, admitted) },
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
  // Cross-frame rigid mesh cache (JoltPhysics `NON_MOVING` / Bullet3 `btDbvt`
  // dirty-transform pattern): when a rigid mesh's world matrix, versioned
  // geometry, material and identity are unchanged under an unbounded surface
  // budget, reuse its immutable part, box and warm lazy surface snapshot.
  const singleMaterial: THREE.Material | undefined = Array.isArray(
    mesh.material,
  )
    ? undefined
    : mesh.material;
  const canCacheRigid: boolean =
    readings.rigidMeshes !== undefined &&
    budget.posedVertices > 1e12 &&
    singleMaterial !== undefined;
  if (canCacheRigid) {
    const cached: ICachedRigidMesh | undefined = readings.rigidMeshes!.get(
      mesh,
    );
    if (
      cached !== undefined &&
      cached.geometry === mesh.geometry &&
      cached.material === singleMaterial &&
      cached.rigid === rigid &&
      cached.id === identity.id &&
      cached.groupKind === identity.group?.kind &&
      cached.groupId === identity.group?.id &&
      cached.region === identity.region &&
      sameMatrix16(cached.world.elements, mesh.matrixWorld.elements)
    )
      return add(cached.part, cached.surface, cached.reason);
  }
  // A rigid mesh's surface is its fixed topology under its world matrix,
  // copied here, so a lazy read poses it where it stood at collection even
  // after the scene has been placed at another instant.
  const world: THREE.Matrix4 = mesh.matrixWorld.clone();
  function emitRigid(
    part: IAutoMovieSceneCollision.IPart,
    surface?: ICollisionPartSurface,
    reason?: string,
  ): void {
    if (canCacheRigid && singleMaterial !== undefined)
      readings.rigidMeshes!.set(mesh, {
        geometry: mesh.geometry,
        material: singleMaterial,
        rigid: rigid!,
        world,
        id: identity.id,
        groupKind: identity.group?.kind,
        groupId: identity.group?.id,
        region: identity.region,
        part,
        surface,
        reason,
      });
    add(part, surface, reason);
  }
  const { topology, localBox }: IRigidGeometry = rigid;
  function placed(vertex: number, target: THREE.Vector3): THREE.Vector3 {
    return target
      .fromBufferAttribute(topology!.positions, vertex)
      .applyMatrix4(world);
  }
  const box: IAutoMoviePreparePhysicalGeometry.ICollider | null =
    localBox === null ? null : placeDisplayedBox(identity.id, localBox, world);
  if (box !== null) {
    let surface: ICollisionPartSurface | undefined;
    if (topology !== null) {
      surface = {
        read: prepareLazyCollisionSurface(
          budget,
          topology,
          placed,
          0,
          undefined,
          false,
          true,
        ),
        snapshot: true,
      };
      RIGID_SURFACE_SNAPSHOTS.set(surface, { topology, world });
    }
    return emitRigid(
      {
        ...identity,
        geometry: { kind: "shape", basis: "displayed", collider: box },
      },
      surface,
    );
  }
  if (topology === null)
    return emitRigid({ ...identity, geometry: null }, undefined, "no-displayed-geometry");
  if (!topology.closed)
    return emitRigid({ ...identity, geometry: null }, undefined, "open-surface");
  const bounds: IAutoMovieSubjectBox | null = readCollisionWorldBox(
    topology.bounds,
    world,
  );
  if (bounds === null)
    return emitRigid({ ...identity, geometry: null }, undefined, "no-displayed-geometry");
  const surface: ICollisionPartSurface = {
    read: prepareLazyCollisionSurface(
      budget,
      topology,
      placed,
      0,
      undefined,
      false,
      true,
    ),
    snapshot: true,
  };
  RIGID_SURFACE_SNAPSHOTS.set(surface, { topology, world });
  emitRigid({ ...identity, geometry: { kind: "envelope", bounds } }, surface);
}
