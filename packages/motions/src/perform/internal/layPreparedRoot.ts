import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { carryPreparedFrame } from "./carryPreparedFrame";
import { readPreparedRotation } from "./readPreparedRotation";
import { readPreparedVector } from "./readPreparedVector";
import { readPreparedWeight } from "./readPreparedWeight";

/*
 * Place the posture's root, or move and turn it about its own place.
 */
export function layPreparedRoot(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedRoot,
): void {
  const read: IAutoMovieRigidTransform = {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  };
  const beneath: IAutoMovieQuaternion = humanPostureHeading(posture);
  const at: IAutoMovieRigidTransform =
    track.blend === "add"
      ? {
          position: AutoMovieEngineVector3.add(posture.root, read.position),
          rotation: AutoMovieEngineQuaternion.multiply(read.rotation, beneath),
        }
      : carryPreparedFrame(props, track.source, read);
  const share: number = readPreparedWeight(track, props.seconds);
  posture.root =
    share === 1
      ? at.position
      : AutoMovieEngineVector3.lerp(posture.root, at.position, share);
  const heading: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> = humanPostureHeadingAngles(
    share === 1
      ? at.rotation
      : AutoMovieEngineQuaternion.slerp(beneath, at.rotation, share),
  );
  posture.yaw = heading.yaw;
  posture.pitch = heading.pitch;
  posture.roll = heading.roll;
}
