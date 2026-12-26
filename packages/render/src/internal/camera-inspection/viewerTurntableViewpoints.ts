import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import type { IAutoMovieRenderViewerTurntableOptions } from "../../scene/viewer/IAutoMovieRenderViewerTurntableOptions";
import { VIEWPOINT_MARGIN } from "./VIEWPOINT_MARGIN";
import { degreeLabel } from "./degreeLabel";

/**
 * Generate fresh viewpoints in elevation-ring then azimuth order, with
 * rounded whole-degree ids. Positive integer count, a nonempty ring list,
 * positive multiplier and duplicate ids are checked; finite angles/multiplier
 * and a practical output bound remain caller premises.
 *
 * Each of A azimuths takes one equal part of a 360 degree turn, omitting
 * the repeated endpoint. With R rings the list and id set each take A R
 * entries and the work is linear in that count. Labels round to the nearest
 * degree. A collision throws instead of skipping a view. The default distance
 * factor of 1.25 leaves one fifth of the tighter picture dimension for margin.
 */
export function viewerTurntableViewpoints(
  options: IAutoMovieRenderViewerTurntableOptions,
): IAutoMovieRenderViewerViewpoint[] {
  if (!Number.isSafeInteger(options.azimuthCount) || options.azimuthCount < 1)
    throw new RangeError(
      `turntable azimuth count must be a positive integer, not ${options.azimuthCount}`,
    );
  if (options.elevationsDeg.length === 0)
    throw new RangeError("turntable plan needs at least one elevation ring");
  const distanceFactor: number = options.distanceFactor ?? VIEWPOINT_MARGIN;
  if (distanceFactor <= 0)
    throw new RangeError(
      `turntable distance factor must be positive, not ${distanceFactor}`,
    );
  const viewpoints: IAutoMovieRenderViewerViewpoint[] = [];
  const taken: Set<string> = new Set<string>();
  for (const elevationDeg of options.elevationsDeg)
    for (let index: number = 0; index < options.azimuthCount; index++) {
      const azimuthDeg: number = (360 / options.azimuthCount) * index;
      const id: string = `az${degreeLabel(azimuthDeg)}-el${degreeLabel(elevationDeg)}`;
      // Two rings rounding to one label would give two viewpoints the same name, leaving a coverage tally unable to distinguish them.
      if (taken.has(id))
        throw new RangeError(
          `turntable plan produces viewpoint id "${id}" twice; separate its elevation rings by at least one degree`,
        );
      taken.add(id);
      viewpoints.push({ id, azimuthDeg, elevationDeg, distanceFactor });
    }
  return viewpoints;
}
