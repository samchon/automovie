import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { prepareActionSummary } from "../action-preparation/prepareActionSummary";

export function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelectiveSetDown.IStage>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const placement: ReturnType<typeof AutoMovieMotionHumanCustody.prepareSelectivePlacement> =
    AutoMovieMotionHumanCustody.prepareSelectivePlacement(
      context,
      context.params,
    );
  if (!placement.success) return placement;
  const prepared: ReturnType<typeof prepareActionSummary> = prepareActionSummary(context, {
    summaries: [placement.value.phases],
    parts: [placement.value.base],
    tails: [[]],
    interrupts: {},
  });
  return placement.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...placement.warnings, ...(prepared.warnings ?? [])],
      };
}
