import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Pairs of particles that the stitches of an overlay hold together for good.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0) leaves its seams on springs of no length
 * (`Library/FEM/Shell/STITCH.h`). Here contact stays on between the two pieces,
 * so the springs press them together until the cloth's thickness stops them.
 */
export function listGarmentTies(
  { overlays = [], particles }: Pick<IAutoMovieGarmentTopology, "overlays" | "particles">,
): [number, number][] {
  return overlays.flatMap(({ above, below }) =>
    above.map((draw, i): [number, number] => [particles[draw]!, particles[below[i]!]!]));
}
