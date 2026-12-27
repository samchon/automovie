/** Seconds that are one. */
const SAME: number = 1 / 1_073_741_824;

/**
 * Cut a time into sixtieths of a second that count from second 0, so that two requests that
 * follow each other make the same steps as one.
 */
export function* listFrames(
  start: number,
  end: number,
): Generator<readonly [number, number], void> {
  let from: number = start;
  for (
    let frame: number = Math.floor(60 * start) +
    1;
    frame / 60 < end - SAME;
    ++frame
  ) {
    const to: number = frame / 60;
    if (to > start + SAME) {
      yield [from, to];
      from = to;
    }
    if (frame + 1 === frame) break;
  }
  yield [from, end];
}
