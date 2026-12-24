/** Seconds that are one. */
const SAME: number = 1 / 1_073_741_824;

/**
 * Cut a time into sixtieths of a second that count from second 0, so that two requests that
 * follow each other make the same steps as one.
 */
export function listFrames(
  start: number,
  end: number,
): readonly (readonly [number, number])[] {
  const seconds: number[] = [start];
  for (
    let frame: number = Math.floor(60 * start) +
    1;
    frame / 60 < end - SAME;
    ++frame
  )
    if (
    frame / 60 >
    start + SAME
  )
    seconds.push(frame / 60);
  seconds.push(end);
  return seconds.slice(1).map((second, at) => [seconds[at], second]);
}
