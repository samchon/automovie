import { formatQuantity } from "./formatQuantity";

/**
 * Print a second so that two neighboring frames never read alike: half a frame
 * is its resolution, or a millisecond, the browser clock's, without a rate.
 *
 * @param seconds The second.
 * @param fps Frames per second, or null when the subject has none.
 * @param steady Whether the text keeps its length while the second changes.
 */
export function formatInspectorSecond(
  seconds: number,
  fps: number | null,
  steady: boolean = false,
): string {
  return formatQuantity(seconds, {
    resolution: fps === null ? 0.001 : 1 / (2 * fps),
    steady,
  });
}
