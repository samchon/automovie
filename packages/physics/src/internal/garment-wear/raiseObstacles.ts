import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import { surfaceFault } from "../clearance/surfaceFault";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import { raiseSurface } from "./raiseSurface";
import { readGarmentNear } from "./readGarmentNear";

/**
 * Raise what a cloth lies on, so that a sheet that touches it has its middle at the clearance of each.
 *
 * When raising an open surface outward by a positive offset, extrude it into a closed slab between the
 * unraised surface and the raised face so points lying on or inside the clearance band cannot slip behind
 * the raised sheet undetected.
 *
 * @param thickness Metres of the cloth.
 */
export function raiseObstacles(
  obstacles: readonly IGarmentObstacle[],
  thickness: number,
): readonly IAutoMovieRigSolidMesh[] {
  return obstacles.flatMap((obstacle, index) => {
    const by: number = Math.max(
      0,
      obstacle.clearance + (readGarmentNear(thickness) - thickness) / 2,
    );
    const id: string = `${index}`;
    const raised: IAutoMovieRigSolidMesh | null = raiseSurface(obstacle, by, id);
    if (!raised) return [];
    if (raised.closed || !(by > 0)) return [raised];
    const slab: IAutoMovieRigSolidMesh | null = extrudeOpenSlab(obstacle, raised, id);
    return [slab ?? raised];
  });
}

/** Close a raised open manifold surface into a solid slab spanning `[0, by]` along its outward normals. */
function extrudeOpenSlab(
  obstacle: IGarmentObstacle,
  raised: IAutoMovieRigSolidMesh,
  id: string,
): IAutoMovieRigSolidMesh | null {
  const base: IAutoMovieRigSolidMesh | null = raiseSurface(obstacle, 0, id);
  if (!base || base.positions.length !== raised.positions.length) return null;
  const vertCount: number = base.positions.length / 3;
  const srcIndices = raised.indices;
  const edgeCounts: Map<string, number> = new Map();
  const directedEdges: [number, number][] = [];
  for (let t: number = 0; t + 2 < srcIndices.length; t += 3) {
    const a: number = srcIndices[t]!;
    const b: number = srcIndices[t + 1]!;
    const c: number = srcIndices[t + 2]!;
    const tri: readonly (readonly [number, number])[] = [[a, b], [b, c], [c, a]];
    for (const [u, v] of tri) {
      const key: string = `${u},${v}`;
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
      directedEdges.push([u, v]);
    }
  }
  const boundary: [number, number][] = [];
  for (const [u, v] of directedEdges) {
    const fwd: number = edgeCounts.get(`${u},${v}`) ?? 0;
    const rev: number = edgeCounts.get(`${v},${u}`) ?? 0;
    if (fwd === 1 && rev === 0) boundary.push([u, v]);
    else if (fwd > 1) return null;
  }
  if (boundary.length === 0) return null;
  const positions: Float64Array = new Float64Array(2 * base.positions.length);
  positions.set(base.positions, 0);
  positions.set(raised.positions, base.positions.length);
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
  return surfaceFault(slab) === null ? slab : null;
}
