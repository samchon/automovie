import type { IAutoMovieMotionHumanPropOutcome } from "@automovie/interface";

import type { IResult as IHumanPropSweepResult } from "../../human-performance-reading/human-prop-sweep/IResult";

/** A sweep can supply the leg it prepared along with its contact result. */
export interface ILegsProps extends Omit<
  IAutoMovieMotionHumanPropOutcome.ILegsProps,
  "meet"
> {
  meet(
    ...args: Parameters<IAutoMovieMotionHumanPropOutcome.ILegsProps["meet"]>
  ): IAutoMovieMotionHumanPropOutcome.IMeeting | IHumanPropSweepResult | null;
}
