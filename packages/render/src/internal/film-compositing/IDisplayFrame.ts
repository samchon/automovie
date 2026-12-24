import type { IAutoMovieFilmStack } from "@automovie/interface";

/** A picture mixed into a display composite. */
export interface IDisplayFrame {
  /** Draw the picture onto the cleared canvas. */
  readonly draw: () => void;

  /** Contribution to the composite, in [0, 1]. */
  readonly weight: number;

  /** The part of the film to which the picture is limited. Absent, all of it. */
  readonly window?: IAutoMovieFilmStack.IWindow;
}
