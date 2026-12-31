import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import { readSkinnedDisplayEnvelope } from "../displayed-geometry/readSkinnedDisplayEnvelope";
import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";
import type { ICollectCollisionPartsBudget } from "./ICollectCollisionPartsBudget";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IPosedCollisionPart } from "./IPosedCollisionPart";
import type { IPosedSurface } from "./IPosedSurface";
import { listDrawnPieces } from "./listDrawnPieces";
import { poseSurface } from "./poseSurface";
import { readJoinedTopology } from "./readJoinedTopology";
import { readSkin } from "./readSkin";
import { spendCollisionWork } from "./spendCollisionWork";

/**
 * Read a mesh that joints or morph targets move, with the morph regions that are
 * drawn as pieces of it.
 *
 * The engine's skins bound themselves by their joints, and their surface is
 * posed when a pair asks for it. Any other mesh is posed at once through its own
 * vertex reader, which three draws alike.
 *
 * @returns The part, or the reason it has no geometry.
 */
export function readPosedCollisionPart(
  mesh: THREE.Mesh,
  budget: ICollectCollisionPartsBudget,
  readings: ICollisionGeometryReadings,
): IPosedCollisionPart | string {
  const drawn: readonly THREE.Mesh[] = listDrawnPieces(mesh);
  const skins: readonly PosedSkinnedMesh[] = drawn.filter(
    isAutoMovieSkinnedMesh,
  );
  const pieces: readonly THREE.Mesh[] = skins.length === drawn.length
    ? skins
    : [mesh];
  const topology: ICollisionTopology | null = readJoinedTopology(
    pieces,
    readings,
  );
  if (topology === null) return "no-displayed-geometry";
  const vertices: number = topology.positions.count;
  let admitted: boolean = false;
  function admit(): boolean {
    return (admitted ||= spendCollisionWork(budget, "posedVertices", vertices));
  }
  if (pieces !== skins) {
    if (!admit()) return COLLISION_BOUND_BUDGET_REASON;
    const surface: IPosedSurface = poseSurface(
      topology,
      (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
        mesh.getVertexPosition(vertex, target).applyMatrix4(mesh.matrixWorld),
      0,
      undefined,
    );
    return surface.bounds.isEmpty()
      ? "no-displayed-geometry"
      : {
          bounds: {
            min: {
              x: surface.bounds.min.x,
              y: surface.bounds.min.y,
              z: surface.bounds.min.z,
            },
            max: {
              x: surface.bounds.max.x,
              y: surface.bounds.max.y,
              z: surface.bounds.max.z,
            },
          },
          surface: { read: () => ({ success: true, surface }), snapshot: true },
        };
  }
  let bounds: IAutoMovieSubjectBox | undefined;
  for (const skin of skins) {
    const held: IAutoMovieSubjectBox | "budget" | "undecided" | null = readSkinnedDisplayEnvelope(
      skin,
      admit,
    );
    if (held === "budget") return COLLISION_BOUND_BUDGET_REASON;
    if (held === "undecided") return "undecided-skin";
    if (held === null) return "no-displayed-geometry";
    bounds =
      bounds === undefined
        ? held
        : {
            min: {
              x: Math.min(bounds.min.x, held.min.x),
              y: Math.min(bounds.min.y, held.min.y),
              z: Math.min(bounds.min.z, held.min.z),
            },
            max: {
              x: Math.max(bounds.max.x, held.max.x),
              y: Math.max(bounds.max.y, held.max.y),
              z: Math.max(bounds.max.z, held.max.z),
            },
          };
  }
  return {
    bounds: bounds!,
    surface: { vertices, read: readSkin(skins, topology, budget, admitted) },
  };
}
