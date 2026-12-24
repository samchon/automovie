/**
 * Put the seconds in which a motion may turn in order, with both ends.
 *
 * A file stores a second in binary32. Of two seconds that it cannot tell apart,
 * one stays, and an end always stays.
 */
export function mandatoryTimes(
  duration: number,
  seconds: Iterable<number>,
): number[] {
  const times: number[] = [0];
  const last: number = Math.fround(duration);
  for (const time of [...seconds].sort(
    (a: number, b: number): number => a - b,
  )) {
    const stored: number = Math.fround(time);
    if (stored > Math.fround(times.at(-1)!) && stored < last) times.push(time);
  }
  if (duration > 0) times.push(duration);
  return times;
}
