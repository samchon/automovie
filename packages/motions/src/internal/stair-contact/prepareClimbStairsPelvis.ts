import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../phase-clock/prepareMotionIntervalProgress";
import type { IClimbStairsPrintsMove } from "./IClimbStairsPrintsMove";
import type { IStep } from "./prepare-climb-stairs-pelvis/IStep";
import { prepareHeight } from "./prepare-climb-stairs-pelvis/prepareHeight";
import { preparePlace } from "./prepare-climb-stairs-pelvis/preparePlace";

/**
 * The pelvis's path.
 * Parameter stance: The root before the climb and after each step.
 * Parameter moves: The steps in order.
 * Parameter duration: The climb's seconds.
 * Returns: The root at a second.
 */
export function prepareClimbStairsPelvis(
  stance: readonly IAutoMovieVector3[],
  moves: readonly Pick<IClimbStairsPrintsMove, "start" | "end">[],
  duration: number,
): (t: number) => IAutoMovieVector3 {
  const last: IAutoMovieVector3 = stance.at(-1)!;
  const { share: ease } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const steps: readonly IStep[] = moves.map(
    (
      { start, end }: Pick<IClimbStairsPrintsMove, "start" | "end">,
      i: number,
    ): IStep => {
      const from: IAutoMovieVector3 = stance[i]!;
      const to: IAutoMovieVector3 = stance[i + 1]!;
      const next: Pick<IClimbStairsPrintsMove, "end"> | undefined =
        moves[i + 1];
      const arrival: number =
        next === undefined ? duration : (end + next.end) / 2;
      return {
        contact: end,
        height: prepareHeight(
          from.y,
          to.y - from.y,
          prepareMotionIntervalProgress(start, end),
        ),
        end: arrival,
        place: preparePlace(
          ((i === 0 ? 0 : moves[i - 1]!.end) + end) / 2,
          arrival,
          AutoMovieEngineVector3.prepareLerp(from, to),
          ease,
        ),
      };
    },
  );
  const rising: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.contact,
    );
  const travelling: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.end,
    );
  return (t: number): IAutoMovieVector3 => {
    const y: number = steps[rising(t)]?.height(t) ?? last.y;
    return { ...(steps[travelling(t)]?.place(t) ?? last), y };
  };
}
