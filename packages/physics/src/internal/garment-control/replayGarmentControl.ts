import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentControl,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample,
} from "@automovie/interface";

import type { AutoMoviePhysicsGarmentMotion as Motion } from "../../garment/AutoMoviePhysicsGarmentMotion";
import { replayGarment } from "../garment-motion/replayGarment";
import { placementError } from "../inspection/placementError";
import { readSoftRims } from "../soft-body-topology/readSoftRims";
import { blendGarmentPlaces } from "./blendGarmentPlaces";
import { prepareGarmentControl } from "./prepareGarmentControl";

/**
 * Integrate a coarser mesh of a garment and show the garment itself by it.
 *
 * The history has the garment's own particles, so everything that reads a full solve
 * reads this one. Held particles lie at their own holds. A garment that is cut or whose
 * closures are worked is solved in full, because both act on its single particles.
 */
export function replayGarmentControl(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  worn: Motion.IWorn,
  control: IAutoMovieGarmentControl,
  below: readonly Motion.ILayer[] = [],
): IAutoMovieResult<Motion.IHistory, IAutoMovieConstraintError, null> {
  if (worn.cuts?.length || boundaries.some(({ joins }) => joins?.length))
    return replayGarment(domain, boundaries, worn, below);
  const { rims, errors } = readSoftRims(domain);
  const coarse = prepareGarmentControl(domain, boundaries, control);
  if (coarse.lost.length)
    errors.push(placementError("worn.control.spacing", control.spacing,
      `a mesh with a particle at the hold of ${coarse.lost.length} particles, the first being ${coarse.lost[0]}`));
  if (errors.length) return { success: false, value: null, errors };
  const solved = replayGarment(
    coarse.domain,
    coarse.boundaries,
    { ...worn, topology: control.topology },
    below,
  );
  if (!solved.success) return solved;
  const { approach, frames, forces } = solved.value;
  return { success: true, value: {
    approach: approach.map((row) => blendGarmentPlaces(control.shown, row)), forces, rims,
    frames: frames.map((row, step) => {
      const positions: Float64Array = blendGarmentPlaces(control.shown, row);
      for (
        const { particle, position: { x, y, z } } of
        boundaries[step]!.anchors
      )
        positions.set([x, y, z], 3 * particle);
      return positions;
    }),
  } };
}
