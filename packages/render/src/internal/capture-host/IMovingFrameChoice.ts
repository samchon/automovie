import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";

/** How far a choice of frames by their movement has come. */
export interface IMovingFrameChoice {
  /** The frame chosen last. */
  chosen: number;

  /** Its picture. */
  from: AutoMovieRenderCapture.IPicturePoints;

  /** The picture of the frame judged last. */
  previous: AutoMovieRenderCapture.IPicturePoints;

  /** The longest way between two frames next to each other so far. */
  largestStep: number;
}
