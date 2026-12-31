import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigSolidGround,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";

/** Take a flat ground in the form in which distances are read. */
export function packGround(
  solid: IAutoMovieRigSolidGround,
  height: number,
  slopeX: number,
  slopeZ: number,
): IClearanceGround {
  const { boundary, holes } = solid.ground;
  const rings: readonly (readonly IAutoMovieVector2[])[] = [
    boundary,
    ...holes,
  ].map((ring) => ring.map(({ x, z }) => ({ x, y: z })));
  const outer: readonly IAutoMovieVector2[] = rings[0]!;
  let minX: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < outer.length; ++i) {
    const p: IAutoMovieVector2 = outer[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minZ) minZ = p.y;
    if (p.y > maxZ) maxZ = p.y;
  }
  return {
    type: "ground",
    solid,
    height,
    slopeX,
    slopeZ,
    steep: AutoMovieGeometryMath.hypot(slopeX, 1, slopeZ),
    bounds: [minX, minZ, maxX, maxZ],
    rings,
  };
}
