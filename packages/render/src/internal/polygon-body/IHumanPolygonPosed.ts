import type { IAutoMovieHumanSkeleton } from "@automovie/interface";

/**
 * A complete evaluated pose in registered Human body coordinates.
 */
export type IHumanPolygonPosed = Pick<IAutoMovieHumanSkeleton.IOutput, "posed">;
