import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";
import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import {
  prepareReadHumanArmBeneath,
} from "../../authoring/internal/prepareReadHumanArmBeneath";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { joinHumanParts } from "../part-composition/joinHumanParts";

/** Prepare the arm trajectory for a live goal written by the underlying part. */
export function prepareHumanTracedArmTrajectory(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.ITracedGoal,
): IAutoMovieMotionHumanPreparedPart {
  const left: boolean = props.side === "left";
  const limb: AutoMovieHumanLimb = left ? "leftArm" : "rightArm";
  const spanEnd: number = [props.span, ...(props.transports ?? [])].at(
    -1,
  )!.end;
  const over: IAutoMovieMotionHumanActionContext = {
    ...context,
    beneath: [...(context.beneath ?? []), props.part],
  };
  const read: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(over);
  const held: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieHumanLimbGoal = prepareReadHumanArmBeneath(over, props.side);
  const end: number = Math.max(
    spanEnd,
    ...props.part.tracks.map(
      (track: IAutoMovieMotionHumanPreparedTrack): number =>
        Number.isFinite(track.end) ? track.end : spanEnd,
    ),
  );
  // The prepared tracks already place the actual arm. Start a later
  // transport on those displayed joints instead of refitting its earlier
  // goals and choosing a different elbow on the seam.
  const base: IAutoMovieMotionHumanActionPlan = {
    end,
    events: [...props.part.events],
    contacts: [],
    posture: read,
  };
  const traced: IHumanPlan = planHumanAction(
    trajectoryArmGoal({
      context,
      base,
      plan: {
        ...base,
        posture: (t: number): IAutoMovieMotionHumanPosture => {
          const posture: IAutoMovieMotionHumanPosture = read(t);
          const goal: IAutoMovieHumanLimbGoal = held(posture, t);
          return {
            ...posture,
            limbs: left ? { leftArm: goal } : { rightArm: goal },
          };
        },
      },
      side: props.side,
      span: props.span,
      ...(props.rest === undefined ? {} : { rest: props.rest }),
      ...(props.transports === undefined
        ? {}
        : { transports: props.transports }),
      ...(props.after === undefined ? {} : { after: props.after }),
    }),
    context,
  );
  const start: number = props.span.start;
  const finish: number = props.after === "angles" ? end : spanEnd;
  // The original limb track closes after posture tracks in playback. Keep
  // it only on the portions the planned trajectory does not write.
  const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
    props.part.tracks.flatMap((track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack[] => {
      if (track.type !== "limb" || track.limb !== limb || track.end <= start || track.start >= finish)
        return [track];
      return [
        ...(track.start < start ? [{ ...track, end: start }] : []),
        ...(track.end > finish ? [{ ...track, start: finish }] : []),
      ];
    });
  return joinHumanParts([
    { ...props.part, tracks },
    prepareHumanPlan(
      { ...traced, events: [], contacts: [], hands: [props.side] },
      {
        name: `trajectory.${limb}`,
        channels: [limb],
        start,
        end: finish,
      },
    ),
  ]);
}
