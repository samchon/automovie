import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * One bone's world frame in a posture whose limbs' joints are written: its own
 * ancestors composed in closed form, so no other bone is placed.
 *
 * Ported from ozz-animation `744eb9d`, MIT,
 * `src/animation/runtime/local_to_model_job.cc`, along one bone's ancestors. A
 * bone's local rotation is its rest times its articulation.
 */
export function placePreparedBone(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  for (
    let next: AutoMovieHumanoidBone | null = bone;
    next !== null;
    next = body.bones[AutoMovieEngineBoneIndex[next]]!.parent
  ) {
    const own: IAutoMovieBone = body.bones[AutoMovieEngineBoneIndex[next]]!;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      own.rest.rotation,
      body.poseResolution.joint({
        bone: next,
        flexion: posture.joints[next]?.[0] ?? 0,
        abduction: posture.joints[next]?.[1] ?? 0,
        twist: posture.joints[next]?.[2] ?? 0,
      }),
    );
    frame.rotation = AutoMovieEngineQuaternion.multiply(turn, frame.rotation);
    AutoMovieEngineQuaternion.rotateVectorInto(
      turn,
      frame.position,
      frame.position,
    );
    frame.position.x += own.rest.translation.x;
    frame.position.y += own.rest.translation.y;
    frame.position.z += own.rest.translation.z;
  }
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  frame.rotation = AutoMovieEngineQuaternion.multiply(heading, frame.rotation);
  AutoMovieEngineQuaternion.rotateVectorInto(
    heading,
    frame.position,
    frame.position,
  );
  frame.position.x += posture.root.x;
  frame.position.y += posture.root.y;
  frame.position.z += posture.root.z;
  return frame;
}
