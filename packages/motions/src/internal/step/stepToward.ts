import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFrameHeading } from "../reference-frames/humanFrameHeading";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import type { IPlannedWalk } from "../walk-footprints/IPlannedWalk";
import { planHumanWalk } from "../walk-footprints/planHumanWalk";
import { prepareHumanWalk } from "../walk-step-schedule/prepareHumanWalk";

/**
 * Walks to a root frame in whole steps between two instants of the act and
 * stands on its arrival, facing the frame's heading.
 */
export function stepToward<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IToward<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const feet: IAutoMovieMotionHumanActionContext["entry"]["feet"] =
    context.entry.feet;
  if (!feet.left.planted && !feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "target",
      value: "airborne",
      reason: "the entry has no planted foot to step from",
      fix: "enter the act standing (a stand, a landing) or travel from a base",
    });
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const target: IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    props.target,
  )().at(start);
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    path: [target.position],
    face: humanFrameHeading(target.rotation),
  };
  const { plan }: IPlannedWalk = AutoMovieMotionHumanRefusal.unwrap(
    planHumanWalk(context, route),
  );
  if (start + plan.end > end + 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start + plan.end,
        maximum: null,
        unit: "seconds",
      },
      reason: `the steps take ${plan.end.toFixed(3)} s, but ${props.start} to ${props.end} lasts ${(end - start).toFixed(3)} s`,
      fix: "lengthen the window to the steps' seconds or step to a nearer target",
    });
  return prepareHumanWalk(context, plan, route, start, props.phases.end);
}
