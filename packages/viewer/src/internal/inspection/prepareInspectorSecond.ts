import { prepareQuantityFormat } from "./prepareQuantityFormat";

/**
 * Prepare the printing of seconds as `formatInspectorSecond` prints one, for a clock that
 * prints again with every picture.
 *
 * @param fps Frames per second, or null when the subject has none.
 * @param steady Whether the text keeps its length while the second changes.
 */
export function prepareInspectorSecond(
  fps: number | null,
  steady: boolean = false,
): (seconds: number) => string {
  return prepareQuantityFormat({
    resolution: fps === null ? 0.001 : 1 / (2 * fps),
    steady,
  });
}
