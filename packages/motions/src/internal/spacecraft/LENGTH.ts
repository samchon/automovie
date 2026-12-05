import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/**
 * The film's resolution of a length, metres.
 *
 * Two rail centres nearer than this are one rail, a reach this far past the
 * arm is out of it, and a body drifting slower than this a second is at rest.
 */
export const LENGTH: number = AutoMovieEngineFilmTolerance.REFINEMENT;
