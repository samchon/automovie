import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryHermiteCurve,
} from "../internal/contracts";

import { convertRecoveryCurve } from "../internal/curve-conversion/convertRecoveryCurve";
import {
  convertRecoveryCurveBundle,
} from "../internal/curve-conversion/convertRecoveryCurveBundle";
import {
  rebindRecoveryCurveAuthorities as rebindRecoveryCurveAuthoritiesImplementation,
} from "../internal/curve-conversion/rebindRecoveryCurveAuthorities";

/**
 * Converts saved cubics and their coefficient publications between bases.
 *
 * Positions are in millimetres. Hermite derivatives are in millimetres
 * per declared phase unit (millimetre, turn or normalized parameter).
 * Each span must advance the cumulative phase in binary64. An overflowing
 * handle or unresolved endpoint derivative stops conversion with an error.
 * Surface bindings use four controls per cubic and store them in metres.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryCurveConversion {
  /**
   * Returns a fresh Bernstein cubic with the saved physical and phase units.
   * Hermite derivatives become handles scaled by one third of the original span
   * width. Invalid or unrepresentable phases throw.
   */
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: "bezier",
  ): IAutoMovieCubicBezierCurve64;
  /**
   * Returns a fresh Hermite cubic with the saved physical and phase units.
   * Bernstein endpoint handle differences are multiplied by three and divided
   * by the original span width. Invalid or unrepresentable phases throw.
   */
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: "hermite",
  ): IAutoMovieRecoveryHermiteCurve;
  /**
   * Converts one saved cubic to the requested basis. Names, closure and phase
   * widths are preserved. The algebra uses binary64 arithmetic, so rounding can
   * affect a round trip. Invalid or unrepresentable phases throw.
   */
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: AutoMovieRecoveryCurveFormat,
  ): IAutoMovieRecoveryCurveBundle.ICurve;
  export function convertCurve(
    curve: IAutoMovieRecoveryCurveBundle.ICurve,
    format: AutoMovieRecoveryCurveFormat,
  ): IAutoMovieRecoveryCurveBundle.ICurve {
    return convertRecoveryCurve(curve, format);
  }

  /**
   * Copies a saved Recovery record with all declared cubics in the requested
   * basis.
   *
   * Bound controls follow the converted saved curves. Invalid phases or
   * inconsistent bindings throw.
   */
  export function convertBundle<
    T extends IAutoMovieRecoveryCurveBundle,
    Format extends AutoMovieRecoveryCurveFormat,
  >(input: T, format: Format): AutoMovieRecoveryCurveData<T, Format>;
  export function convertBundle(
    input: IAutoMovieRecoveryCurveBundle,
    format: AutoMovieRecoveryCurveFormat,
  ): IAutoMovieRecoveryCurveBundle {
    return convertRecoveryCurveBundle(input, format);
  }
  /**
   * Rebinds converted surface controls to their saved curves.
   *
   * Original controls must match the named curve and span. Shared IDs must
   * agree. Ambiguous names, invalid addresses or mismatches throw.
   */
  export function rebindRecoveryCurveAuthorities(
    original: IAutoMovieRecoveryCurveBundle,
    converted: IAutoMovieRecoveryCurveBundle,
  ): void {
    return rebindRecoveryCurveAuthoritiesImplementation(original, converted);
  }
}
