import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

/** Exact dyadic accumulator for non-negative binary64 steepnesses near the unit fold threshold. */
export interface IExactSteepness {
  /** Add a non-negative finite binary64 steepness exactly. */
  add(value: number): void;

  /** Whether the exact dyadic sum has reached or exceeded `1`. */
  reachesOne(): boolean;

  /**
   * Conservative positive binary64 lower bound on `1 - exactSum` when `!reachesOne()`.
   * Always strictly positive and never exceeds the true dyadic deficit.
   */
  deficitDown(): number;
}

/**
 * Create an exact dyadic prefix accumulator for steepness admission.
 *
 * Only constructed when the fast outward binary64 sum enters the ambiguous band
 * around `1` (`steepnessLower < 1 <= steepnessUpper`). Uses `@automovie/geometry`
 * dyadic decomposition and exact rounding with zero module-level mutable state.
 */
export function createExactSteepness(): IExactSteepness {
  let sumM: bigint = 0n;
  let sumE: number = 0;

  return {
    add(value: number): void {
      if (value === 0) return;
      const { significand, exponent }: IAutoMovieBinary64Dyadic =
        AutoMovieGeometryMath.decomposeFiniteBinary64(value);
      if (sumM === 0n) {
        sumM = significand;
        sumE = exponent;
        return;
      }
      if (exponent < sumE) {
        sumM = (sumM << BigInt(sumE - exponent)) + significand;
        sumE = exponent;
      } else {
        sumM += significand << BigInt(exponent - sumE);
      }
    },

    reachesOne(): boolean {
      if (sumM === 0n) return false;
      if (sumE >= 0) return true;
      return sumM >= (1n << BigInt(-sumE));
    },

    deficitDown(): number {
      if (sumM === 0n) return 1;
      if (sumE >= 0) return 0;
      const oneM: bigint = 1n << BigInt(-sumE);
      if (sumM >= oneM) return 0;
      const defM: bigint = oneM - sumM;
      const nearest: number = Binary.roundDyadicQuotient(
        { significand: defM, exponent: sumE },
        { significand: 1n, exponent: 0 },
      );
      if (nearest <= 0) return Number.MIN_VALUE;
      // If round-to-nearest rounded upward above the true dyadic deficit, step down by 1 ulp.
      const { significand: nearM, exponent: nearE }: IAutoMovieBinary64Dyadic =
        AutoMovieGeometryMath.decomposeFiniteBinary64(nearest);
      const roundedUp: boolean =
        nearE >= sumE
          ? (nearM << BigInt(nearE - sumE)) > defM
          : nearM > (defM << BigInt(sumE - nearE));
      return roundedUp
        ? AutoMovieGeometryMath.adjacentFloat64(nearest, false)
        : nearest;
    },
  };
}
