import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The inputs of the standing quadriceps stretch's held ankle.
 */
export interface IStretchQuadricepsProps {
  /** The body. */
  body: IAutoMovieMotionHumanBody;

  /** The lifted leg's side. */
  side: AutoMovieHumanSide;

  /** The lifted leg's hip joint, world metres. */
  hip: IAutoMovieVector3;

  /** The same-side shoulder joint, world metres. */
  shoulder: IAutoMovieVector3;

  /** The unit heading, world. */
  forward: IAutoMovieVector3;

  /** The least knee flexion, degrees. */
  least: number;
}
