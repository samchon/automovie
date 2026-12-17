/**
 * Locate contact on both sides of a signed gap, with zero in contact.
 * A change of side and back costs at least the sum of the endpoint
 * distances to zero. Apply the FCL conservative advancement bound on
 * both sides, including a gap inside an otherwise uninterrupted hold.
 *
 * @param start First parameter, in seconds or degrees.
 * @param end Last parameter, in the same units.
 * @param gap Signed metres between the two surfaces.
 * @param travel Upper bound in metres on total gap variation in each span.
 * @param resolution Maximum width of a bracket around a transition.
 * @returns Contact spans with the inside ends of transition brackets.
 *   A same-side span that cannot be certified has no inferred transition.
 *   The caller must handle the first unresolved span before using the result.
 */
export function inspectHumanContactIntervals(
  start: number,
  end: number,
  gap: (time: number) => number,
  travel: (a: number, b: number) => number,
  resolution: number,
): { intervals: ISpan[]; uncertain?: ISpan } {
  const intervals: ISpan[] = [];
  const left: number = gap(start);
  const right: number = start === end ? left : gap(end);
  let open: number | undefined = left <= 0 ? start : undefined;
  const pending: ICell[] = [{ start, end, left, right }];
  while (pending.length > 0) {
    const cell: ICell = pending.pop()!;
    const { start: a, end: b, left: x, right: y } = cell;
    const bound: number = travel(a, b);
    if (!Number.isFinite(x) || !Number.isFinite(y) ||
        !Number.isFinite(bound) || bound < 0 || !(resolution > 0) || b < a)
      return { intervals, uncertain: { start: a, end: b } };
    const inside: boolean = x <= 0;
    const same: boolean = inside === (y <= 0);
    // A free interval must exclude even a grazing touch. A hold may
    // reach zero without losing contact.
    if (same && (inside ? bound <= -x - y : bound < x + y)) continue;
    if (!same && b - a <= resolution) {
      if (!inside) open = b;
      else {
        if (open !== undefined && open < a)
          intervals.push({ start: open, end: a });
        open = undefined;
      }
      continue;
    }
    const mid: number = a + (b - a) / 2;
    if (!(mid > a && mid < b) || (same && b - a <= resolution))
      return { intervals, uncertain: { start: a, end: b } };
    const middle: number = gap(mid);
    pending.push(
      { start: mid, end: b, left: middle, right: y },
      { start: a, end: mid, left: x, right: middle },
    );
  }
  if (open !== undefined && open < end) intervals.push({ start: open, end });
  return { intervals };
}

interface ISpan {
  start: number;
  end: number;
}

interface ICell extends ISpan {
  left: number;
  right: number;
}
