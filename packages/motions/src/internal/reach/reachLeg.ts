import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanReachLegShift } from "../reach-placement/prepareHumanReachLegShift";
import { prepareHumanReachTrajectoryLeg } from "../reach-placement/prepareHumanReachTrajectoryLeg";
import type { ITrajectory } from "./ITrajectory";
import { keyedLimb } from "./keyedLimb";
import { stages } from "./stages";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/**
 * A leg moved through its stages (a kick, a step onto a rung, a knee to a
 * pad), planned as `arm` is, the knee bent as `knee` asks and a knee or shin
 * goal's shank laid at `fold`. Refuses with `parameter` (axis `fold`) for a
 * fold outside the knee's flexion range or with no knee or shin stage.
 */
export function reachLeg<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.ILeg<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const left: boolean = props.side === "left";
  const foot: string = left ? "leftFoot" : "rightFoot";
  if (
    context.entry.supports.length !== 0 &&
    context.entry.supports.every(
      (support: { part: string }): boolean => support.part === foot,
    )
  )
    throw createHumanMotionAbort({
      kind: "base",
      axis: "side",
      value: props.side,
      reason: `the ${props.side} leg bears the body's only support, so it cannot leave it to reach`,
      fix: "shift the weight onto another support first, or reach with the other leg",
    });
  if (props.fold !== undefined) {
    const range: IAutoMovieMotionHumanLimits.IRange | undefined =
      AutoMovieMotionHumanLimits.of(context).joints[
        left ? "leftLowerLeg" : "rightLowerLeg"
      ]?.flexion;
    const minimum: number = range?.minimum ?? 0;
    const maximum: number = range?.maximum ?? 0;
    if (!(props.fold >= minimum && props.fold <= maximum))
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "fold",
        value: props.fold,
        feasible: { kind: "range", minimum, maximum, unit: "degrees" },
        reason: `the knee flexes from ${minimum} to ${maximum} degrees, not ${props.fold}`,
        fix: "state a fold within the knee's flexion range",
      });
    const folds: boolean = props.stages.some(
      (stage: IAutoMovieMotionHumanReach.IStage<Instant>): boolean => {
        const effector: IAutoMovieMotionHumanEffector | undefined =
          stage.type === "goal" ? stage.goal.effector : stage.effector;
        return effector?.type === "knee" || effector?.type === "shin";
      },
    );
    if (!folds)
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "fold",
        value: props.fold,
        reason: "the fold lays the shank from a knee or a shin goal, and no stage moves either",
        fix: "drop the fold, or reach the knee or the shin to a goal",
      });
  }
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const planned = stages(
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
        ...(props.fold === undefined ? {} : { fold: props.fold }),
      }),
  );
  for (const warning of planned.warnings ?? []) context.notice?.(warning);
  const trajectory: ITrajectory = requireHumanValidation(planned);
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
  const keyed = keyedLimb(based, {
    limb: left ? "leftLeg" : "rightLeg",
    side: props.side,
    trajectory,
    end: props.phases.end,
    command: "AutoMovieMotionHumanReach.leg",
  });
  for (const warning of keyed.warnings ?? []) context.notice?.(warning);
  return prepareHumanPart({
    tracks: [
      ...(shift?.tracks ?? []),
      requireHumanValidation(keyed).track,
    ],
    events: trajectory.events ?? [],
    contacts: shift === undefined
      ? (trajectory.contacts ?? [])
      : [...shift.contacts, ...(trajectory.contacts ?? [])],
    defaults: uses,
    variations,
  });
}
