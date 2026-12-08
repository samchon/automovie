import type { IAutoMovieColor } from "@automovie/interface";

/** A flame's emitted colour and its luminance in cd/m². */
export interface IFlameEmission {
  /** The emitted linear colour. */
  color: IAutoMovieColor;

  /** The luminance, in cd/m². */
  luminance: number;
}
