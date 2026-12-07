import type { IAutoMovieVector3 } from "@automovie/interface";

import { FORWARD } from "../../reference-frames/FORWARD";
import { LEFT } from "../../reference-frames/LEFT";
import { UP } from "../../reference-frames/UP";

/**
 * Box face normals, one for each pair of parallel opposing faces.
 */
export const PREPARE_MOUNT_SEAT_BOX_AXES: readonly IAutoMovieVector3[] = [
  LEFT,
  UP,
  FORWARD,
];
