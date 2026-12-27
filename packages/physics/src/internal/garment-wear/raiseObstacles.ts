import type {
  IAutoMovieGarmentSolver,
  IAutoMovieRigSolidMesh,
} from "@automovie/interface";

import { surfaceFault } from "../clearance/surfaceFault";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import type { IRaisedSolid } from "./IRaisedSolid";
import { raiseSurface } from "./raiseSurface";
import { readGarmentNear } from "./readGarmentNear";

/**
 * Raise what a cloth lies on, so that a sheet that touches it has its middle at the clearance of each.
 *
 * When raising an open surface outward by a positive offset, extrude it into a closed slab between the
 * unraised surface and the raised face so points lying on or inside the clearance band cannot slip behind
 * the raised sheet undetected.
 *
 * @param obstacles Skin first, then the surfaces below this layer.
 * @param material Base thickness in metres or full thicknesses of this cloth.
 * @param deviation Distance already included for an approximate skin.
 */
export function raiseObstacles(
  obstacles: readonly IGarmentObstacle[],
  material: number | IAutoMovieGarmentSolver.IThickness,
  deviation: number = 0,
): readonly IRaisedSolid[] {
  const thickness: number = typeof material === "number"
    ? material
    : material.base;
  const varies: boolean = typeof material !== "number" &&
    material.faces !== undefined;
  const near: number = readGarmentNear(thickness);
  return obstacles.flatMap((obstacle, index) => {
    const id: string = String(index);
    if (index === 0 && varies) {
      // Skin contact requires max(stated clearance, local radius + deviation).
      // Split the contact tolerance equally between the obstacle and the sheet.
      const clearance: number = Math.max(0, obstacle.clearance - deviation + near / 2);
      return raise(obstacle, deviation + near / 2, id).map((solid) => ({ ...solid, clearance }));
    }
    const by: number = obstacle.clearance + (near - thickness) / 2;
    const { indices, thickness: lower } = obstacle;
    if (!lower?.faces) return raise(obstacle, Math.max(0, by), id);
    // A single offset cannot represent a material step. Extrude each equal
    // height region in its own right, keeping its side walls at the step.
    const groups = new Map<number, number[]>();
    for (let k: number = 0; k < indices.length; k += 3) {
      const offset: number = Math.max(0, by + (lower.faces[k / 3]! - lower.base) / 2);
      let group = groups.get(offset);
      if (!group) {
        group = [];
        groups.set(offset, group);
      }
      group.push(indices[k]!, indices[k + 1]!, indices[k + 2]!);
    }
    return [...groups].flatMap(([offset, rows], i) =>
      raise({ ...obstacle, indices: rows }, offset, `${id}.${i}`));
  });

  function raise(
    obstacle: IGarmentObstacle,
    by: number,
    id: string,
  ): IAutoMovieRigSolidMesh[] {
    const raised = raiseSurface(obstacle, by, id, (surface, base) =>
      extrudeOpenSlab(base, surface, obstacle.incidence),
    );
    return raised ? [raised] : [];
  }
}

/** Close a raised open manifold surface into a solid slab spanning `[0, by]` along its outward normals. */
function extrudeOpenSlab(
  base: Float64Array,
  raised: IAutoMovieRigSolidMesh,
  incidence: IGarmentObstacle["incidence"],
): IAutoMovieRigSolidMesh | null {
  const vertCount: number = base.length / 3;
  const srcIndices = raised.indices;
  /** How often each side of a triangle is there, by its two corners in their order. */
  const edgeCounts: Map<number, number> = new Map();
  const directedEdges: [number, number][] = [];
  for (let t: number = 0; t + 2 < srcIndices.length; t += 3) {
    const a: number = srcIndices[t]!;
    const b: number = srcIndices[t + 1]!;
    const c: number = srcIndices[t + 2]!;
    const tri: readonly (readonly [number, number])[] = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [u, v] of tri) {
      const key: number = u * vertCount + v;
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
      directedEdges.push([u, v]);
    }
  }
  const boundary: [number, number][] = [];
  for (const [u, v] of directedEdges) {
    const fwd: number = edgeCounts.get(u * vertCount + v) ?? 0;
    const rev: number = edgeCounts.get(v * vertCount + u) ?? 0;
    if (fwd === 1 && rev === 0) boundary.push([u, v]);
    else if (fwd > 1) return null;
  }
  if (boundary.length === 0) return null;
  const positions: Float64Array = new Float64Array(2 * base.length);
  positions.set(base, 0);
  positions.set(raised.positions, base.length);
  const indices: Uint32Array = new Uint32Array(
    2 * srcIndices.length + 6 * boundary.length,
  );
  let out: number = 0;
  // Bottom face (reversed winding -> outward normal points opposite to raise direction).
  for (let t: number = 0; t + 2 < srcIndices.length; t += 3) {
    indices[out++] = srcIndices[t]!;
    indices[out++] = srcIndices[t + 2]!;
    indices[out++] = srcIndices[t + 1]!;
  }
  // Top face (original winding shifted by vertCount).
  for (let t: number = 0; t + 2 < srcIndices.length; t += 3) {
    indices[out++] = vertCount + srcIndices[t]!;
    indices[out++] = vertCount + srcIndices[t + 1]!;
    indices[out++] = vertCount + srcIndices[t + 2]!;
  }
  // Boundary side quads matching top/bottom opposite half-edges.
  for (const [u, v] of boundary) {
    indices[out++] = u;
    indices[out++] = v;
    indices[out++] = vertCount + v;
    indices[out++] = u;
    indices[out++] = vertCount + v;
    indices[out++] = vertCount + u;
  }
  const slab: IAutoMovieRigSolidMesh = {
    ...raised,
    positions,
    indices,
    closed: true,
  };
  return surfaceFault(slab, incidence) === null ? slab : null;
}
