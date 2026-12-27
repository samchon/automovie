import type { IAutoMovieVector3 } from "@automovie/interface";

import { AHEAD } from "../statement/AHEAD";
import { UP } from "../statement/UP";

/** Directions of a hand before a body that faces `+Z`. `inward` and `outward` are those of its own side, so one place serves both hands. */
export const HEADINGS = {
  up: UP,
  down: { x: 0, y: -1, z: 0 },
  ahead: AHEAD,
  back: { x: 0, y: 0, z: -1 },
  inward: { x: -1, y: 0, z: 0 },
  outward: { x: 1, y: 0, z: 0 },
} as const satisfies Record<string, IAutoMovieVector3>;
