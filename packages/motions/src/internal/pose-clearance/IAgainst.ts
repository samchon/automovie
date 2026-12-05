import type { IShapeDistance } from "./IShapeDistance";

/**
 * The distance readers of one of a part's segments against the subject's
 * segments, by the subject's segment and each of their shapes.
 */
export type IAgainst = readonly (readonly (readonly IShapeDistance[])[])[];
