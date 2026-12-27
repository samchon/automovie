import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapState,
} from "@automovie/interface";

/**
 * Give a map the scale of one known length between two of its landmarks.
 *
 * Pixels do not see the scale of a map, so scaling every position about the
 * origin leaves every residual as it is.
 *
 * @param map Cameras and landmarks of any scale.
 * @param first Identity of one landmark.
 * @param second Identity of the other landmark.
 * @param length Known distance between the two, in the unit the map receives.
 */
export function scaleRecoveryCameraMap(
  map: IAutoMovieRecoveryMapState,
  first: number,
  second: number,
  length: number,
): IAutoMovieRecoveryMapState {
  function find(id: number): readonly [number, number, number] {
    const landmark: IAutoMovieRecoveryMapLandmark | undefined =
      map.landmarks.find(
        (value: IAutoMovieRecoveryMapLandmark): boolean => value.id === id,
      );
    if (landmark === undefined)
      throw new Error("camera-map: two landmarks of the map required");
    return landmark.point;
  }
  const a: readonly [number, number, number] = find(first);
  const b: readonly [number, number, number] = find(second);
  const measured: number = AutoMovieGeometryMath.hypot(
    b[0] - a[0],
    b[1] - a[1],
    b[2] - a[2],
  );
  if (measured <= 0 || length <= 0)
    throw new Error("camera-map: a positive length between distinct landmarks required");
  function scale(
    value: readonly [number, number, number],
  ): [number, number, number] {
    return [
      (value[0] / measured) * length,
      (value[1] / measured) * length,
      (value[2] / measured) * length,
    ];
  }
  return {
    poses: map.poses.map(
      (pose: IAutoMovieRecoveryMapPose): IAutoMovieRecoveryMapPose => ({
        rotation: pose.rotation.slice(),
        translation: scale(pose.translation),
      }),
    ),
    landmarks: map.landmarks.map(
      (
        landmark: IAutoMovieRecoveryMapLandmark,
      ): IAutoMovieRecoveryMapLandmark => ({
        ...landmark,
        point: scale(landmark.point),
      }),
    ),
  };
}
