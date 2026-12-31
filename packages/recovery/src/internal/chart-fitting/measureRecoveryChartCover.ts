/**
 * Find the first stripe where positive unit rectangles leave a gap or overlap.
 *
 * At every cut, count each starting vertical edge positively and each ending
 * edge negatively. Their interval endpoints must cancel, including at a
 * junction where two edges meet one. Subtract the unit square itself so the
 * first cut with any imbalance starts the first faulty stripe.
 */
export function measureRecoveryChartCover(
  rectangles: readonly (readonly [number, number, number, number])[],
): ICover {
  const cuts: Map<number, Map<number, number>> = new Map();
  function edge(x: number, y0: number, y1: number, sign: number): void {
    let counts: Map<number, number> | undefined = cuts.get(x);
    if (!counts) {
      counts = new Map();
      cuts.set(x, counts);
    }
    const start: number = (counts.get(y0) ?? 0) + sign;
    const end: number = (counts.get(y1) ?? 0) - sign;
    if (start === 0) counts.delete(y0);
    else counts.set(y0, start);
    if (end === 0) counts.delete(y1);
    else counts.set(y1, end);
  }
  let left: number = 1;
  let right: number = 0;
  let bottom: number = 1;
  let top: number = 0;
  for (const [x0, x1, y0, y1] of rectangles) {
    left = Math.min(left, x0);
    right = Math.max(right, x1);
    bottom = Math.min(bottom, y0);
    top = Math.max(top, y1);
    edge(x0, y0, y1, 1);
    edge(x1, y0, y1, -1);
  }
  edge(0, 0, 1, -1);
  edge(1, 0, 1, 1);
  let first: number = 1;
  for (const [x, counts] of cuts)
    if (counts.size > 0 && x < first) first = x;
  let next: number = 1;
  if (first < 1)
    for (const x of cuts.keys())
      if (x > first && x < next) next = x;
  return { left, right, bottom, top, fault: first < 1 ? [first, next] : null };
}

interface ICover {
  left: number;
  right: number;
  bottom: number;
  top: number;
  fault: [number, number] | null;
}
