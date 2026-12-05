import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISprintSetPalm } from "./ISprintSetPalm";

/** The displayed hips, joints, palms and feet of a fitted set. */
export interface ISprintSetFit {
  /**
   * The hips joint, world metres.
   */
  hips: IAutoMovieVector3;

  /**
   * The trunk's pitch, degrees.
   */
  pitch: number;

  /**
   * The fitted joints.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];

  /**
   * Each palm where its bridge leaves it.
   */
  palms: Record<AutoMovieHumanSide, ISprintSetPalm>;

  /**
   * Each foot's achieved placement on its block.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
}
