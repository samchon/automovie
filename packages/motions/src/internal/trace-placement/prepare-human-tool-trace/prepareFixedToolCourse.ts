import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareLayPreparedLimb } from "../../prepared-track-sampling/prepareLayPreparedLimb";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../../prepared-tracks/IHumanLimbTrackKeys";
import { placeHumanFittedKeys } from "../../prepared-tracks/placeHumanFittedKeys";
import { prepareFitHumanLimbKey } from "../../prepared-tracks/prepareFitHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanPostureLinkFrame } from "../../reference-frames/prepareHumanPostureLinkFrame";
import { prepareToolTracePosition } from "./prepareToolTracePosition";

/**
 * Refine the elbow and forearm of a fixed-frame stroke on a stationary base.
 * The straight wrist path is exact, but a joint limit between two legal keys
 * can turn the hand and swing the end of a long tool away from the line.
 * Probe the displayed material point and fit only the missing bend keys.
 */
export function prepareFixedToolCourse(
  props: IHumanLimbTrackKeys,
  posture: IAutoMovieMotionHumanPosture,
  localTip: IAutoMovieVector3,
  lever: IAutoMovieVector3,
): ReturnType<typeof prepareHumanLimbTrackResult> {
  const opening: IHumanLimbKey = props.keys[0]!;
  const frame: IAutoMovieRigidTransform = opening.frame!;
  const world: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const inputs: IAutoMovieMotionFrameSample[] = [
    { transform: frame, velocity: zero, angularVelocity: zero, acceleration: zero },
  ];
  const path: ReturnType<typeof prepareToolTracePosition> = prepareToolTracePosition(props.keys);
  const position: ReturnType<typeof prepareReadPreparedVector> = prepareReadPreparedVector(path);
  const hand: ReturnType<typeof prepareHumanPostureLinkFrame> =
    prepareHumanPostureLinkFrame(props.body, props.limb === "leftArm" ? "leftHand" : "rightHand");
  const fit: ReturnType<typeof prepareFitHumanLimbKey> = prepareFitHumanLimbKey(props, props.keys, true);
  let index: number = 0;
  function key(time: number): IAutoMovieResult<IHumanLimbKey, IAutoMovieMotionError, null> {
    const source: IHumanLimbKey = props.keys[index] ?? {
      ...opening,
      time,
      goal: { ...opening.goal, point: position(time) },
    };
    const seed: ReturnType<typeof fit> = fit(source, index++);
    if (!seed.success) return seed;
    return { ...seed, value: { ...source, fitted: seed.value } };
  }
  let candidate: IAutoMovieMotionHumanPreparedLimb;
  const placed: ReturnType<typeof placeHumanFittedKeys<IHumanLimbKey>> = placeHumanFittedKeys({
    type: "checked",
    times: path.times,
    fitResult: key,
    error: (keys: readonly IHumanLimbKey[]) => {
      const track: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult({
        ...props, keys, position: () => path,
      });
      if (!track.success) return track;
      candidate = track.value;
      const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
        props.body, { ...candidate, source: 0 },
      );
      return {
        ...track,
        value: (time: number): number => {
          const shown: IAutoMovieRigidTransform = hand(lay(time, inputs, posture));
          const actual: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(shown)(localTip);
          const expected: IAutoMovieVector3 = world(AutoMovieEngineVector3.add(position(time), lever));
          return AutoMovieEngineVector3.distance(actual, expected) / AutoMovieEngineFilmTolerance.REFINEMENT;
        },
      };
    },
  });
  if (!placed.success) return { ...placed, value: null };
  return withContactWarnings({ success: true, value: candidate! }, placed);
}
