import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

/**
 * Convert one face, including its distance bounds if present, to its own
 * binary64 grid. An all-zero face imposes no exponent on its partner.
 */
export function garmentProjectionGrid(values: readonly number[]): IGrid {
  const parts: IAutoMovieBinary64Dyadic[] = values.map(
    AutoMovieGeometryMath.decomposeFiniteBinary64,
  );
  let exponent: number = Infinity;
  for (const part of parts)
    if (part.significand !== 0n) exponent = Math.min(exponent, part.exponent);
  return {
    exponent,
    values: parts.map((part) =>
      part.significand === 0n
        ? 0n
        : part.significand << BigInt(part.exponent - exponent),
    ),
  };
}

interface IGrid {
  readonly exponent: number;
  readonly values: readonly bigint[];
}
