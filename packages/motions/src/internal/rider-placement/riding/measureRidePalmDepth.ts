import {
  AutoMovieEngineHumanoidSurfaceRays,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_MOUNT_RIDER_CENTRE } from "../mount-transfers/HumanMountRider";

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
  surfaces: AutoMovieEngineHumanoidSurfaceRays.ITools,
): number {
  const palm: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"];
  const bone: IAutoMovieResolvedBone = surfaces.at(palm.bone);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bone.worldRotation,
    palm.normal,
  );
  const fingers: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bone.worldRotation,
    palm.forward!,
  );
  const station: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineVector3.scale(
      fingers,
      HUMAN_MOUNT_RIDER_CENTRE * body.measure.hand,
    ),
  );
  const skin: IAutoMovieVector3 = surfaces.exit(palm.bone, station, normal);
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(skin, station),
    normal,
  );
}

export { measureRidePalmDepthHandles } from "./measureRidePalmDepthHandles";
