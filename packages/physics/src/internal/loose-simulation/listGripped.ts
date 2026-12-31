import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseCurl } from "./ILooseCurl";

/**
 * List the pieces of cords whose twist a link holds, by itself or through the pieces between both.
 *
 * Every other piece turns freely about its own line, so a moment about it has nothing that would balance it.
 *
 * @param count How many pieces all cords have.
 */
export function listGripped(
  curls: readonly ILooseCurl[],
  clamps: readonly ILooseClamp[],
  count: number,
): ReadonlySet<number> {
  if (clamps.length === 0) return new Set();
  const labels: readonly number[] = AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
    count,
    curls.flatMap(
      ({ pieces: [a, b], twist }): readonly [number, number][] => (twist > 0
        ? [[a, b]]
        : []),
    ),
  );
  const held: ReadonlySet<number> = new Set(
    clamps.map(({ piece }) => labels[piece]),
  );
  return new Set(
    labels.flatMap((label, piece) => (held.has(label) ? [piece] : [])),
  );
}
