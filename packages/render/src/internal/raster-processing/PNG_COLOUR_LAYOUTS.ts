import type { IAutoMovieProductionPngProfile } from "@automovie/interface";

/**
 * The PNG colour type that stores each channel layout.
 *
 * @reference W3C PNG specification, third edition, section 11.2.1.
 */
export const PNG_COLOUR_LAYOUTS: Readonly<
  Record<IAutoMovieProductionPngProfile["color"], 0 | 2 | 4 | 6>
> = { gray: 0, rgb: 2, "gray-alpha": 4, rgba: 6 };
