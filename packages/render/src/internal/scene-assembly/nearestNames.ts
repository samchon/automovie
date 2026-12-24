/**
 * The names closest to a mistyped one, the closest first. A name may be a path;
 * its last step is compared by itself too, so `lid` finds `box/lid`.
 *
 * @reference Wagner & Fischer, "The String-to-String Correction Problem",
 *   Journal of the ACM 21(1), 1974: the edit distance.
 */
export function nearestNames(
  name: string,
  names: Iterable<string>,
  count: number = 3,
): string[] {
  return Array.from(names, (candidate: string): [string, number] => [
    candidate,
    Math.min(
      editDistance(name, candidate),
      editDistance(name, candidate.slice(candidate.lastIndexOf("/") + 1)),
    ),
  ])
    .sort((a: [string, number], b: [string, number]): number => a[1] - b[1])
    .slice(0, count)
    .map(([candidate]: [string, number]): string => candidate);
}

/** Insertions, deletions and replacements that turn one text into another. */
function editDistance(from: string, to: string): number {
  let above: number[] = Array.from(
    { length: to.length + 1 },
    (_: unknown, at: number): number => at,
  );
  for (let row: number = 1; row <= from.length; ++row) {
    const current: number[] = [row];
    for (let column: number = 1; column <= to.length; ++column)
      current.push(
        Math.min(
          above[column]! + 1,
          current[column - 1]! + 1,
          above[column - 1]! + (from[row - 1] === to[column - 1] ? 0 : 1),
        ),
      );
    above = current;
  }
  return above[to.length]!;
}
