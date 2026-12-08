import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanReachAnkleCross } from "../reach-placement/prepareHumanReachAnkleCross";
import { prepareHumanReachLegShift } from "../reach-placement/prepareHumanReachLegShift";
import { prepareHumanReachTrajectoryLeg } from "../reach-placement/prepareHumanReachTrajectoryLeg";
import type { ITrajectory } from "./ITrajectory";
import { keyedLimb } from "./keyedLimb";
import { stages } from "./stages";

/**
 * A leg moved through its stages (a kick, a step onto a rung, a knee to a
 * pad), planned as `arm` is, the knee bent as `knee` asks.
 */
export function reachLeg<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.ILeg<Instant> | IAutoMovieMotionHumanReach.ILegAnkleCross<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if ("type" in props) return prepareHumanReachAnkleCross(context, props);
  const left: boolean = props.side === "left";
  const foot: string = left ? "leftFoot" : "rightFoot";
  if (
    context.entry.supports.length !== 0 &&
    context.entry.supports.every(
      (support: { part: string }): boolean => support.part === foot,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "side",
      value: props.side,
      reason: `the ${props.side} leg bears the body's only support, so it cannot leave it to reach`,
      fix: "shift the weight onto another support first, or reach with the other leg",
    });
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const trajectory: ITrajectory = stages(
    context,
    props,
    props.side,
    "leg",
    "relaxed",
    (left ? context.entry.feet.left : context.entry.feet.right).ankle,
    uses,
    variations,
    (goal) =>
      prepareHumanReachTrajectoryLeg(context, {
        ...goal,
        ...(props.knee === undefined ? {} : { bend: props.knee }),
      }),
  );
  const shift: IAutoMovieMotionHumanPreparedPart | undefined =
    props.shift === true
      ? prepareHumanReachLegShift(
          context,
          props.side,
          trajectory,
          props.phases.end,
        )
      : undefined;
  const based: IAutoMovieMotionHumanActionContext = shift === undefined
    ? context
    : { ...context, beneath: [...(context.beneath ?? []), shift] };
  return prepareHumanPart({
    tracks: [
      ...(shift?.tracks ?? []),
      keyedLimb(based, {
        limb: left ? "leftLeg" : "rightLeg",
        side: props.side,
        trajectory,
        end: props.phases.end,
        command: "AutoMovieMotionHumanReach.leg",
      }).track,
    ],
    events: trajectory.events ?? [],
    contacts: shift === undefined
      ? (trajectory.contacts ?? [])
      : [...shift.contacts, ...(trajectory.contacts ?? [])],
    defaults: uses,
    variations,
  });
}
