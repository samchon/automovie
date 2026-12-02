import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../AutoMovieRenderInspectionGeometry";
import { AutoMovieRenderSkinnedMesh } from "../../AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../AutoMovieRenderThreeKind";
import { readCollisionTopology } from "./readCollisionTopology";
import { placeDisplayedBox, readDisplayedBox } from "./readDisplayedBox";

/*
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
 * Parameter budget: Posed vertices the frame may still spend; charged when a
 * surface is read.
 * Parameter add: Receives the part, its lazy surface and any unsupported reason.
 */
export function readCollisionMesh(
  mesh: THREE.Mesh,
  identity: Omit<IAutoMovieSceneCollision.IPart, "geometry">,
  budget: IReadCollisionMeshBudget,
  add: readCollisionMesh.IAdd,
): void {
  function unsupported(reason: string): void {
    return add({ ...identity, geometry: null }, undefined, reason);
  }
  if (!readDisplayedBox.supportsStockMaterial(mesh))
    return unsupported("custom-appearance");
  if (mesh.geometry.morphAttributes.position?.length)
    return unsupported("morph-targets");
  const skin: AutoMovieRenderSkinnedMesh | undefined =
    AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
  if (skin === undefined && mesh.constructor !== THREE.Mesh)
    return unsupported("custom-mesh");
  const topology: readCollisionTopology.ITopology | null =
    readCollisionTopology(mesh.geometry);
  if (skin !== undefined) {
    const bounds: IAutoMovieSubjectBox | null =
      readDisplayedBox.skinEnvelope(skin);
    const read: AutoMovieRenderInspectionGeometry.IPartSurface["read"] | null =
      topology === null ? null : readSkin(skin, topology, budget);
    if (bounds === null || read === null)
      return unsupported("no-displayed-geometry");
    return add(
      { ...identity, geometry: { kind: "envelope", bounds } },
      { read },
    );
  }
  // A rigid mesh's surface is its fixed topology under its world matrix,
  // copied here, so a lazy read poses it where it stood at collection even
  // after the scene has been placed at another instant.
  const world: THREE.Matrix4 = mesh.matrixWorld.clone();
  function placed(vertex: number, target: THREE.Vector3): THREE.Vector3 {
    return target
      .fromBufferAttribute(topology!.positions, vertex)
      .applyMatrix4(world);
  }
  const localBox: THREE.Box3 | null = readDisplayedBox(mesh.geometry);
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
        : {
            read: readCollisionTopology.lazySurface(budget, topology, placed),
            snapshot: true,
          },
    );
  if (topology === null) return unsupported("no-displayed-geometry");
  if (!topology.closed) return unsupported("open-surface");
  const bounds: IAutoMovieSubjectBox | null = readCollisionTopology.worldBox(
    topology.bounds,
    world,
  );
  if (bounds === null) return unsupported("no-displayed-geometry");
  add(
    { ...identity, geometry: { kind: "envelope", bounds } },
    {
      read: readCollisionTopology.lazySurface(budget, topology, placed),
      snapshot: true,
    },
  );
}

/*
 * The callback shape every collision source reports parts through.
 */
export namespace readCollisionMesh {
  /*
   * Receives one part, its optional lazy surface and an optional unsupported
   * reason.
   */
  export type IAdd = (
    part: IAutoMovieSceneCollision.IPart,
    surface?: AutoMovieRenderInspectionGeometry.IPartSurface,
    reason?: string,
  ) => void;
}

/*
 * A stock skin's drawn surface, posed by its owner's draw method and charged to
 * the vertex budget only when a candidate pair reads it.
 */
function readSkin(
  mesh: AutoMovieRenderSkinnedMesh,
  topology: readCollisionTopology.ITopology,
  budget: IReadSkinBudget,
): AutoMovieRenderInspectionGeometry.IPartSurface["read"] | null {
  const e: number[] = mesh.matrixWorld.elements;
  const error: number =
    mesh.tolerance() *
    Math.max(
      Math.hypot(e[0]!, e[4]!, e[8]!),
      Math.hypot(e[1]!, e[5]!, e[9]!),
      Math.hypot(e[2]!, e[6]!, e[10]!),
    ) *
    3;
  return readCollisionTopology.lazySurface(
    budget,
    topology,
    (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
      mesh.getVertexPosition(vertex, target).applyMatrix4(mesh.matrixWorld),
    error,
    dominantJoints(mesh),
  );
}

/*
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

interface IReadSkinBudget {
  posedVertices: number;
  parts?: number;
}
