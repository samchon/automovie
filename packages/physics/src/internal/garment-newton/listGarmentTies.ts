import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Pairs of particles that the stitches of an overlay or a shut closure hold together.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0) leaves its seams on springs of no length
 * (`Library/FEM/Shell/STITCH.h`). Here contact stays on between the two pieces,
 * so the springs press them together until the cloth's thickness stops them.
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
    ...closures.filter(({ id }) => fastened.includes(id))
      .map(({ left, right }): [number, number] => [particles[left]!, particles[right]!]),
  ];
}
