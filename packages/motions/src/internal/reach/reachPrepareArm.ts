import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { humanReachTrajectoryOwn } from "../reach-placement/humanReachTrajectoryOwn";
import { prepareHumanKeptReach } from "../reach-placement/prepareHumanKeptReach";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import type { IReachObservation } from "./IReachObservation";
import type { ITrajectory } from "./ITrajectory";
import { bareContact } from "./bareContact";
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
): {
  base: readonly IAutoMovieMotionHumanPreparedPart[];
  part: IAutoMovieMotionHumanPreparedPart;
} {
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const limb: IAutoMovieMotionHumanReach.Limb =
    props.side === "left" ? "leftArm" : "rightArm";
  const entry: IHumanLimbKey["goal"] = goalAtEntry(context, limb, props.side);
  const observation: IReachObservation | undefined = prepareReachObservation(
    context,
    props,
  );
  const movingSite: IAutoMovieMotionFrameTargetSite | undefined =
    observation === undefined && props.keep === undefined
      ? movingReachSite(context, props)
      : undefined;
  const beneath: IAutoMovieMotionHumanPreparedPart | undefined =
    movingSite === undefined && props.keep === undefined
      ? undefined
      : props.beneath;
  const staged: IAutoMovieMotionHumanActionContext =
    beneath === undefined || context.beneath?.includes(beneath) === true
      ? context
      : withParts(context, [beneath]);
  const nominal: IAutoMovieMotionHumanActionContext =
    observation?.nominal ?? staged;
  const trajectory: ITrajectory = stagesInternal(
    nominal,
    props,
    props.side,
    "arm",
    props.shape ?? "relaxed",
    entry.point,
    uses,
    variations,
    (goal) =>
      prepareHumanReachTrajectoryArm(nominal, {
        ...goal,
        ...(props.elbow === undefined ? {} : { bend: props.elbow }),
      }),
  );
  const recruits: readonly IAutoMovieMotionHumanPreparedPart[] = recourse(
    nominal,
    props,
    trajectory,
    uses,
  );
  const fitting: IAutoMovieMotionHumanActionContext = withParts(
    nominal,
    recruits,
  );
  const wristAngles: boolean =
    props.keep === undefined &&
    observation === undefined &&
    props.stages.every((stage) =>
      stage.type === "goal"
        ? bareContact(context, stage.goal)
        : stage.type === "stroke" &&
          stage.stroke.type === "between" &&
          bareContact(context, stage.stroke.from) &&
          bareContact(context, stage.stroke.to),
    );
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
  const shapedPlan: boolean =
    props.keep?.onPartner !== undefined && fingers.length > 0;
  const keyed: {
    track: IAutoMovieMotionHumanPreparedTrack;
    inputs: readonly IAutoMovieMotionHumanPreparedInput[];
  } = props.keep === undefined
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
        ...(wristAngles ? { wristAngles: true } : {}),
      })
    : {
        inputs: [],
        track: prepareHumanKeptReach(
          shapedPlan
            ? withParts(fitting, [prepareHumanPart({ tracks: fingers })])
            : fitting,
          {
            end: props.phases.end,
            goal: trajectory.read,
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
        ),
      };
  return {
    base: recruits,
    part: prepareHumanPart({
      tracks: shapedPlan ? [keyed.track] : [keyed.track, ...fingers],
      inputs: keyed.inputs,
      events: trajectory.events ?? [],
      contacts: trajectory.contacts ?? [],
      defaults: uses,
      variations,
    }),
  };
}
