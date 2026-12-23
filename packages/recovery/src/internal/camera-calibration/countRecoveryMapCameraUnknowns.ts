import { RECOVERY_MAP_CAMERA_SIZES } from "./RECOVERY_MAP_CAMERA_SIZES";

/**
 * Count the unknowns of the cameras of a map without known positions.
 *
 * One camera is the frame of the map and another lies at the unit distance, so
 * the two hold the seven coordinates pixels cannot see.
 */
export function countRecoveryMapCameraUnknowns(cameras: number): number {
  const { fixed, direction, free } = RECOVERY_MAP_CAMERA_SIZES;
  return fixed + direction + free * (cameras - 2);
}
