import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import {
  prepareReadHumanArmBeneath,
} from "./prepareReadHumanArmBeneath";

/** Prepare the arm trajectory for a live goal written by the underlying part. */
export function prepareHumanTracedArmTrajectory(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.ITracedGoal,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError> {
  const left: boolean = props.side === "left";
  const limb: AutoMovieHumanLimb = left ? "leftArm" : "rightArm";
  const spanEnd: number = [props.span, ...(props.transports ?? [])].at(-1)!.end;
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
        track.end === Infinity ? spanEnd : track.end,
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
  const start: number = props.span.start;
  const traced: IAutoMovieResult<IHumanPlan, IAutoMovieMotionError, null> = readHumanValidation(
    context,
    (): IHumanPlan => planHumanAction(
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
    ),
    start,
  );
  if (!traced.success) return { ...traced, value: props.part };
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
  return {
    ...traced,
    value: joinHumanParts([
      { ...props.part, tracks },
      prepareHumanPlan(
        { ...traced.value, events: [], contacts: [], hands: [props.side] },
        {
          name: `trajectory.${limb}`,
          channels: [limb],
          start,
          end: finish,
        },
      ),
    ]),
  };
}
