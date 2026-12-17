import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { BrickPlacementPhase } from "./BrickPlacementPhase";
import { prepareBrickBedding } from "./prepareBrickBedding";

/**
 * Place and release the held brick after its timed bedding dwell.
 *
 * @see https://stacks.cdc.gov/view/cdc/217924/cdc_217924_DS1.pdf#page=50
 */
export function prepareHumanBrickPlacement(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISetBrick>,
): ReturnType<typeof prepareBrickBedding> {
  const {
    brick, side, beddingSite, course, approachSeconds, bedSeconds,
    withdrawSeconds,
  }: AutoMovieMotionHumanTasks.ISetBrick = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    BrickPlacementPhase | "start" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult<BrickPlacementPhase>(
    context,
    {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "bedded", length: bedSeconds, fixed: true },
        { name: "released", length: withdrawSeconds, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<BrickPlacementPhase | "start" | "end"> = timing.value;
  const place: IAutoMovieMotionHumanPartCustodyPlace<BrickPlacementPhase | "start" | "end"> = {
    type: "custodyPlace",
    get props(): IAutoMovieMotionHumanPartCustodyPlace<BrickPlacementPhase | "start" | "end">["props"] {
      return {
        prop: brick,
        side,
        via: beddingSite,
        target: { type: "rest", on: course },
        freedom: { type: "fixed" },
        start: "start",
        time: "bedded",
        holdEnd: "released",
        end: "end",
      };
    },
  };
  return withContactWarnings(
    prepareBrickBedding(context, { clocks: [phases], operands: [place] }),
    timing,
  );
}
