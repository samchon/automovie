import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { readCollisionTopology } from "./readCollisionTopology";
import { admitCollisionVertices } from "./admitCollisionVertices";
import type { ICollisionTopology } from "./ICollisionTopology";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { prepareLazyPosedCollisionSurface } from "./prepareLazyPosedCollisionSurface";
import { readCollisionWorldBox } from "./readCollisionWorldBox";
import { placeDisplayedBox } from "../displayed-geometry/placeDisplayedBox";
import { readRigidDisplayedGeometry } from "../displayed-geometry/readRigidDisplayedGeometry";
import { readSkinnedDisplayEnvelope } from "../displayed-geometry/readSkinnedDisplayEnvelope";
import { supportsStockDisplayedMaterial } from "../displayed-geometry/supportsStockDisplayedMaterial";
import type { AddCollisionPart } from "./AddCollisionPart";
import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";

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
 * Parameter mesh: The drawn mesh.
 * Parameter identity: Its collision identity and ownership.
 * Parameter budget: Posed vertices available for exact bounds and surfaces.
 * Parameter add: Receives the part, its surface and any coverage reason.
 */
export function readCollisionMesh(
  mesh: THREE.Mesh,
  identity: Omit<IAutoMovieSceneCollision.IPart, "geometry">,
  budget: IReadCollisionMeshBudget,
  add: AddCollisionPart,
): void {
  function withoutGeometry(reason: string): void {
    return add({ ...identity, geometry: null }, undefined, reason);
  }
  if (!supportsStockDisplayedMaterial(mesh))
    return withoutGeometry("custom-appearance");
  if (mesh.geometry.morphAttributes.position?.length)
    return withoutGeometry("morph-targets");
  const skin: AutoMovieRenderSkinnedMesh | undefined =
    AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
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
  // A rigid mesh's surface is its fixed topology under its world matrix,
  // copied here, so a lazy read poses it where it stood at collection even
  // after the scene has been placed at another instant.
  const world: THREE.Matrix4 = mesh.matrixWorld.clone();
  const { topology, localBox } = readRigidDisplayedGeometry(
    mesh.geometry,
  );
  function placed(vertex: number, target: THREE.Vector3): THREE.Vector3 {
    return target
      .fromBufferAttribute(topology!.positions, vertex)
      .applyMatrix4(world);
  }
  const box: IAutoMoviePreparePhysicalGeometry.ICollider | null =
    localBox === null
      ? null
      : placeDisplayedBox(identity.id, localBox, world);
  if (box !== null)
    return add(
      {
        ...identity,
        geometry: { kind: "shape", basis: "displayed", collider: box },
      },
      topology === null
        ? undefined
        : {
            read: prepareLazyCollisionSurface(budget, topology, placed),
            snapshot: true,
          },
    );
  if (topology === null) return withoutGeometry("no-displayed-geometry");
  if (!topology.closed) return withoutGeometry("open-surface");
  const bounds: IAutoMovieSubjectBox | null = readCollisionWorldBox(
    topology.bounds,
    world,
  );
  if (bounds === null) return withoutGeometry("no-displayed-geometry");
  add(
    { ...identity, geometry: { kind: "envelope", bounds } },
    {
      read: prepareLazyCollisionSurface(budget, topology, placed),
      snapshot: true,
    },
  );
}

/**
 * Read a stock skin's drawn surface under the same admission as its exact bound.
 */
function readSkin(
  mesh: AutoMovieRenderSkinnedMesh,
  topology: ICollisionTopology,
  budget: IReadCollisionMeshBudget,
  admitted: boolean,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] {
  return prepareLazyPosedCollisionSurface(
    budget,
    topology,
    () => {
      const e: number[] = mesh.matrixWorld.elements;
      const scale: number = Math.max(
        Math.hypot(e[0]!, e[4]!, e[8]!),
        Math.hypot(e[1]!, e[5]!, e[9]!),
        Math.hypot(e[2]!, e[6]!, e[10]!),
      );
      const vertices: ReturnType<
        typeof AutoMovieRenderSkinnedMesh.prepareCollisionVertices
      > = AutoMovieRenderSkinnedMesh.prepareCollisionVertices(mesh);
      const local: (vertex: number, target: THREE.Vector3) => THREE.Vector3 =
        vertices?.read ??
        ((vertex: number, target: THREE.Vector3): THREE.Vector3 =>
          mesh.getVertexPosition(vertex, target));
      return {
        pose: (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
          local(vertex, target).applyMatrix4(mesh.matrixWorld),
        error: (vertices?.tolerance ?? mesh.tolerance()) * scale * 3,
      };
    },
    dominantJoints(mesh),
    admitted,
  );
}

/**
 * Name the joint with the largest weight of each vertex, from the drawn skin
 * buffers.
 */
function dominantJoints(
  mesh: AutoMovieRenderSkinnedMesh,
): ((vertex: number) => string | undefined) | undefined {
  const indices:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("skinIndex");
  const weights:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("skinWeight");
  const bones: THREE.Bone[] | undefined = mesh.skeleton?.bones;
  if (indices === undefined || weights === undefined || bones === undefined)
    return undefined;
  return (vertex: number): string | undefined => {
    let best: number = -1;
    let weight: number = -Infinity;
    for (let k: number = 0; k < weights.itemSize; ++k) {
      const w: number = weights.getComponent(vertex, k);
      if (w > weight) {
        weight = w;
        best = indices.getComponent(vertex, k);
      }
    }
    const name: string | undefined = bones[best]?.name;
    return name === undefined || name === "" ? undefined : name;
  };
}

interface IReadCollisionMeshBudget {
  posedVertices: number;
  parts?: number;
}
