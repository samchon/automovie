import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Verify an explicit material grip at its native closure observation. */
export function admitMaterialContact(
  particle: number,
  positions: Float64Array,
  hand: IAutoMovieVector3,
): void {
  const index: number = particle * 3;
  const gap: number = Math.hypot(
    positions[index]! - hand.x,
    positions[index + 1]! - hand.y,
    positions[index + 2]! - hand.z,
  );
  if (gap > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "particle",
      value: gap,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieEngineFilmTolerance.SITE,
        unit: "m",
      },
      reason: `material particle ${particle} is out of contact with the hand at closure`,
      fix: "bring the displayed grip socket to the selected particle before closing",
    });
}
