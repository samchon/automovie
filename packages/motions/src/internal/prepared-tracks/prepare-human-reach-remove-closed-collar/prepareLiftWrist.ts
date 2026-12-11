import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieResult,
} from "@automovie/interface";

import { wardrobeFinding } from "../../apparel/hands/wardrobeFinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type {
  IHumanClosedCollarRemovalCourse as IRemovalCourse,
} from "../../apparel/overhead/IHumanClosedCollarRemovalCourse";
import type { IHumanThreadMeasure } from "../../apparel/overhead/IHumanThreadMeasure";
import { prepareLayPreparedLimb } from "../../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareReadPreparedScalar } from "../../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";
import { prepareHumanPostureLinkFrame } from "../../reference-frames/prepareHumanPostureLinkFrame";
import { placeHumanKeys } from "../placeHumanKeys";
import { prepareFitHumanLimbKey } from "../prepareFitHumanLimbKey";
import { prepareHumanCurve } from "../prepareHumanCurve";
import { radiansHumanCurve } from "../radiansHumanCurve";
import type { ILiftKey } from "./ILiftKey";

/** Keep the displayed wrist on the cast's fixed-attitude path. */
export function prepareLiftWrist(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  route: IRemovalCourse,
  times: IHumanThreadMeasure,
  radius: number,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedLimb | null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { opening, clear }: IHumanThreadMeasure = times;
  const side = track.limb === "rightArm" ? "right" : "left";
  const hand = prepareHumanPostureLinkFrame(body, `${side}Hand`);
  const elbow = prepareHumanPostureLinkFrame(body, `${side}LowerArm`);
  const posture = prepareHumanBeneath(context)(opening);
  const prior = prepareLayPreparedLimb(body, track);
  const captured: IAutoMovieRigidTransform = hand(prior(opening, [], posture));
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(captured)(route.seated);
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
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
        value: AutoMovieEngineVector3.add(captured.position, shift),
      },
    ],
  });
  const turn = prepareHumanCurve({
    type: "rotation",
    keys: [{ type: "stop", time: opening, value: captured.rotation }],
  });
  const position = prepareReadPreparedVector(path);
  const fit = prepareFitHumanLimbKey({
    body,
    limb: track.limb,
    command: "AutoMovieMotionHumanReach.thread",
    ...(context.work === undefined ? {} : { work: context.work }),
  }, [{}]);
  const swivel = prepareReadPreparedScalar(track.swivel);
  const twist = prepareReadPreparedScalar(track.twist);
  const prepared: Map<number, ILiftKey> = new Map(
    [opening, clear].map((time: number): [number, ILiftKey] => [
      time,
      {
        swivel: swivel(time) * 180 / Math.PI,
        twist: twist(time) * 180 / Math.PI,
      },
    ]),
  );
  function key(time: number, index: number): ILiftKey {
    const known: ILiftKey | undefined = prepared.get(time);
    if (known !== undefined) return known;
    const seed = fit(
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
      index,
    );
    const made: ILiftKey = { swivel: seed.swivel, twist: seed.twist ?? 0 };
    prepared.set(time, made);
    return made;
  }
  function curve(keys: readonly number[], name: keyof ILiftKey): IAutoMovieMotionHumanPreparedLimb["swivel"] {
    return radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: keys.map((time, index) => ({
          type: time === opening || time === clear ? "stop" : "pass",
          time,
          value: key(time, index)[name],
        })),
      }),
    );
  }
  function lift(keys: readonly number[]): IAutoMovieMotionHumanPreparedLimb {
    return {
      ...track,
      start: opening,
      position: path,
      rotation: turn,
      swivel: curve(keys, "swivel"),
      twist: curve(keys, "twist"),
    };
  }
  // The original stop keys fix the wrist's position. Refine its elbow and
  // forearm curves where the displayed wrist hits a ROM limit between them.
  function error(candidate: IAutoMovieMotionHumanPreparedLimb): (time: number) => number {
    const lay = prepareLayPreparedLimb(body, candidate);
    return (time: number): number => {
      const shown: IAutoMovieRigidTransform = hand(lay(time, [], posture));
      const prop: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(shown)(
        offset,
      );
      const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        route.seated.position,
        AutoMovieEngineVector3.subtract(position(time), captured.position),
      );
      const angle: number = AutoMovieEngineQuaternion.angle(
        prop.rotation,
        route.seated.rotation,
      );
      return (AutoMovieEngineVector3.distance(prop.position, expected) +
        2 * radius * Math.sin(angle / 2)) / AutoMovieEngineFilmTolerance.REFINEMENT;
    };
  }
  const placed: ReturnType<typeof placeHumanKeys> = placeHumanKeys({
    times: [opening, clear],
    error: (seconds) => error(lift(seconds)),
  });
  if (!placed.success) return {
    ...placed,
    value: placed.value === null ? null : { ...lift(placed.value), end: placed.value.at(-1)! },
  };
  const keys: NonNullable<typeof placed.value> = placed.value;
  const fitted: IAutoMovieMotionHumanPreparedLimb = lift(keys);
  const measured: (time: number) => number = error(fitted);
  const missed: number | undefined = keys.find((time) => measured(time) > 1);
  if (missed !== undefined)
    return refuseHumanMotion(wardrobeFinding("reach", { second: missed, limb: track.limb },
      "the wrist cannot retain the collar's fixed attitude on its lift"), context.offset + missed);
  return { success: true, value: fitted };
}
