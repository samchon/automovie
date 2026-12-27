import type {
  IAutoMovieColor,
  IAutoMovieLightPattern,
} from "@automovie/interface";

/** Whether two patterns hold equal numbers, with the two zeros told apart. */
export function sameLightPattern(
  a: IAutoMovieLightPattern,
  b: IAutoMovieLightPattern,
): boolean {
  return (
    a.distribution === b.distribution || (
      a.distribution !== undefined && b.distribution !== undefined &&
      sameItems(a.distribution.polar, b.distribution.polar) &&
      sameItems(a.distribution.azimuth, b.distribution.azimuth) &&
      a.distribution.shares.length === b.distribution.shares.length &&
      a.distribution.shares.every((row, i) => sameItems(row, b.distribution!.shares[i]))
    )
  ) && (
    a.picture === b.picture || (
      a.picture !== undefined && b.picture !== undefined &&
      Object.is(a.picture.halfAngle, b.picture.halfAngle) &&
      a.picture.columns === b.picture.columns &&
      a.picture.colors.length === b.picture.colors.length &&
      a.picture.colors.every((color, i) => sameColor(color, b.picture!.colors[i]!))
    )
  );
}

function sameItems(
  a: readonly number[] | undefined,
  b: readonly number[] | undefined,
): boolean {
  return a === b || (
    a !== undefined &&
      b !== undefined &&
      a.length === b.length &&
      a.every((
      value,
      i,
    ) => Object.is(value, b[i]))
  );
}

function sameColor(a: IAutoMovieColor, b: IAutoMovieColor): boolean {
  return Object.is(a.r, b.r) &&
    Object.is(a.g, b.g) &&
    Object.is(a.b, b.b) &&
    a.a === b.a &&
    a.hex === b.hex;
}
