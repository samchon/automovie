import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../foot-support/humanFootHeading";
import type { IWalkStepFootStep } from "../IWalkStepFootStep";
import type { IFootprints } from "./IFootprints";
import type { ILeaving } from "./ILeaving";

/**
 * A foot's footprints.
 */
export function prepareFootprints(
  steps: readonly IWalkStepFootStep[],
  start: IAutoMovieMotionHumanFoot.IPlacement,
  side: AutoMovieHumanSide,
): IFootprints {
  const own: readonly IWalkStepFootStep[] = steps.filter(
    (step: IWalkStepFootStep): boolean => step.side === side,
  );
  function strike(index: number): number {
    return own[index]!.heelStrike;
  }
  const landed: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(own.length, strike);
  const reached: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(own.length, strike);
  const opening: ILeaving = {
    leaving: humanFootHeading(start.rotation),
    from: start.ankle,
  };
  return {
    before: (step: IWalkStepFootStep): ILeaving => {
      const previous: IWalkStepFootStep | undefined =
        own[reached(step.heelStrike) - 1];
      return previous === undefined
        ? opening
        : { leaving: previous.heading, from: previous.flat.ankle };
    },
    stood: (t: number): IAutoMovieVector3 =>
      own[landed(t) - 1]?.flat.ankle ?? start.ankle,
  };
}
