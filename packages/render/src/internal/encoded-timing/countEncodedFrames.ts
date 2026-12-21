import { statelessFilm } from "../compiler-services/statelessFilm";
import { encodedGrid } from "./encodedGrid";

/**
 * Count whole frames on the encoded grid.
 *
 * The requested duration rounds to the nearest frame. A nonpositive rate or
 * duration produces zero frames.
 *
 * @param fps The frame rate in frames per second.
 * @param durationSeconds The requested running time in seconds.
 * @returns The number of frames the encoder samples.
 * @throws When the count exceeds the safe integer range.
 */
export function countEncodedFrames(
  fps: number,
  durationSeconds: number,
): number {
  if (fps <= 0 || durationSeconds <= 0) return 0;

  return encodedGrid(statelessFilm().clock, fps, durationSeconds).count;
}
