import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import type { IFrameReader } from "./IFrameReader";
import type { IFrameShares } from "./IFrameShares";
import type { ITieWay } from "./ITieWay";
import { readSize } from "./readSize";

/**
 * Read the way of a tie over its points and the pull that follows from its strain.
 *
 * It never pushes: the damping cannot turn its pull round.
 */
export function readTieWay(
  { length: stated, stretch, damping, size }: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  readers: readonly IFrameReader[],
  second: number,
  links: readonly Float64Array[],
): ITieWay {
  const points: readonly Float64Array[] = readers.map(
    () => new Float64Array(FRAME),
  );
  const shares: readonly (IFrameShares | null)[] = readers.map((read, point) =>
    read(second, links, points[point]),
  );
  const directions: Float64Array = new Float64Array(3 * (points.length - 1));
  let way: number = 0;
  let rate: number = 0;
  for (let k: number = 0; k + 1 < points.length; ++k) {
    const [from, to]: [Float64Array, Float64Array] = [points[k], points[k + 1]];
    const [x, y, z]: [number, number, number] = [
      to[0] - from[0],
      to[1] - from[1],
      to[2] - from[2],
    ];
    const part: number = Math.sqrt(x * x + y * y + z * z);
    if (part === 0) continue;
    directions.set([x / part, y / part, z / part], 3 * k);
    way += part;
    rate +=
      (x * (to[12] -
      from[12]) +
      y * (to[13] -
      from[13]) +
      z * (to[14] -
      from[14])) / part;
  }
  const value: Float64Array = new Float64Array(1);
  const change: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(stated, second, "right", value, change);
  const [own] = value;
  const excess: number = way - own;
  const strain: number = excess / own;
  const speed: number = (rate * own - way * change[0]) / (own * own);
  const tension: number = stretch * strain + damping * speed;
  return {
    points,
    shares,
    directions,
    excess,
    strain,
    tension,
    pull: excess > 0 ? Math.max(0, tension) * readSize(size, second) : 0,
  };
}
