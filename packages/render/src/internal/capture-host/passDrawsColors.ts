import type { AutoMovieInspectionShade } from "@automovie/interface";

/**
 * Whether a pass draws `color` assignments: only the beauty and clay shades
 * do, because every other shade encodes a quantity in colour and the
 * inspection refuses a colour assignment there.
 */
export function passDrawsColors(pass: AutoMovieInspectionShade): boolean {
  return pass === "beauty" || pass === "clay";
}
