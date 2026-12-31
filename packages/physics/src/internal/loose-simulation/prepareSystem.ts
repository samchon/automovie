import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseSystem } from "./ILooseSystem";
import { bindSystemWorkspace } from "./bindSystemWorkspace";
import { leavesOf } from "./leavesOf";
import { prepareElimination } from "./prepareElimination";

/**
 * Lay out the unknowns: the place of each point of a cord that nothing leads, place and attitude of
 * each rigid body, the twist of each piece with an attitude, the pull of each piece, joint
 * and relation and the force of each hold that acts.
 *
 * @param acts Whether each hold acts.
 * @param couplings What pushes each other.
 * @param eliminate Orders the nodes, or gives an order that is known for the same ones.
 * @param separate Rigid bodies whose independent joint solutions supply their states.
 */
export function prepareSystem(
  { masses, strung, pieces, bends, curls, clamps, ties, holds, rigids: bodies, joints: hinges, poses, relations, mates, storage }: ILooseCase,
  acts: readonly boolean[],
  couplings: readonly ILooseCoupling[],
  eliminate: typeof prepareElimination = prepareElimination,
  separate?: ReadonlySet<number>,
): ILooseSystem {
  const led: Set<number> = new Set(ties.map(({ point }) => point));
  const sizes: number[] = [];
  const conditions: boolean[] = [];
  function add(size: number, condition: boolean): number {
    conditions.push(condition);
    return sizes.push(size) - 1;
  }
  const points: readonly number[] = Array.from(
    masses,
    (_, point) => (point >= strung || led.has(point) ? -1 : add(3, false)),
  );
  const rigids: readonly number[] = bodies.map((_, rigid) => separate?.has(rigid) ? -1 : add(6, false));
  const pulls: number[] = [];
  const shared: [number, number][] = [];
  function join(a: number, b: number): void {
    if (a >= 0 && b >= 0) shared.push([a, b]);
  }
  for (let piece: number = 0; 2 * piece < pieces.length; ++piece) {
    const [a, b]: [number, number] = [
      points[pieces[2 * piece]],
      points[pieces[2 * piece + 1]],
    ];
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
  const carried: ReadonlyMap<number, number> = new Map(
    clamps.map(({ piece, rigid }) => [piece, rigid]),
  );
  const twists: number[] = pulls.map(() => -1);
  for (const piece of new Set(curls.flatMap(({ pieces: own }) => own)))
    if (
    !carried.has(piece)
  )
    twists[piece] = add(1, false);
  for (const { points: ends, pieces: own } of curls) {
    const all: readonly number[] = [
      ...ends.map((point) => points[point]),
      ...own.map((piece) => twists[piece]),
      ...own.flatMap((piece) => ((carried.get(piece) ?? -1) < 0 ? [] : [rigids[carried.get(piece)!]])),
    ];
    for (const [at, node] of all.entries())
      for (
      const other of
      all.slice(at + 1)
    )
      join(node, other);
  }
  function nodesOf(end: ILooseEnd): readonly number[] {
    if (end.made) return leavesOf(end, true).flatMap(nodesOf);
    const { points: own, rigid, site } = end;
    if (rigid >= 0) return [rigids[rigid]];
    const all: readonly number[] = [...own, ...(site?.points ?? [])].map(
      (point) => points[point],
    );
    return [...new Set(site && site.root.rigid >= 0 ? [...all, rigids[site.root.rigid]] : all)].filter(
      (node) => node >= 0,
    );
  }
  const nodes: readonly number[] = holds.map((
    { a, b, over, directions, turns, rows },
    hold,
  ) => {
    if (!acts[hold]) return -1;
    const own: readonly number[] = [...new Set([a, ...(over ?? []), b].flatMap(nodesOf))];
    if (own.length === 0) return -1;
    // A taut way resists a movement across itself, which joins all of its places.
    if (over) joinAll(own);
    const node: number = add(directions.length / 3 + (turns ? 3 : 0) + rows.length, true);
    for (const one of own) join(one, node);
    return node;
  });
  const joints: readonly number[] = hinges.map(({ child, parent, off }) => {
    if (off || rigids[child] < 0) return -1;
    const node: number = add(HELD, true);
    join(rigids[child], node);
    if (parent < 0) return node;
    join(rigids[parent], node);
    join(rigids[child], rigids[parent]);
    return node;
  });
  /** Nodes of what the joints of some loose coordinates join. */
  function nodesAt(numbers: readonly number[]): readonly number[] {
    const own: readonly ILooseJoint[] = hinges.filter(({ first, freedoms }) =>
      numbers.some(
        (number) => number >= first && number < first + freedoms.length,
      ),
    );
    return [
      ...new Set(own.flatMap(({ child, parent }) => (parent < 0 ? [rigids[child]] : [rigids[child], rigids[parent]]))),
    ];
  }
  function joinAll(all: readonly number[]): void {
    for (const [at, one] of all.entries())
      for (
      const other of
      all.slice(at + 1)
    )
      join(one, other);
  }
  const bound: readonly number[] = relations.map(({ pose, coordinates }) => {
    const node: number = add(1, true);
    for (
      const one of
      nodesAt(coordinates.map((coordinate) => poses[pose].numbers[coordinate]))
    )
      join(one, node);
    return node;
  });
  for (const group of mates) joinAll(nodesAt(group));
  for (const { points: own, rigids: others } of couplings) {
    joinAll([
      ...own.map((point) => points[point]),
      ...others.map((rigid) => rigids[rigid]),
    ]);
  }
  // A flight may inspect the active nodes without needing a solve order.
  let elimination: ILooseSystem["elimination"] | undefined;
  return bindSystemWorkspace({
    get elimination() {
      elimination ??= eliminate(sizes, conditions, shared, storage);
      return elimination;
    },
    points,
    rigids,
    ...(separate ? { activeRigids: rigids.length - separate.size } : {}),
    joints,
    relations: bound,
    pulls,
    twists,
    holds: nodes,
  }, masses.length, storage);
}
