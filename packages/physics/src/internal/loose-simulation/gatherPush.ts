import type { ILooseSum } from "./ILooseSum";

/** Add a push to what two parts do to each other, and return that sum. */
export function gatherPush<Key>(
  sums: Map<Key, ILooseSum>,
  key: Key,
  { force, place, normal, approach, depth, strikes }: IPushed,
): ILooseSum {
  const sum: ILooseSum = sums.get(key) ??
    { force: [0, 0, 0], moment: [0, 0, 0], place: [0, 0, 0], normal: [0, 0, 0], approach: [0, 0, 0], size: 0, depth: 0, strikes: false };
  sums.set(key, sum);
  const size: number = Math.sqrt(
    force[0] * force[0] + force[1] * force[1] + force[2] * force[2],
  );
  for (let axis: number = 0; axis < 3; ++axis) {
    const [next, last]: [number, number] = [(axis + 1) % 3, (axis + 2) % 3];
    sum.force[axis] += force[axis];
    sum.moment[axis] += place[next] * force[last] - place[last] * force[next];
    sum.place[axis] += size * place[axis];
    sum.normal[axis] += size * normal[axis];
    sum.approach[axis] += size * approach[axis];
  }
  sum.size += size;
  sum.depth = Math.max(sum.depth, depth);
  sum.strikes ||= strikes;
  return sum;
}

/** One push between two parts. */
interface IPushed {
  /** Newtons that the second side receives. */
  readonly force: readonly number[];
  readonly place: readonly number[];

  /** Unit direction from the first side to the second. */
  readonly normal: readonly number[];
  readonly approach: readonly number[];
  readonly depth: number;
  readonly strikes: boolean;
}
