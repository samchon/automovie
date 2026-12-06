import type { IAutoMovieMeshPiece } from "@automovie/interface";

/**
 * The cuff of a worn cloth chamber, from its measured pieces
 * (`AutoMovieEngineSoftBody.measureDomainPieces`): the one boundary cycle of
 * its one connected piece, in the cycle's own winding and from its own first
 * particle, when that cycle holds the marker; undefined when the cloth is not
 * one connected chamber whose sole opening holds the marker.
 */
export function readSoftClothCuff(
  pieces: readonly IAutoMovieMeshPiece[],
  marker: number,
): readonly number[] | undefined {
  const loops: number[][] | null | undefined = pieces[0]?.boundaryCycles;
  const cuff: number[] | undefined = loops?.[0];
  return pieces.length === 1 && loops?.length === 1 && cuff?.includes(marker)
    ? cuff
    : undefined;
}
