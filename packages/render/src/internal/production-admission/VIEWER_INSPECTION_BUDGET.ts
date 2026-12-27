/**
 * Default deterministic comparison-unit budget for one interactive viewer
 * inspection sample.
 *
 * Each narrowphase pair poll costs 1 unit, vertex posing costs 1 unit per 256
 * vertices (minimum 1), a scene placement costs 8 units, and camera ray/plane/
 * surface passes cost 4/2/4 units respectively. Independent of machine speed or
 * wall clock so identical inputs and seconds always check and defer the exact
 * same obligations.
 */
export const VIEWER_INSPECTION_BUDGET: number = 256;
