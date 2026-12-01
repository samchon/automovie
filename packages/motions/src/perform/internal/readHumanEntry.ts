import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMoviePoseState,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanRig } from "../../posture/internal/humanRig";
import { readHumanBaseAfter } from "../../law/internal/readHumanBaseAfter";
import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanSegmentClock } from "./HumanSegmentClock";
import type { IHumanFrame } from "./IHumanFrame";
import { readHumanFrame } from "./readHumanFrame";
import { readHumanSupports } from "./readHumanSupports";

/*
 * The state an action enters from: the frame its performer shows there, with
 * the one-sided rates of the motion it leaves, read from three frames of it.
 */
export function readHumanEntry(
  person: IAutoMovieMotionHumanSegment.IPerson,
  previous: IAutoMovieMotionHumanSegment | undefined,
  seconds: number,
): IAutoMovieMotionHumanEntryState {
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const step: number = HumanSegmentClock.STEP;
  const before: readHumanFrame.IPerson = {
    ...person,
    segments: previous === undefined ? [] : [previous],
  };
  const frames: readonly [IHumanFrame, IHumanFrame, IHumanFrame] = [
    readHumanFrame(before, seconds),
    readHumanFrame(before, seconds - step),
    readHumanFrame(before, seconds - 2 * step),
  ];
  const poses: readonly IAutoMoviePose[] = frames.map(
    (frame: IHumanFrame): IAutoMoviePose => frame.pose,
  );
  const state: IAutoMoviePoseState =
    AutoMovieEngineMotionSampling.samplePoseVelocity(
      (at: number): IAutoMoviePose =>
        poses[Math.min(2, Math.max(0, Math.round((seconds - at) / step)))]!,
      seconds,
      step,
      "before",
      humanRig(body),
    );
  const feet: readonly ReturnType<typeof poseBones>[] = poses.map(
    (pose: IAutoMoviePose): ReturnType<typeof poseBones> =>
      poseBones(body, pose, HUMAN_BONES_FEET),
  );
  const supports: IAutoMovieMotionHumanEntryState.ISupport[] =
    readHumanSupports(previous, seconds);
  const share: number =
    previous === undefined
      ? 0
      : (seconds - previous.start) / previous.motion.duration;
  return {
    seconds,
    pose: state.pose,
    velocity: state.velocity,
    acceleration:
      previous === undefined
        ? AutoMovieEngineVector3.create()
        : second(
            poses.map(
              (pose: IAutoMoviePose): IAutoMovieVector3 =>
                pose.root!.translation,
            ),
            step,
          ),
    posture: frames[0].posture,
    feet: {
      left: foot("left", feet, supports, step),
      right: foot("right", feet, supports, step),
    },
    supports,
    base:
      previous === undefined
        ? { kind: "standing" }
        : readHumanBaseAfter({
            declared: previous.motion.ends,
            entered: previous.context.entry.base,
            supports,
            share,
          }),
    ...held(person.holds, seconds),
    ...(previous === undefined
      ? {}
      : {
          from: {
            name: previous.name,
            family: previous.motion.family ?? previous.name,
            params: previous.params,
            motion: previous.motion,
            start: previous.start,
            share: Math.min(1, Math.max(0, share)),
          },
        }),
  };
}

/*
 * The props in each hand at a second, with the uses they were taken for.
 */
function held(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
  seconds: number,
): Pick<IAutoMovieMotionHumanEntryState, "holds" | "uses"> {
  const live: readonly IAutoMovieMotionHumanSegment.IHeld[] = holds.filter(
    (hold: IAutoMovieMotionHumanSegment.IHeld): boolean =>
      hold.from <= seconds && seconds < hold.until,
  );
  return {
    holds: Object.fromEntries(
      live.map(
        (
          hold: IAutoMovieMotionHumanSegment.IHeld,
        ): [AutoMovieHumanSide, string] => [hold.side, hold.prop],
      ),
    ),
    uses: Object.fromEntries(
      live.flatMap(
        (
          hold: IAutoMovieMotionHumanSegment.IHeld,
        ): [AutoMovieHumanSide, IAutoMovieMotionHumanGraspUse.IUse][] =>
          hold.use === undefined ? [] : [[hold.side, hold.use]],
      ),
    ),
  };
}

/*
 * One foot's place and one-sided rates over three frames, newest first.
 */
function foot(
  side: AutoMovieHumanSide,
  frames: readonly ReturnType<typeof poseBones>[],
  supports: readonly IAutoMovieMotionHumanEntryState.ISupport[],
  step: number,
): IAutoMovieMotionHumanEntryState.IFoot {
  const bones: readonly IAutoMovieResolvedBone[] = frames.map(
    (frame: ReturnType<typeof poseBones>): IAutoMovieResolvedBone =>
      frame[AutoMovieEngineBoneIndex[`${side}Foot`]]!,
  );
  const places: readonly IAutoMovieVector3[] = bones.map(
    (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => bone.worldPosition,
  );
  const turns: readonly IAutoMovieVector3[] = bones.map(
    (bone: IAutoMovieResolvedBone): IAutoMovieVector3 =>
      AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
        AutoMovieEngineQuaternion.multiply(
          bone.worldRotation,
          AutoMovieEngineQuaternion.inverse(bones[0]!.worldRotation),
        ),
      ),
  );
  return {
    ankle: bones[0]!.worldPosition,
    rotation: bones[0]!.worldRotation,
    planted: supports.some(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === `${side}Foot` &&
        (support.kind === "plant" || support.kind === "pivot"),
    ),
    velocity: first(places, step),
    acceleration: second(places, step),
    spin: first(turns, step),
  };
}

/*
 * The one-sided first difference of three samples, newest first.
 */
function first(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function rate(axis: "x" | "y" | "z"): number {
    return (
      (3 * samples[0]![axis] - 4 * samples[1]![axis] + samples[2]![axis]) /
      (2 * step)
    );
  }
  return { x: rate("x"), y: rate("y"), z: rate("z") };
}

/*
 * The one-sided second difference of three samples, newest first.
 */
function second(
  samples: readonly IAutoMovieVector3[],
  step: number,
): IAutoMovieVector3 {
  function bend(axis: "x" | "y" | "z"): number {
    return (
      (samples[0]![axis] - 2 * samples[1]![axis] + samples[2]![axis]) /
      (step * step)
    );
  }
  return { x: bend("x"), y: bend("y"), z: bend("z") };
}
