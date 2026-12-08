import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILongToolStrokePose } from "./ILongToolStrokePose";
import type { IMark } from "./i-long-tool-stroke/IMark";

/** A prepared long-tool stroke and its declared events. */
export interface ILongToolStroke {
  /**
   * Seconds of one stroke.
   */
  period: number;

  /**
   * The stroke's named instants.
   */
  marks: readonly IMark[];

  /**
   * The trailing grip where the face meets the work.
   */
  contact: IAutoMovieVector3;

  /**
   * The horizontal direction toward the lead hand's side.
   */
  leadward: IAutoMovieVector3;

  /**
   * The upper chest, world metres.
   */
  chest: IAutoMovieVector3;

  /**
   * The tool at a share of the stroke, from 0 to 1; 0 and 1 are the same
   * pose.
   */
  pose(ratio: number): ILongToolStrokePose;
}
