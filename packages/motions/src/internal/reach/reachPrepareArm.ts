import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import type { IHumanReachTrajectoryGoal } from "../reach-placement/IHumanReachTrajectoryGoal";
import { humanReachTrajectoryOwn } from "../reach-placement/humanReachTrajectoryOwn";
import { prepareHumanKeptReach } from "../reach-placement/prepareHumanKeptReach";
import type { prepareHumanReachPartnerClearance } from "../reach-placement/prepareHumanReachPartnerClearance";
import { prepareHumanReachTrajectoryArmResult } from "../reach-placement/prepareHumanReachTrajectoryArmResult";
import type { IReachObservation } from "./IReachObservation";
import type { ITrajectory } from "./ITrajectory";
import { freezeHumanReachTargets } from "./freezeHumanReachTargets";
import { goalAtEntry } from "./goalAtEntry";
import { keyedLimb } from "./keyedLimb";
import { movingReachSite } from "./movingReachSite";
import { prepareReachObservation } from "./prepareReachObservation";
import { recourse } from "./recourse";
import { shaped } from "./shaped";
import { stages as stagesInternal } from "./stages";
import { withParts } from "./withParts";

/** Bind the body recourse and the arm separately for an acquiring caller. */
export function reachPrepareArm<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<Instant>,
  bindPartner?: typeof prepareHumanReachPartnerClearance,
): IAutoMovieResult<IAutoMovieMotionHumanReach.IPreparedArm, IAutoMovieMotionError, null> {
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const limb: IAutoMovieMotionHumanReach.Limb =
    props.side === "left" ? "leftArm" : "rightArm";
  const entry: IHumanLimbKey["goal"] = goalAtEntry(context, limb, props.side);
  // A world target stays still when the supplied base moves the shoulder.
  // Bind the same base before freezing targets, recourse and key fitting.
  const beneath: IAutoMovieMotionHumanPreparedPart | undefined = props.beneath;
  const staged: IAutoMovieMotionHumanActionContext =
    beneath === undefined || context.beneath?.includes(beneath) === true
      ? context
      : withParts(context, [beneath]);
  const observed: ReturnType<typeof prepareReachObservation> = prepareReachObservation(
    staged,
    props,
  );
  if (observed?.success === false) return observed;
  const observation: IReachObservation | undefined = observed?.value;
  const movingSite: IAutoMovieMotionFrameTargetSite | undefined =
    observation === undefined && props.keep === undefined
      ? movingReachSite(context, props)
      : undefined;
  const onRoot: boolean =
    props.beneath !== undefined &&
    observation === undefined &&
    props.keep === undefined &&
    movingSite === undefined &&
    props.stages.some(
      (stage: IAutoMovieMotionHumanReach.IStage<string>): boolean => {
        if (stage.type !== "goal" || stage.goal.track === "frozen")
          return false;
        let target: IAutoMovieMotionFrameTarget = stage.goal.target;
        while (target.type === "offset") target = target.of;
        return (
          target.type === "root" &&
          (target.entity ?? context.subject) === context.subject
        );
      },
    );
  const nominal: IAutoMovieMotionHumanActionContext =
    observation?.nominal ?? staged;
  const frozen: ReturnType<typeof freezeHumanReachTargets<Instant>> =
    freezeHumanReachTargets(nominal, props);
  if (!frozen.success) return withContactWarnings(frozen, observed);
  props = frozen.value;
  const planned: ReturnType<typeof stagesInternal> = stagesInternal(
    nominal,
    props,
    props.side,
    "arm",
    props.shape ?? "relaxed",
    entry.point,
    uses,
    variations,
    (
      goal: Omit<IHumanReachTrajectoryGoal, "bend">,
    ): ReturnType<typeof prepareHumanReachTrajectoryArmResult> =>
      prepareHumanReachTrajectoryArmResult(nominal, {
        ...goal,
        ...(props.elbow === undefined ? {} : { bend: props.elbow }),
      }),
    entry.rotation,
  );
  if (!planned.success)
    return withContactWarnings(withContactWarnings(planned, frozen), observed);
  const trajectory: ITrajectory = planned.value;
  const recruited: ReturnType<typeof recourse> = recourse(
    nominal,
    props,
    trajectory,
    uses,
  );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(observed?.warnings ?? []),
    ...(frozen.warnings ?? []),
    ...(planned.warnings ?? []),
    ...(recruited.warnings ?? []),
  ];
  if (!recruited.success)
    return { ...recruited, ...(warnings.length === 0 ? {} : { warnings }) };
  const recruits: typeof recruited.value = recruited.value;
  const fitting: IAutoMovieMotionHumanActionContext = withParts(
    nominal,
    recruits,
  );
  // Between two keys the wrist turns by its own clinical angles, as a runtime
  // interpolates each joint's local rotation between its keys (ozz-animation
  // 744eb9d, src/animation/runtime/sampling_job.cc, `Interpolates`). Each key
  // already holds the hand on its goal. The hand's world rotation interpolated
  // on its own, against a swivel and a forearm twist interpolated apart from
  // it, asks the wrist far past its range between keys (a held ball's hand
  // turned 174 degrees over 0.16 s against a 90-degree pronation), and the
  // clamp then threw the hand between the range's opposite ends in one frame.
  // The wrist's range is a box, so a straight line between two admitted keys
  // stays admitted. Only a hand that re-aims at a live target between keys,
  // or follows a moving site, keeps its world rotation there.
  const wristAngles: boolean =
    observation === undefined && movingSite === undefined;
  // The performer's own segment a goal lays the hand on, which it rides.
  const on: AutoMovieHumanoidBone | undefined = props.stages
    .map(
      (
        stage: IAutoMovieMotionHumanReach.IStage<string>,
      ): AutoMovieHumanoidBone | undefined =>
        stage.type === "goal"
          ? humanReachTrajectoryOwn(context, stage.goal.target)
          : undefined,
    )
    .find(
      (bone: AutoMovieHumanoidBone | undefined): boolean =>
        bone !== undefined,
    );
  const fingers: readonly IAutoMovieMotionHumanPreparedTrack[] =
    props.shape === undefined
      ? []
      : shaped(props.side, props.shape, trajectory, props.phases.end);
  const shapedPlan: boolean = fingers.length > 0 && props.keep !== undefined &&
    (props.keep.onPartner !== undefined ||
      props.keep.subjects.some((subject) => subject.type === "performer"));
  // A single-stage hand target whose frame is stationary (authored world target
  // or a frozen target on an unrecruited static base) has only one goal reading
  // if neither a timed touch, a changing pole nor an approach leg modifies it.
  const single = props.stages.length === 1 ? props.stages[0] : undefined;
  const staticTarget: boolean =
    single?.type === "goal" &&
    (single.goal.target.type === "world" ||
      (single.goal.track === "frozen" &&
        recruits.length === 0 &&
        !fitting.beneath?.length));
  const fixedGoal: boolean =
    single?.type === "goal" && single.touch !== true &&
    staticTarget && single.goal.effector.type === "hand" &&
    (single.goal.setback ?? 0) === 0 && (single.goal.retreat ?? 0) === 0 &&
    (single.goal.freedom === undefined ||
      single.goal.freedom.type === "fixed") &&
    props.elbow?.type !== "pole";
  const plan = props.keep === undefined
    ? keyedLimb(fitting, {
        limb,
        entry,
        side: props.side,
        trajectory,
        end: props.phases.end,
        command: "AutoMovieMotionHumanReach.arm",
        ...(observation === undefined ? {} : { observation }),
        ...(on === undefined ? {} : { on }),
        ...(movingSite === undefined ? {} : { movingSite }),
        ...(onRoot && on === undefined && movingSite === undefined
          ? { onRoot: true as const }
          : {}),
        ...(wristAngles ? { wristAngles: true } : {}),
      })
    : prepareHumanKeptReach(
          shapedPlan
            ? withParts(fitting, [prepareHumanPart({ tracks: fingers })])
            : fitting,
          {
            end: props.phases.end,
            goal: trajectory.read,
            ...(fixedGoal ? { fixedGoal: true } : {}),
            ...(single?.type === "goal"
              ? {
                  held: {
                    start: props.phases.time(single.start),
                    end: single.end === undefined
                      ? trajectory.relax
                      : props.phases.time(single.end),
                  },
                }
              : {}),
            keep: props.keep,
            side: props.side,
            ...(on === undefined ? {} : { on }),
            ...(trajectory.rise === undefined
              ? {}
              : { rise: trajectory.rise }),
            span: {
              start: trajectory.start,
              ready: trajectory.ready,
              relax:
                trajectory.end === undefined
                  ? props.phases.end
                  : trajectory.relax,
              end: trajectory.end ?? props.phases.end,
              knots: trajectory.keys.map((key): number => key.time),
            },
          },
          bindPartner,
        );
  const findings: readonly IAutoMovieMotionError[] = [
    ...warnings,
    ...(plan.warnings ?? []),
  ];
  const metadata = findings.length === 0 ? {} : { warnings: findings };
  if (!plan.success) return { ...plan, ...metadata };
  const keyed = "track" in plan.value
    ? plan.value
    : { track: plan.value, inputs: [] };
  return {
    ...planned,
    ...metadata,
    value: {
      base: recruits,
      part: prepareHumanPart({
        tracks: shapedPlan ? [keyed.track] : [keyed.track, ...fingers],
        inputs: keyed.inputs,
        events: trajectory.events ?? [],
        contacts: trajectory.contacts ?? [],
        defaults: uses,
        variations,
      }),
    },
  };
}
