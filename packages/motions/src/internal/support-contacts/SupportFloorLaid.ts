import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where the keys so far laid each contact on the floor, by its identity.
 */
export type SupportFloorLaid = readonly (IAutoMovieVector3 | undefined)[];
