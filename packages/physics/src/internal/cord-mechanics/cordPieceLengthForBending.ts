import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";
import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { measureProperty } from "../findings/measureProperty";
import { elastogravitationalLength } from "./elastogravitationalLength";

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
): IAutoMovieStagingResult<number> {
  const producer: string = "AutoMoviePhysicsCordMechanics.pieceLengthForBending";
  const piecesPerBend: number = props.piecesPerBend ?? DEFAULT_PIECES_PER_BEND;
  const maxPieces: number = props.maxPieces ?? DEFAULT_MAX_PIECES;
  const span = elastogravitationalLength(props);
  const floorLength = props.whole / maxPieces;
  if (span.success && props.piecesPerBend !== undefined && props.maxPieces !== undefined &&
      props.whole > 0 && piecesPerBend > 0 && maxPieces > 0) {
    // Division by an extreme sampling density can overflow or round to zero.
    const value = Math.max(span.value / piecesPerBend, floorLength);
    if (value > 0 && value < Infinity) return { success: true, value };
  }
  const warnings: IFinding[] = [];
  if (props.piecesPerBend === undefined)
    warnings.push(createFinding(
      producer, "missing", piecesPerBend, "a sampling density",
      `The cord uses ${piecesPerBend} pieces per bending length.`,
      "Supply piecesPerBend to choose the sampling density.",
    ));
  if (props.maxPieces === undefined)
    warnings.push(createFinding(
      producer, "missing", maxPieces, "a segment count cap",
      `The bending rule allows up to ${maxPieces} pieces.`,
      "Supply maxPieces to choose the cap.",
    ));

  const floor: IAutoMovieStagingResult<number> = measureProperty(
    producer,
    [
      ["whole", props.whole, "m", "positive"],
      ["piecesPerBend", piecesPerBend, "pieces", "positive"],
      ["maxPieces", maxPieces, "pieces", "positive"],
    ],
    () => floorLength,
  );
  const findings = warnings.length === 0 ? {} : { warnings };
  if (!span.success || !floor.success)
    return {
      success: false, value: null, ...findings,
      errors: [...(span.success ? [] : span.errors), ...(floor.success ? [] : floor.errors)],
    };
  const value: number = Math.max(span.value / piecesPerBend, floor.value);
  // Division by an extreme sampling density can overflow or round to zero.
  if (value > 0 && value < Infinity)
    return { success: true, value, ...findings };
  return {
    success: false,
    value: null,
    ...findings,
    errors: [
      createFinding(
        producer,
        "range",
        null,
        "a positive representable segment length",
        "The segment length is outside the numerical range.",
        "Check the length and sampling counts.",
      ),
    ],
  };
}

/**
 * Two pieces put one interior point in a bending length. This sampling
 * convention does not bound the geometric error.
 */
const DEFAULT_PIECES_PER_BEND: number = 2;

/**
 * For 32 equal arcs of a quarter circle the sagitta is
 * R (1 - cos(π/128)), below 0.0002 of the arc's total length.
 * This dimensionless default limits subdivision by bending alone.
 */
const DEFAULT_MAX_PIECES: number = 32;
