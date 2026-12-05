import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCompression,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/**
 * Press the chest wall of the posture read by the track's depth, or by how far
 * the pressing input has passed the site inward when there is one, from what
 * lies beneath by the track's weight.
 */
export function prepareLayPreparedCompression(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedCompression,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const { input, source, point, inward }: IAutoMovieMotionHumanPreparedCompression =
    track;
  const depthAt: (t: number) => number = prepareReadPreparedScalar(track.depth);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = preparePlacePreparedBone(body, track.bone);
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const depth: number = depthAt(t);
    const pressed: number =
      input === undefined
        ? depth
        : Math.min(
            depth,
            Math.max(
              0,
              AutoMovieEngineVector3.dot(
                AutoMovieEngineVector3.subtract(
                  AutoMovieEngineRigidTransform.prepareLocalPoint(
                    place(posture),
                  )(inputs[source!]!.transform.position),
                  point,
                ),
                inward,
              ),
            ),
          );
    const beneath: number = posture.compression ?? 0;
    return {
      ...posture,
      compression: beneath + (pressed - beneath) * weight(t),
    };
  };
}
