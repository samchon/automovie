import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { wardrobeFinding } from "../../apparel/hands/wardrobeFinding";
import type {
  IHumanClosedCollarRemovalCourse as IRemovalCourse,
} from "../../apparel/overhead/IHumanClosedCollarRemovalCourse";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareLayPreparedLimb } from "../../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanPostureLinkFrame } from "../../reference-frames/prepareHumanPostureLinkFrame";
import { placeHumanFittedKeys } from "../placeHumanFittedKeys";
import { prepareFitHumanLimbKey } from "../prepareFitHumanLimbKey";
import { prepareHumanCurve } from "../prepareHumanCurve";
import { radiansHumanCurve } from "../radiansHumanCurve";
import type { ILiftKey } from "./ILiftKey";

/** Keep the displayed wrist on the cast's fixed-attitude path. */
export function prepareLiftWrist(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  route: IRemovalCourse,
  times: IAutoMovieMotionHumanReach.IThreadMeasure,
  radius: number,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedLimb | null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { opening, clear }: IAutoMovieMotionHumanReach.IThreadMeasure = times;
  const side = track.limb === "rightArm" ? "right" : "left";
  const hand = prepareHumanPostureLinkFrame(body, `${side}Hand`);
  const elbow = prepareHumanPostureLinkFrame(body, `${side}LowerArm`);
  const lower: ReturnType<ReturnType<typeof prepareHumanBeneathObservation>> = prepareHumanBeneathObservation(context)(
    opening,
  );
  if (!lower.success) return lower;
  const posture: typeof lower.value = lower.value;
  const prior = prepareLayPreparedLimb(body, track);
  const captured: IAutoMovieRigidTransform = hand(prior(opening, [], posture));
  const offset: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(captured)(route.seated);
  const shift: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    route.raised.position,
    route.seated.position,
  );
  const path = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: opening, value: captured.position },
      {
        type: "stop",
        time: clear,
        value: AutoMovieCoreVector3.add(captured.position, shift),
      },
    ],
  });
  const turn = prepareHumanCurve({
    type: "rotation",
    keys: [{ type: "stop", time: opening, value: captured.rotation }],
  });
  const position = prepareReadPreparedVector(path);
  const fit = prepareFitHumanLimbKey(
    {
      body,
      limb: track.limb,
      command: "AutoMovieMotionHumanReach.thread",
      ...(context.work === undefined ? {} : { work: context.work }),
    },
    [{}],
  );
  const swivel = prepareReadPreparedScalar(track.swivel);
  const twist = prepareReadPreparedScalar(track.twist);
  let nextKey: number = 1;
  function key(
    time: number,
  ): IAutoMovieResult<ILiftKey, IAutoMovieMotionError, null> {
    if (time === opening || time === clear) return {
      success: true,
      value: {
        swivel: swivel(time) * 180 / Math.PI,
        twist: twist(time) * 180 / Math.PI,
      },
    };
    const seed: ReturnType<typeof fit> = fit(
      {
        type: "pass",
        time,
        pose: context.entry.pose,
        goal: {
          point: position(time),
          rotation: captured.rotation,
          bend: elbow(prior(time, [], posture)).position,
          elbow: "placed",
          freedom: { type: "fixed" },
          reach: "exact",
        },
      },
      nextKey++,
    );
    if (!seed.success) return seed;
    const value: ILiftKey = {
      swivel: seed.value.swivel,
      twist: seed.value.twist ?? 0,
    };
    return { ...seed, value };
  }
  function curve(
    keys: readonly ILiftKey[],
    seconds: readonly number[],
    name: keyof ILiftKey,
  ): IAutoMovieMotionHumanPreparedLimb["swivel"] {
    return radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: seconds.map((time: number, index: number) => ({
          type: time === opening || time === clear ? "stop" : "pass",
          time,
          value: keys[index]![name],
        })),
      }),
    );
  }
  function lift(
    keys: readonly ILiftKey[],
    seconds: readonly number[],
  ): IAutoMovieMotionHumanPreparedLimb {
    return {
      ...track,
      start: opening,
      position: path,
      rotation: turn,
      swivel: curve(keys, seconds, "swivel"),
      twist: curve(keys, seconds, "twist"),
    };
  }
  // The original stop keys fix the wrist's position. Refine its elbow and
  // forearm curves where the displayed wrist hits a ROM limit between them.
  function error(
    candidate: IAutoMovieMotionHumanPreparedLimb,
  ): (
    time: number,
  ) => number {
    const lay = prepareLayPreparedLimb(body, candidate);
    return (time: number): number => {
      const shown: IAutoMovieRigidTransform = hand(lay(time, [], posture));
      const prop: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(shown)(
        offset,
      );
      const expected: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        route.seated.position,
        AutoMovieCoreVector3.subtract(position(time), captured.position),
      );
      const angle: number = AutoMovieCoreQuaternion.angle(
        prop.rotation,
        route.seated.rotation,
      );
      return (AutoMovieCoreVector3.distance(prop.position, expected) +
        2 * radius * Math.sin(angle / 2)) / AutoMovieCoreFilmTolerance.REFINEMENT;
    };
  }
  const placed: ReturnType<typeof placeHumanFittedKeys<ILiftKey>> = placeHumanFittedKeys(
    {
      type: "checked",
      times: [opening, clear],
      fitResult: key,
      error: (keys, seconds) => error(lift(keys, seconds)),
    },
  );
  if (!placed.success) return withContactWarnings({
    ...placed,
    value: placed.value === null ? null : {
      ...lift(placed.value.keys, placed.value.times), end: placed.value.times.at(-1)!,
    },
  }, lower);
  const { keys, times: seconds }: typeof placed.value = placed.value;
  const fitted: IAutoMovieMotionHumanPreparedLimb = lift(keys, seconds);
  const measured: (time: number) => number = error(fitted);
  const missed: number | undefined = seconds.find(
    (time: number): boolean => measured(time) > 1,
  );
  if (missed !== undefined)
    return withContactWarnings(refuseHumanMotion(wardrobeFinding("reach", { second: missed, limb: track.limb },
      "the wrist cannot retain the collar's fixed attitude on its lift"), context.offset + missed), lower, placed);
  return withContactWarnings({ ...placed, value: fitted }, lower);
}
