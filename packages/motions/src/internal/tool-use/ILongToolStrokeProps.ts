import type {
  IAutoMovieMotionHumanLongTool,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Inputs for a two-handed tool stroke. */
export interface ILongToolStrokeProps {
  /**
   * The stroke.
   */
  stroke: IAutoMovieMotionHumanLongTool.Stroke;

  /**
   * The work point, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * Where a dug load goes, world metres.
   */
  to?: IAutoMovieVector3;

  /**
   * The tool's length from the trailing grip to its face, metres.
   */
  length: number;

  /**
   * The performer's horizontal facing.
   */
  forward: IAutoMovieVector3;

  /**
   * The horizontal direction toward the lead hand's side.
   */
  leadward: IAutoMovieVector3;

  /**
   * The upper chest, world metres.
   */
  chest: IAutoMovieVector3;

  /**
   * The pelvis, world metres.
   */
  hips: IAutoMovieVector3;

  /**
   * The trailing shoulder, world metres.
   */
  trail: IAutoMovieVector3;

  /**
   * The lead shoulder, world metres.
   */
  lead: IAutoMovieVector3;
}
