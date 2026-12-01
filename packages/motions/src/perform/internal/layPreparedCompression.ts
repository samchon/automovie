import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCompression,
} from "@automovie/interface";

import { placePreparedBone } from "./placePreparedBone";
import { readPreparedScalar } from "./readPreparedScalar";
import { readPreparedWeight } from "./readPreparedWeight";

/*
 * Press the chest wall of the posture read by the track's depth, or by how far
 * the pressing input has passed the site inward when there is one, from what
 * lies beneath by the track's weight.
 */
export function layPreparedCompression(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedCompression,
): void {
  const depth: number = readPreparedScalar(track.depth, props.seconds);
  const pressed: number =
    track.input === undefined
      ? depth
      : Math.min(
          depth,
          Math.max(
            0,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(
                AutoMovieEngineRigidTransform.localPoint(
                  placePreparedBone(props.body, posture, track.bone),
                  props.inputs[track.input]!.transform.position,
                ),
                track.point,
              ),
              track.inward,
            ),
          ),
        );
  const beneath: number = posture.compression ?? 0;
  posture.compression =
    beneath +
    (pressed - beneath) * readPreparedWeight(track, props.seconds);
}
