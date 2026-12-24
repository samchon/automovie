import type { AutoMovieRecoveryMapCameraFreedom } from "@automovie/interface";

import type { IRecoveryMapCameraBlock } from "./IRecoveryMapCameraBlock";
import { RECOVERY_MAP_CAMERA_SIZES } from "./RECOVERY_MAP_CAMERA_SIZES";

/**
 * Place the unknowns of every camera of a map one after another.
 *
 * Without `freedoms` the first camera is the frame of the map, the second lies
 * at the unit distance and the others are free.
 */
export function layoutRecoveryMapCameras(
  cameras: number,
  freedoms?: readonly AutoMovieRecoveryMapCameraFreedom[],
): IRecoveryMapCameraBlock[] {
  if (freedoms !== undefined && freedoms.length !== cameras)
    throw new Error("camera-map: one freedom per camera required");
  let offset: number = 0;
  return Array.from({ length: cameras }, (
    _: unknown,
    view: number,
  ): IRecoveryMapCameraBlock => {
    const freedom: AutoMovieRecoveryMapCameraFreedom =
      freedoms?.[view] ?? (view === 0 ? "fixed" : view === 1 ? "direction" : "free");
    const block: IRecoveryMapCameraBlock = { freedom, offset, size: RECOVERY_MAP_CAMERA_SIZES[freedom] };
    offset += block.size;
    return block;
  });
}
