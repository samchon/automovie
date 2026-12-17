import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanRideHandsMaterialGrip } from "../riding/IHumanRideHandsMaterialGrip";
import { HUMAN_MOUNT_RIDER_CENTRE } from "./HUMAN_MOUNT_RIDER_CENTRE";
import { HUMAN_MOUNT_RIDER_PALM } from "./HUMAN_MOUNT_RIDER_PALM";
import type { IHumanMountRiderWrist } from "./IHumanMountRiderWrist";
import { forward } from "./prepareHumanMountRiderWrist-operations/forward";

/**
 * Place the wrist by the grip's displayed palm normal and crossbar.
 */
export function prepareHumanMountRiderWrist(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
) => IHumanMountRiderWrist {
  const palm: number = HUMAN_MOUNT_RIDER_PALM * body.measure.hand;
  const behind: number = -HUMAN_MOUNT_RIDER_CENTRE * body.measure.hand;
  return (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
  ): IHumanMountRiderWrist => {
    const material: IHumanRideHandsMaterialGrip = grip;
    const across: IAutoMovieVector3 =
      grip.axis === undefined
        ? { x: 0, y: 0, z: 0 }
        : AutoMovieCoreVector3.cross(grip.axis, grip.normal);
    let fingers: IAutoMovieVector3;
    if (AutoMovieCoreVector3.length(across) < 1e-6) fingers = forward(posture);
    else {
      const side: number =
        grip.across ??
        (AutoMovieCoreVector3.dot(across, forward(posture)) < 0 ? -1 : 1);
      fingers = AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.normalize(across),
        side,
      );
    }
    if (material.reinPalm !== undefined)
      return {
        ...material.reinPalm.wrist(
          grip,
          fingers,
          material.cross,
        ),
        fingers,
        contact: material.reinPalm.frame.point,
      };
    if (material.cross !== undefined)
      fingers = AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.prepareAxisAngle(grip.normal)(material.cross),
        fingers,
      );
    return {
      point: AutoMovieCoreVector3.add(
        grip.point,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(
            grip.normal,
            (material.palmDepth ?? palm) + (grip.radius ?? 0),
          ),
          AutoMovieCoreVector3.scale(fingers, behind),
        ),
      ),
      fingers,
    };
  };
}
