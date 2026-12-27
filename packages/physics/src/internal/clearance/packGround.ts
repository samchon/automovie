import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolidGround } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";

/** Take a flat ground in the form in which distances are read. */
export function packGround(
  solid: IAutoMovieRigSolidGround,
  height: number,
  slopeX: number,
  slopeZ: number,
): IClearanceGround {
  const { boundary, holes } = solid.ground;
  return {
    type: "ground",
    solid,
    height,
    slopeX,
    slopeZ,
    steep: AutoMovieGeometryMath.hypot(slopeX, 1, slopeZ),
    rings: [boundary, ...holes].map((ring) =>
      ring.map(({ x, z }) => ({ x, y: z })),
    ),
  };
}
