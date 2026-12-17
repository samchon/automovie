/**
 * Certify a signed clearance in metres over a closed interval in seconds.
 * Travel bounds the total variation of the margin over each subinterval,
 * including both moving surfaces and numerical error. A path reaching zero
 * and returning must spend at least the sum of its two endpoint margins.
 * Bisect only where that test fails. Keep unresolved intervals distinct
 * from measured violations, even at the caller's spatial resolution.
 */
export function inspectHumanMargin(
  start: number,
  end: number,
  margin: (time: number, radius: number) => number,
  travel: (a: number, b: number) => number,
  resolution: number,
): IInspection | undefined {
  const left: number = margin(start, end - start);
  if (!(left >= 0)) return witness(start, left);
  if (start === end) return undefined;
  const right: number = margin(end, end - start);
  if (!(right >= 0)) return witness(end, right);
  const pending: IInterval[] = [{ start, end, left, right }];
  let uncertain: IInspection | undefined;
  while (pending.length !== 0) {
    const span: IInterval = pending.pop()!;
    const bound: number = travel(span.start, span.end);
    if (bound >= 0 && bound <= span.left + span.right) continue;
    const time: number = span.start + (span.end - span.start) / 2;
    if (
      !(span.start < time &&
      time < span.end) ||
      !Number.isFinite(bound) ||
      bound < 0
    ) {
      uncertain ??= { time: span.start, margin: span.left, uncertain: true };
      continue;
    }
    const middle: number = margin(
      time,
      Math.max(time - span.start, span.end - time),
    );
    if (!(middle >= 0)) return witness(time, middle);
    if (bound <= resolution) {
      uncertain ??= { time, margin: middle, uncertain: true };
      continue;
    }
    pending.push(
      { start: time, end: span.end, left: middle, right: span.right },
      { start: span.start, end: time, left: span.left, right: middle },
    );
  }
  return uncertain;
}

interface IInterval {
  start: number;
  end: number;
  left: number;
  right: number;
}

interface IInspection {
  time: number;
  margin: number;
  uncertain: boolean;
}

function witness(time: number, margin: number): IInspection {
  return { time, margin, uncertain: !Number.isFinite(margin) };
}
