/**
 * Put the requested order statistics at their ranks in an owned array.
 *
 * Charge the quick pivots against three passes over the input. After that
 * select the median of the group medians. Each group of five contributes
 * three values on its median's side, leaving at most 7/10 of a range on
 * either side, up to rounding. A fixed number of ranks takes linear work.
 *
 * @param ranks Nondecreasing zero-based ranks. Equal ranks may repeat.
 */
export function placeRecoveryRanks(values: number[], ranks: readonly number[]): void {
  let visits: number = 3 * values.length;
  function swap(i: number, j: number): void {
    if (i === j) return;
    const saved: number = values[i]!;
    values[i] = values[j]!;
    values[j] = saved;
  }
  function orderGroup(start: number, end: number): void {
    for (let i = start + 1; i < end; i++) {
      const value: number = values[i]!;
      let j: number = i;
      while (j > start && value < values[j - 1]!) {
        values[j] = values[j - 1]!;
        j--;
      }
      if (j !== i) values[j] = value;
    }
  }
  function pivot(start: number, end: number): number {
    if (visits >= end - start) {
      visits -= end - start;
      return values[start + Math.floor((end - start) / 2)]!;
    }
    visits = 0;
    let next: number = start;
    for (let group = start; group < end; group += 5) {
      const limit: number = Math.min(end, group + 5);
      orderGroup(group, limit);
      swap(next++, group + Math.floor((limit - group) / 2));
    }
    const middle: number = start + Math.floor((next - start) / 2);
    place(start, next, [middle], 0, 1);
    return values[middle]!;
  }
  function place(
    start: number,
    end: number,
    targets: readonly number[],
    first: number,
    last: number,
  ): void {
    while (first < last && end - start > 5) {
      const value: number = pivot(start, end);
      let below: number = start;
      let above: number = end;
      let i: number = start;
      while (i < above) {
        const current: number = values[i]!;
        if (current < value) swap(below++, i++);
        else if (current > value) swap(i, --above);
        else i++;
      }
      let left: number = first;
      while (left < last && targets[left]! < below) left++;
      let right: number = left;
      while (right < last && targets[right]! < above) right++;
      // Recurse only when both sides contain requested ranks.
      if (right === last) {
        end = below;
        last = left;
      } else {
        if (first < left) place(start, below, targets, first, left);
        start = above;
        first = right;
      }
    }
    if (first < last) orderGroup(start, end);
  }
  place(0, values.length, ranks, 0, ranks.length);
}
