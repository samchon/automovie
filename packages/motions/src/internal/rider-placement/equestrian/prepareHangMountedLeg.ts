import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import { HUMAN_MOUNT_HANG } from "../mount-transfers/HumanMount";

/*
 * A leg that has lost its stirrup on a seat sat astride: the thigh dropped and
 * spread in `HumanMount.HANG.astride`'s direction from its hip joint, the shank
 * hanging plumb under the knee, the foot level and bearing on nothing, as a
 * sitting leg with no rest hangs (`HumanMountOn`).
 * Parameter body: The body.
 * Parameter side: The leg.
 * Returns: The reader of the hanging leg's goal, from the seated posture, in the
 * carrier frame whose `+Y` is up.
 */
export function prepareHangMountedLeg(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const [out, down, ahead]: readonly [number, number, number] =
    HUMAN_MOUNT_HANG.astride;
  const spread: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: side === "left" ? out : -out,
    y: down,
    z: ahead,
  });
  const folded: IAutoMovieVector3 = { x: 0, y: 0, z: body.measure.thigh };
  const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const turn: IAutoMovieQuaternion = humanPostureHeading({
      ...posture,
      pitch: 0,
      roll: 0,
    });
    const hip: IAutoMovieVector3 = hips(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    )[side];
    const thigh: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      spread,
    );
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      hip,
      AutoMovieEngineVector3.scale(thigh, body.measure.thigh),
    );
    return {
      point: { ...knee, y: knee.y - body.measure.shank },
      bend: AutoMovieEngineVector3.add(
        knee,
        AutoMovieEngineQuaternion.rotateVector(turn, folded),
      ),
      rotation: turn,
      planted: false,
    };
  };
}
