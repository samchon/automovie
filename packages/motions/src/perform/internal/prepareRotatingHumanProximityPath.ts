import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieMotionLinearSpeedBound,
  IAutoMovieQuaternion,
  IAutoMovieResolveContactEventsRigidPath,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareRotatingHumanDisplaySpeed } from "./prepareRotatingHumanDisplaySpeed";

type BindPath = (
  point: (time: number) => IAutoMovieVector3,
) => IAutoMovieResolveContactEventsRigidPath;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Bind a certified displayed pelvis point as the center of a sphere path.
 * The point reader includes the material offset and its yaw, so a centered
 * sphere needs only the displayed point and a fixed orientation.
 */
export function prepareRotatingHumanProximityPath(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  site: IAutoMovieHumanoidSurfaces.IFrame,
  window: IAutoMovieMotionInterval,
): BindPath | undefined {
  const bound: IAutoMovieMotionLinearSpeedBound | undefined =
    prepareRotatingHumanDisplaySpeed(person, segment, site, window);
  if (bound === undefined) return undefined;
  const speed: readonly IAutoMovieMotionLinearSpeedBound[] = [bound];
  return (point): IAutoMovieResolveContactEventsRigidPath => ({
    type: "rigid",
    speed,
    at: (time: number): IAutoMovieRigidTransform => ({
      position: point(time),
      rotation: IDENTITY,
    }),
  });
}
