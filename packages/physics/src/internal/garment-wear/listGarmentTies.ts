import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Pairs of particles that the stitches of an overlay or a shut closure hold together.
 *
 * Contact stays on between the two pieces, so they lie on each other as far apart as the cloth is thick.
 *
 * @param fastened Ids of the shut closures.
 */
export function listGarmentTies(
  { overlays = [], closures = [], particles }:
    Pick<IAutoMovieGarmentTopology, "overlays" | "closures" | "particles">,
  fastened: readonly string[] = [],
): [number, number][] {
  return [
    ...overlays.flatMap(({ above, below }) =>
      above.map((draw, i): [number, number] => [particles[draw]!, particles[below[i]!]!])),
    // At a sewn endpoint there is only one particle, with no gap to hold.
    ...closures.filter(({ id, left, right }) => fastened.includes(id) && particles[left] !== particles[right])
      .map(({ left, right }): [number, number] => [particles[left]!, particles[right]!]),
  ];
}
