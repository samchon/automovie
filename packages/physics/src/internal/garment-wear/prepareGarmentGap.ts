import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import { prepareGarmentGapWith } from "./prepareGarmentGapWith";

/**
 * Prepare the measurement of how cloths lie on one surface beneath them.
 *
 * Surfaces that do not cross have their least distance. For surfaces that cross,
 * the result is negative as deep as either reaches through the other. An edge
 * that pierces the other surface has one end beyond it, and so has every vertex
 * joined to that end by edges that pierce nothing. Each counts by its distance to
 * the other surface. A vertex whose nearest place there lies on an open rim is
 * past that surface, and the search ends at it. A cloth that lies wholly inside a
 * body crosses nothing and is as deep as its deepest vertex.
 *
 * Each supplied thickness subtracts half its local value from the signed
 * gap. With no thickness either side, the gap is between middle surfaces.
 */
export const prepareGarmentGap: IAutoMovieGarmentSolver["prepareGap"] = (
  props,
) => prepareGarmentGapWith(props);
