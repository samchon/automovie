import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentBudget as Budget } from "../../soft/AutoMoviePhysicsGarmentBudget";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function garmentBudget(
  tracks: readonly Budget.ITrack[],
  limit: Budget.ICost,
): IAutoMovieResult<Budget.ICost, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = [];
  let observations: number = 0;
  let bytes: number = 0;
  for (const [index, track] of tracks.entries()) {
    const { particles, samples, copies } = track;
    if (
      ![particles,samples,copies].every(
        (n: number): boolean => Number.isSafeInteger(n) && n > 0,
      )
    ) {
      errors.push(
        ...refuseGeometry("measurement", "Invalid garment dimensions", { path: "tracks[" + index + "]",value: track,expected: "Positive safe integer counts." }).errors,
      );
      continue;
    }
    const frames: number = samples * copies;
    observations += particles * frames;
    bytes += (3 * particles + 1) * frames * Float64Array.BYTES_PER_ELEMENT;
  }
  const cost: Budget.ICost = { bytes, observations };
  for (const key of ["bytes","observations"] as const) {
    const cap: number = limit[key];
    if (!Number.isSafeInteger(cap) || cap < 0 || cost[key] > cap)
      errors.push(...refuseGeometry("measurement", "Garment history exceeds its budget or the limit is invalid.", {
        path: "limit." + key, value: cost[key], expected: "A nonnegative safe integer limit covering the payload.",
        fix: "Shorten the recording or release inactive generations before preparing this track.",
      }).errors);
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: cost };
}
