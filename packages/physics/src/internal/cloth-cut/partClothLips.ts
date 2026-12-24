import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClothLip } from "./IClothLip";

/**
 * Draw each lip of a fresh cut back into its own piece by a distance, in the plane of its
 * faces. The lips begin in one place, and contact needs them apart.
 */
export function partClothLips(
  positions: Float64Array,
  lips: readonly IClothLip[],
  distance: number,
): void {
  const inward: Map<number, IAutoMovieVector3[]> = new Map();
  const point = (particle: number): IAutoMovieVector3 =>
    ({
      x: positions[3 * particle]!,
      y: positions[3 * particle + 1]!,
      z: positions[3 * particle + 2]!,
    });
  for (const { face, parted } of lips) {
    const [a, b, c] = face.map(
      point,
    ) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    const along: IAutoMovieVector3 = V.normalize(V.subtract(b, a));
    const across: IAutoMovieVector3 = V.subtract(c, a);
    const way: IAutoMovieVector3 = V.normalize(
      V.addScaled(across, along, -V.dot(across, along)),
    );
    for (const end of [0, 1] as const) {
      if (!parted[end]) continue;
      const list: IAutoMovieVector3[] | undefined = inward.get(face[end]);
      if (list) list.push(way);
      else inward.set(face[end], [way]);
    }
  }
  for (const [particle, [first, second]] of inward) {
    // The one place that lies as far behind both lips of a corner.
    const back: IAutoMovieVector3 = second
      ? V.scale(
          V.add(first!, second),
          distance / Math.max(TURN, 1 + V.dot(first!, second)),
        )
      : V.scale(first!, distance);
    positions[3 * particle]! += back.x;
    positions[3 * particle + 1]! += back.y;
    positions[3 * particle + 2]! += back.z;
  }
}

/** Least of `1 + cos` of the turn between two lips, which bounds how far a sharp corner draws back. */
const TURN: number = 0.5;
