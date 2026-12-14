import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanReachTrajectoryOwn } from "../reach-placement/humanReachTrajectoryOwn";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/**
 * Anchor frozen self targets on the incoming posture before recruiting the
 * trunk. A shoulder that leans toward a frozen point must not move that point.
 * The reach and its recourse consume the same frame at the hold's opening.
 */
export function freezeHumanReachTargets<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanReach.IArm<Instant>, IAutoMovieMotionError, null> {
  type Stage = IAutoMovieMotionHumanReach.IStage<Instant>;
  type Goal = IAutoMovieMotionHumanEffectorGoal;
  function frozen(goal: Goal): boolean {
    return goal.track === "frozen" && humanReachTrajectoryOwn(context, goal.target) !== undefined;
  }
  function binds(stage: Stage): boolean {
    return stage.type === "goal" ? frozen(stage.goal) :
      stage.type === "stroke" && stage.stroke.type === "between" &&
      (frozen(stage.stroke.from) || frozen(stage.stroke.to));
  }
  if (!props.stages.some(binds)) return { success: true, value: props };
  const beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context, props.phases.end);
  const warnings: IAutoMovieMotionError[] = [];
  const stages: Stage[] = [];
  for (const stage of props.stages) {
    if (!binds(stage)) {
      stages.push(stage);
      continue;
    }
    const time: number = props.phases.time(stage.start);
    const opening: ReturnType<typeof beneath> = beneath(time);
    if (!opening.success) return withContactWarnings(opening, { warnings });
    warnings.push(...(opening.warnings ?? []));
    const posture: IAutoMovieMotionHumanPosture = opening.value;
    function bind(goal: Goal): IAutoMovieResult<Goal, IAutoMovieMotionError, null> {
      if (!frozen(goal)) return { success: true, value: goal };
      const frame: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> =
        prepareHumanFrame(context, goal.target)((): IAutoMovieMotionHumanPosture => posture).at(
          time,
        );
      if (!frame.success) return frame;
      warnings.push(...(frame.warnings ?? []));
      return {
        success: true,
        value: {
          ...goal,
          align: goal.align ?? (goal.target.type === "site" ? "contact" : "frame"),
          target: { type: "world", transform: frame.value },
        },
      };
    }
    if (stage.type === "goal") {
      const goal: ReturnType<typeof bind> = bind(stage.goal);
      if (!goal.success) return withContactWarnings(goal, { warnings });
      stages.push({ ...stage, goal: goal.value });
    } else if (stage.type === "stroke" && stage.stroke.type === "between") {
      const from: ReturnType<typeof bind> = bind(stage.stroke.from);
      if (!from.success) return withContactWarnings(from, { warnings });
      const to: ReturnType<typeof bind> = bind(stage.stroke.to);
      if (!to.success) return withContactWarnings(to, { warnings });
      stages.push({
        ...stage,
        stroke: { ...stage.stroke, from: from.value, to: to.value },
      });
    }
  }
  return withContactWarnings(
    { success: true, value: { ...props, stages } },
    { warnings },
  );
}
