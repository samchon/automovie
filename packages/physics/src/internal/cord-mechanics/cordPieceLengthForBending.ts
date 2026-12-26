import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import { elastogravitationalLength } from "./elastogravitationalLength";

/**
 * Dimensionless minimum segment count per elastogravitational bending length
 * `l_eg = (B / (λ g))^(1/3)` (Audoly & Pomeau, *Elasticity and Geometry*, 2010):
 * 2 segments per `l_eg` meets the Nyquist piecewise-linear sampling floor
 * (`Δs <= l_eg / 2`). Invariant under length, mass, and time unit rescaling.
 */
const DEFAULT_PIECES_PER_BEND: number = 2;

/**
 * Dimensionless segment-count upper cap (`32`) for limp cords, bounding
 * circular-arc chord sagitta over a quarter turn (`κ L = π/2`) below
 * `2e-4 L` (`1 - cos(π/128)`) and over a full circle below `0.0048 R`.
 * Invariant under length, mass, and time unit rescaling.
 */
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
