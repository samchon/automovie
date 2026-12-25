import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { elastogravitationalLength } from "./elastogravitationalLength";

const DEFAULT_PIECES_PER_BEND: number = 2;
const DEFAULT_MAX_PIECES: number = 32;

/**
 * Compute the target segment length of a discretized elastic cord from its
 * elastogravitational bending length and an upper bound on segment count when
 * no explicit geometric deviation is requested.
 *
 * Places `piecesPerBend` segments across each elastogravitational bending
 * length `(B / (λ g))^(1/3)`, bounded below by `whole / maxPieces` for limp
 * cords.
 */
export function cordPieceLengthForBending(
  props: AutoMoviePhysicsCordMechanics.IDiscretizationProps,
): number {
  if (!(props.whole > 0) || !Number.isFinite(props.whole)) return 0;
  const piecesPerBend: number = props.piecesPerBend ?? DEFAULT_PIECES_PER_BEND;
  const maxPieces: number = props.maxPieces ?? DEFAULT_MAX_PIECES;
  const bendSpan: number = elastogravitationalLength(props);
  const byBend: number =
    piecesPerBend > 0 && Number.isFinite(piecesPerBend)
      ? bendSpan / piecesPerBend
      : 0;
  const byCount: number =
    maxPieces > 0 && Number.isFinite(maxPieces)
      ? props.whole / maxPieces
      : 0;
  return Math.max(byBend, byCount);
}
