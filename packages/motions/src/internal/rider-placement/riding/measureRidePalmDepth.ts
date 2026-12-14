import {
  AutoMovieCoreHumanoidSurfaceRays,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUNT_RIDER_CENTRE } from "../mount-transfers/HUMAN_MOUNT_RIDER_CENTRE";

/**
 * How deep a hand's palm skin lies below its palm socket at the station a
 * holding hand closes on: `HumanMountRider.CENTRE` hand lengths along the
 * fingers from the palm socket, measured along the palm's normal to the body's
 * own skin. A ride's round articulated handle is held at this depth
 * (`HumanRideHands`).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter surfaces: The body's surface rays at rest, built once by the caller.
 * Returns: The depth, metres.
 */
export function measureRidePalmDepth(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surfaces: AutoMovieCoreHumanoidSurfaceRays.ITools,
): number {
  const palm: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
  const bone: IAutoMovieResolvedBone = surfaces.at(palm.bone);
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    bone.worldRotation,
    palm.normal,
  );
  const fingers: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    bone.worldRotation,
    palm.forward!,
  );
  const station: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    bone.worldPosition,
    AutoMovieCoreVector3.scale(
      fingers,
      HUMAN_MOUNT_RIDER_CENTRE * body.measure.hand,
    ),
  );
  const skin: IAutoMovieVector3 = surfaces.exit(palm.bone, station, normal);
  return AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(skin, station),
    normal,
  );
}
