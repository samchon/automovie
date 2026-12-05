import type { IAutoMovieVector3 } from "@automovie/interface";
import { PREPARE_MOUNT_SEAT_DATA_FORWARD } from "./PREPARE_MOUNT_SEAT_DATA_FORWARD";

/**
 * Box face normals, one for each pair of parallel opposing faces.
 */
export const PREPARE_MOUNT_SEAT_DATA_BOX_AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  PREPARE_MOUNT_SEAT_DATA_FORWARD,
];
