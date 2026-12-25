import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { readFrameTurn } from "./readFrameTurn";

/** Write a frame as a movement that stands. */
export function createStillMove(
  frame: Float64Array,
  second: number,
): AutoMoviePhysicsInfluencePreparing.IMove {
  function stand(
    kind: "place" | "attitude",
    values: readonly number[],
  ): IAutoMovieStagedCurve {
    return {
      kind,
      width: kind === "place" ? 3 : 4,
      times: Float64Array.of(second, second + 1),
      coefficients: Float64Array.from(
        values.flatMap((value) => [value, 0, 0, 0]),
      ),
    };
  }
  return {
    place: stand("place", [frame[0], frame[1], frame[2]]),
    attitude: stand("attitude", readFrameTurn(frame)),
  };
}
