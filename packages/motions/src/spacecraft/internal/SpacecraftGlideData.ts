import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

export namespace SpacecraftGlideData {
  /*
   * The film's resolution of a length, metres
   * (`AutoMovieEngineFilmTolerance.REFINEMENT`): two rail centres nearer than
   * this are one rail, a reach this far past the arm is out of it, and a body
   * drifting slower than this a second is at rest.
   */
  export const LENGTH: number = AutoMovieEngineFilmTolerance.REFINEMENT;

  /*
   * The film's resolution of an angle, degrees
   * (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`): two directions within it
   * are aligned, an entry tipped less is upright, and a body turning slower a
   * second is at rest.
   */
  export const ANGLE: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;

  /* The sine of `ANGLE`: the largest off-axis share of an aligned direction. */
  export const SINE: number = Math.sin((ANGLE * Math.PI) / 180);

  /* The cosine of `ANGLE`: the least dot product of two aligned unit directions. */
  export const COSINE: number = Math.cos((ANGLE * Math.PI) / 180);
}
