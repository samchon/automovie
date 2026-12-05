import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClimbStairsFeetFoot } from "./IClimbStairsFeetFoot";

/*
 * The climb's frame, its scope and the toes' closed-form placement.
 */

/**
 * The standing frame used at a toe extension's knot.
 */
export interface IClimbStairsToesFrame {
  /**
   * Each foot as its stance or swing has it.
   */
  feet: Record<AutoMovieHumanSide, IClimbStairsFeetFoot>;

  /**
   * The hip joints under it, world metres.
   */
  hips: Record<AutoMovieHumanSide, IAutoMovieVector3>;
}
