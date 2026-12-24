import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Write a root that stands still from a second on as a stored movement. */
export function holdRoot(
  root: Float64Array,
  second: number,
  until: number = second +
  1,
): AutoMoviePhysicsInfluencePreparing.IMove {
  const hold = (
    kind: "place" | "attitude",
    width: 3 | 4,
    at: number,
  ): IAutoMovieStagedCurve => {
    const coefficients: Float64Array = new Float64Array(4 * width);
    for (let k: number = 0; k < width; ++k) coefficients[4 * k] = root[at + k];
    return { kind, width, times: Float64Array.of(second, until), coefficients };
  };
  return { place: hold("place", 3, 0), attitude: hold("attitude", 4, 3) };
}
