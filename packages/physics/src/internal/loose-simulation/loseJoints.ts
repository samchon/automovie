import type { ILooseCase } from "./ILooseCase";

/**
 * Take joints that came off out of what holds in a request.
 *
 * The link behind such a joint goes on as a body of its own, with what hangs on
 * it. The coordinates of the joint keep their last values, which whatever is
 * coupled to them goes on to read, and nothing pushes them any more.
 *
 * @param lost Radians and metres of the coordinates of each joint that came
 *   off, by its number.
 * @param second From when on they are off.
 */
export function loseJoints(
  one: ILooseCase,
  lost: ReadonlyMap<number, readonly number[]>,
  second: number,
): ILooseCase {
  if (lost.size === 0) return one;
  const kept: Map<number, number> = new Map();
  for (const [joint, values] of lost)
    for (const [k, value] of values.entries())
      kept.set(one.joints[joint].first + k, value);
  return {
    ...one,
    joints: one.joints.map((joint, number) => {
      const values: readonly number[] | undefined = lost.get(number);
      return values ? { ...joint, off: { second, values } } : joint;
    }),
    poses: one.poses.map((pose) => {
      const still: Float64Array = pose.still.slice();
      const numbers: Int32Array = pose.numbers.map((number, coordinate) => {
        const value: number | undefined = kept.get(number);
        if (value === undefined) return number;
        still[coordinate] = value / pose.units[coordinate];
        return -1;
      });
      return { ...pose, still, numbers };
    }),
    latches: one.latches.filter(({ number }) => !kept.has(number)),
    locks: one.locks.filter(({ number }) => !kept.has(number)),
    drives: one.drives.filter(({ number }) => !kept.has(number)),
    mates: one.mates
      .map((group) => group.filter((number) => !kept.has(number)))
      .filter(({ length }) => length > 1),
  };
}
