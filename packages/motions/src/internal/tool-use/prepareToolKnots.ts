import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IToolGripPose } from "./IToolGripPose";
import type { IToolTargetInput } from "./prepare-use-tool-target/IToolTargetInput";
import { KNOTS } from "./prepare-use-tool-target/KNOTS";
import type { prepareToolKnotBend } from "./prepareToolKnotBend";

/** Share one set of quarter-cycle solves between timing and playback. */
export function prepareToolKnots(
  cycle: IToolTargetInput["cycle"],
  bend: ReturnType<typeof prepareToolKnotBend>,
  symmetric: boolean = false,
): Pick<IToolTargetInput, "edge" | "bends"> & { knots: readonly IToolGripPose[] } {
  const knots: IToolGripPose[] = [];
  const bends: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < KNOTS; ++index) {
    // The hammer retraces the same material arc in reverse.
    if (symmetric && index > KNOTS / 2) {
      knots.push(knots[KNOTS - index]!);
      bends.push(bends[KNOTS - index]!);
    } else {
      const pose: IToolGripPose = cycle(index / KNOTS);
      knots.push(pose);
      bends.push(bend(pose, index === 0));
    }
  }
  return { knots, bends, edge: knots[KNOTS / 2]! };
}
