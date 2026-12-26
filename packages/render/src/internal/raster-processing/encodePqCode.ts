import { PQ } from "./PQ";
import { SCREEN_VIEW } from "./SCREEN_VIEW";

/**
 * The 16-bit perceptual quantizer code of linear light where `1.0` equals
 * `SCREEN_VIEW.white`, cut to the curve's own [0, 10,000] cd/m².
 */
export function encodePqCode(light: number): number {
  return Math.round(
    PQ.encode(Math.min(10_000, Math.max(0, light * SCREEN_VIEW.white))) * 65_535,
  );
}
