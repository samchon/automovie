/**
 * Replace a motion's solved values by keys whose straight lines pass near them.
 *
 * Reading a pose is cheap and solving its value is not, so the poses choose
 * where to solve. A span is judged at the pose farthest from the line between
 * the poses of its ends, where the motion turns, and at its quarters, where a
 * straight motion's value bends between them. The worst miss becomes a key and
 * both halves are judged again, with the values already solved inside them
 * (Douglas and Peucker 1973, "Algorithms for the reduction of the number of
 * points required to represent a digitized line"). A span whose poses never
 * change is not solved.
 *
 * @param poses One list of numbers per pose, all of one length, in even steps.
 * @param solve The value at a pose.
 * @param miss How far a value lies from the line between two others.
 * @param tolerance The largest miss that needs no key.
 * @returns The poses that hold keys, increasing, and their values.
 */
export function selectMotionKeys<T>(
  poses: readonly Float64Array[],
  solve: (pose: number) => T,
  miss: (from: T, to: T, share: number, solved: T) => number,
  tolerance: number,
): { readonly pose: number; readonly value: T }[] {
  const last: number = poses.length - 1;
  const keys: Map<number, T> = new Map([[0, solve(0)]]);
  if (last !== 0) {
    keys.set(last, solve(last));
    split(0, last, new Map());
  }
  return Array.from(keys, ([pose, value]) => ({ pose, value })).sort(
    (a, b): number => a.pose - b.pose,
  );

  /** @param known Values solved for the spans around this one. */
  function split(from: number, to: number, known: ReadonlyMap<number, T>): void {
    if (to - from < 2) return;
    const turning: number | null = farthest(from, to);
    if (turning === null) return;
    const checks: Map<number, T> = new Map();
    let worst: number = tolerance;
    let found: number | null = null;
    for (const pose of [
      turning,
      ...[1, 2, 3].map((k: number): number => from + Math.round((k * (to - from)) / 4)),
    ]) {
      if (pose === from || pose === to || checks.has(pose)) continue;
      const value: T = known.has(pose) ? known.get(pose)! : solve(pose);
      checks.set(pose, value);
      const off: number = miss(
        keys.get(from)!,
        keys.get(to)!,
        (pose - from) / (to - from),
        value,
      );
      if (off <= worst) continue;
      worst = off;
      found = pose;
    }
    if (found === null) return;
    keys.set(found, checks.get(found)!);
    const at: number = found;
    const solved: [number, T][] = [...known, ...checks];
    split(from, at, new Map(solved.filter(([pose]): boolean => pose < at)));
    split(at, to, new Map(solved.filter(([pose]): boolean => pose > at)));
  }

  /** The pose farthest from the line between two others, null if all are equal. */
  function farthest(from: number, to: number): number | null {
    const a: Float64Array = poses[from]!;
    const b: Float64Array = poses[to]!;
    let held: boolean = true;
    let found: number = (from + to) >> 1;
    let most: number = 0;
    for (let i: number = 0; held && i < a.length; ++i) held = a[i] === b[i];
    for (let at: number = from + 1; at < to; ++at) {
      const pose: Float64Array = poses[at]!;
      const share: number = (at - from) / (to - from);
      for (let i: number = 0; i < pose.length; ++i) {
        const off: number = Math.abs(pose[i]! - a[i]! - share * (b[i]! - a[i]!));
        if (off > most) {
          most = off;
          found = at;
        }
      }
    }
    return held && most === 0 ? null : found;
  }
}
