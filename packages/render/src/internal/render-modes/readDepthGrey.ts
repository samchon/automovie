import type { IAutoMovieDepthRange } from "@automovie/interface";

import type { IDepthGrey } from "./IDepthGrey";

/**
 * Read a depth range as the line its shader evaluates, or throw when the range
 * cannot be drawn.
 *
 * Both laws are one line `offset + scale * q`, with `q` the distance for
 * `linear` and its reciprocal for `inverse`; the line is 1 at `near` and 0 at
 * `far`. A range without length has no slope, so its line is 1.
 */
export function readDepthGrey(range: IAutoMovieDepthRange): IDepthGrey {
  const { law, near, far }: IAutoMovieDepthRange = range;
  const inverse: boolean = law === "inverse";
  // A camera without a far plane ends at infinity, where no line can end.
  if (
    far === Infinity ||
    far <= 0 ||
    far < near ||
    (inverse ? near <= 0 : near < 0)
  )
    throw new Error(
      `A ${law} depth range needs ${inverse ? "0 < near" : "0 <= near"} <= far in metres with far above 0, not ${near} to ${far}`,
    );
  if (near === far) return { inverse, scale: 0, offset: 1 };
  const [white, black]: [number, number] = inverse
    ? [1 / near, 1 / far]
    : [near, far];
  const scale: number = 1 / (white - black);
  return { inverse, scale, offset: -black * scale };
}
