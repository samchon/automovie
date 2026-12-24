import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseSystem } from "./ILooseSystem";
import { prepareElimination } from "./prepareElimination";

/**
 * Lay out the unknowns: the place of each point that nothing leads, place and attitude of
 * each rigid body, the pull of each piece and joint and the force of each hold that acts.
 *
 * @param acts Whether each hold acts.
 * @param couplings What pushes each other.
 */
export function prepareSystem(
  { masses, pieces, bends, ties, holds, rigids: bodies, joints: hinges }: ILooseCase,
  acts: readonly boolean[],
  couplings: readonly ILooseCoupling[],
): ILooseSystem {
  const led: Set<number> = new Set(ties.map(({ point }) => point));
  const sizes: number[] = [];
  const conditions: boolean[] = [];
  function add(size: number, condition: boolean): number {
    conditions.push(condition);
    return sizes.push(size) - 1;
  }
  const points: readonly number[] = Array.from(masses, (_, point) => (led.has(point) ? -1 : add(3, false)));
  const rigids: readonly number[] = bodies.map(() => add(6, false));
  const pulls: number[] = [];
  const shared: [number, number][] = [];
  function join(a: number, b: number): void {
    if (a >= 0 && b >= 0) shared.push([a, b]);
  }
  for (let piece: number = 0; 2 * piece < pieces.length; ++piece) {
    const [a, b]: [number, number] = [points[pieces[2 * piece]], points[pieces[2 * piece + 1]]];
    const node: number = a < 0 && b < 0 ? -1 : add(1, true);
    pulls.push(node);
    join(a, b);
    join(a, node);
    join(b, node);
  }
  for (const [a, b, c] of bends) {
    join(points[a], points[b]);
    join(points[b], points[c]);
    join(points[a], points[c]);
  }
  function nodesOf({ points: own, rigid }: ILooseEnd): readonly number[] {
    return rigid >= 0 ? [rigids[rigid]] : own.map((point) => points[point]).filter((node) => node >= 0);
  }
  const nodes: readonly number[] = holds.map(({ a, b, directions, turns }, hold) => {
    if (!acts[hold]) return -1;
    const own: readonly number[] = [...nodesOf(a), ...nodesOf(b)];
    if (own.length === 0) return -1;
    const node: number = add(directions.length / 3 + (turns ? 3 : 0), true);
    for (const one of own) join(one, node);
    return node;
  });
  const joints: readonly number[] = hinges.map(({ child, parent }) => {
    const node: number = add(HELD, true);
    join(rigids[child], node);
    if (parent < 0) return node;
    join(rigids[parent], node);
    join(rigids[child], rigids[parent]);
    return node;
  });
  for (const { points: own, rigids: others } of couplings) {
    const all: readonly number[] = [...own.map((point) => points[point]), ...others.map((rigid) => rigids[rigid])];
    for (const [at, one] of all.entries()) for (const other of all.slice(at + 1)) join(one, other);
  }
  const elimination = prepareElimination(sizes, conditions, shared);
  return {
    elimination, points, rigids, joints, pulls, holds: nodes,
    values: new Float64Array(elimination.numbers), right: new Float64Array(elimination.unknowns), forces: new Float64Array(3 * masses.length),
  };
}
