import { prepareInspectorSecond } from "./prepareInspectorSecond";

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
  return prepareInspectorSecond(fps, steady)(seconds);
}
