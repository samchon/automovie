import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IGapTurn } from "./IGapTurn";

/** The unit axes of a moving surface at a share of the time, by the formula of Rodrigues. */
export function turnGapAxes(
  { axes, pole, angle }: Pick<IGapTurn, "axes" | "pole" | "angle">,
  share: number,
  buffer?: Float64Array,
): Float64Array {
  if (angle * share === 0) return axes;
  const cosine: number = AutoMovieGeometryMath.cos(angle * share);
  const sine: number = AutoMovieGeometryMath.sin(angle * share);
  const out: Float64Array = buffer ?? new Float64Array(9);
  for (let at: number = 0; at < 9; at += 3) {
    const along: number =
      (pole[0]! * axes[at]! + pole[1]! * axes[at + 1]! + pole[2]! * axes[at + 2]!) * (1 - cosine);
    for (let i: number = 0; i < 3; ++i) {
      const j: number = (i + 1) % 3;
      const k: number = (i + 2) % 3;
      out[at + i] =
        cosine * axes[at + i]! +
        sine * (pole[j]! * axes[at + k]! - pole[k]! * axes[at + j]!) +
        along * pole[i]!;
    }
  }
  return out;
}
