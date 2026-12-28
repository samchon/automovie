import type { ILooseCase } from "./ILooseCase";
import type { ILooseFoot } from "./ILooseFoot";
import type { ILooseLap } from "./ILooseLap";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { findCross } from "./findCross";
import { leavesOf } from "./leavesOf";
import { listNearLaps } from "./listNearLaps";
import { namePart } from "./namePart";
import { nearOf } from "./nearOf";
import { readFoot } from "./readFoot";

/**
 * Bring what is kept of cords that touch in line with what holds from a known second on.
 *
 * Cords that a hold joins lie in each other there, so they do not push each other until they were once
 * apart. The same goes for two that passed until now and overlap, and for all pieces beside these as far as the
 * overlap goes.
 *
 * @param begins Whether the request begins here without a state before. An overlap then stays and pushes
 *   nothing, because a push would throw both apart, and one of more than the tolerance is told. In a
 *   measured layer the overlap bears the load, so it pushes from the begin, down to the depth that no
 *   force passes.
 */
export function turnLaps(
  one: ILooseCase,
  { weave, system }: Pick<ILooseSpan, "weave" | "system">,
  state: ILooseState,
  second: number,
  begins: boolean,
  freshMatters?: ReadonlySet<number>,
): readonly ILooseLap[] {
  const { cords, holds, masses, pieces, distance, report } = one;
  const { around, befores, behinds } = weave.chains;
  const count: number = pieces.length / 2;
  const { places } = state;
  const near: readonly ILooseLapPair[] = listNearLaps(one, weave, state, 0);
  const loosed: Set<number> = new Set();
  function keyOf(a: number, b: number): number {
    return Math.min(a, b) * count + Math.max(a, b);
  }
  function loose(a: number, b: number): void {
    if (findCross(one, weave, a, b)) loosed.add(keyOf(a, b));
  }
  for (const [hold, { a, b, over }] of holds.entries()) {
    if (system.holds[hold] < 0 || over) continue;
    const [firsts, others]: readonly (readonly number[])[] = [a, b].map((end) =>
      leavesOf(end, true).flatMap(({ points }) => points),
    );
    for (const first of firsts)
      for (const other of others)
      for (
      const own of
      around[first]
    )
      for (
      const piece of
      around[other]
    )
      loose(own, piece);
  }
  for (const { a, b, mark } of state.laps) {
    const own: number = a < masses.length ? around[a][0] : a - masses.length;
    const sticks: boolean = findCross(one, weave, own, b)?.rule.kind ===
      "sticks";
    if (mark === 2 || (mark === 3 &&
      !sticks))
      for (
      const piece of
      a < masses.length ? around[a] : [own]
    )
      loose(piece, b);
  }

  /** Two pieces that lie in each other. Cache `readFoot` from this pass for reuse below. */
  const pieceFeet: Map<number, ILooseFoot> = new Map();
  const over: ILooseLapPair[] = [];
  for (let i: number = 0; i < near.length; ++i) {
    const pair: ILooseLapPair = near[i]!;
    if (pair.a < masses.length) continue;
    const foot: ILooseFoot = readFoot(one, pair.a, pair.b, places);
    pieceFeet.set((pair.a - masses.length) * count + pair.b, foot);
    if (foot.length < pair.cross.near) over.push(pair);
  }
  // Index overlapping piece pairs by each incident piece so spreading visits each pair at most once.
  const overByPiece: Map<number, number[]> = new Map();
  for (let index: number = 0; index < over.length; ++index) {
    const pair: ILooseLapPair = over[index]!;
    const a: number = pair.a - masses.length;
    const b: number = pair.b;
    let listA: number[] | undefined = overByPiece.get(a);
    if (!listA) {
      listA = [];
      overByPiece.set(a, listA);
    }
    listA.push(index);
    if (b !== a) {
      let listB: number[] | undefined = overByPiece.get(b);
      if (!listB) {
        listB = [];
        overByPiece.set(b, listB);
      }
      listB.push(index);
    }
  }
  const overVisited: Uint8Array = new Uint8Array(over.length);
  const queue: number[] = [];
  /** Enqueue any overlapping pair whose pieces share or adjoin `(p, q)`. */
  function enqueueFrom(p: number, q: number): void {
    const pa: readonly number[] = [p, befores[p]!, behinds[p]!];
    const qb: readonly number[] = [q, befores[q]!, behinds[q]!];
    for (const own of pa) {
      if (own < 0) continue;
      const incident: readonly number[] | undefined = overByPiece.get(own);
      if (!incident) continue;
      for (const index of incident) {
        if (overVisited[index]) continue;
        const pair: ILooseLapPair = over[index]!;
        const x: number = pair.a - masses.length;
        const y: number = pair.b;
        const other: number = x === own ? y : x;
        if (other === qb[0] || other === qb[1] || other === qb[2]) {
          overVisited[index] = 1;
          queue.push(index);
        }
      }
    }
    if (q !== p) {
      for (const own of qb) {
        if (own < 0) continue;
        const incident: readonly number[] | undefined = overByPiece.get(own);
        if (!incident) continue;
        for (const index of incident) {
          if (overVisited[index]) continue;
          const pair: ILooseLapPair = over[index]!;
          const x: number = pair.a - masses.length;
          const y: number = pair.b;
          const other: number = x === own ? y : x;
          if (other === pa[0] || other === pa[1] || other === pa[2]) {
            overVisited[index] = 1;
            queue.push(index);
          }
        }
      }
    }
  }
  /** What was not let go touches at once, and what lies beside it and overlaps was let go too. */
  function spread(): void {
    for (const key of loosed) {
      const p: number = Math.floor(key / count);
      const q: number = key - p * count;
      enqueueFrom(p, q);
    }
    for (let head: number = 0; head < queue.length; ++head) {
      const pair: ILooseLapPair = over[queue[head]!]!;
      const x: number = pair.a - masses.length;
      const y: number = pair.b;
      const key: number = keyOf(x, y);
      if (!loosed.has(key)) loosed.add(key);
      enqueueFrom(x, y);
    }
    queue.length = 0;
  }
  spread();
  const laps: ILooseLap[] = [];
  const deep: Map<string, { readonly depth: number; readonly sticks: boolean }> = new Map();
  const depths: Map<number, number> = new Map();
  for (const { a, b, cross, last } of near) {
    const { kind, layers } = cross.rule;
    if (kind === "passes") continue;
    const own: number = a - masses.length;
    const foot: ILooseFoot = own >= 0
      ? (pieceFeet.get(own * count + b) ?? readFoot(one, a, b, places))
      : readFoot(one, a, b, places);
    const depth: number = nearOf(one, cross, a) - foot.length;
    if (own < 0) {
      for (const piece of around[a])
        depths.set(keyOf(piece, b), Math.max(depths.get(keyOf(piece, b)) ?? 0, depth));
      if (around[a].some((piece) => loosed.has(keyOf(piece, b)))) continue;
    } else if (loosed.has(keyOf(own, b))) continue;
    // What already touches goes on, as long as both still do the same.
    if (
      last &&
      (last.mark === 3 ? kind === "sticks" : last.mark === 0 || kind === "meets")
    ) {
      if (last.a === a && last.b === b) laps.push(last);
      continue;
    }
    // The ends of a piece stand before it in the list, so their depths are known.
    const more: number = own < 0
      ? depth
      : depth - (depths.get(keyOf(own, b)) ?? 0);
    if (more <= 0) continue;
    const most: number = layers.reduce(
      (sum, { pressed: { greatest } }) => sum + greatest,
      distance,
    );
    const lapBegins: boolean = begins ||
      (freshMatters !== undefined &&
        (freshMatters.has(cross.first) ||
        freshMatters.has(cross.second)));
    if (!lapBegins) {
      if (depth <= distance) continue;
      for (const piece of own < 0 ? around[a] : [own]) loose(piece, b);
      continue;
    }
    const names: string = cross.first === cross.second
      ? `${namePart(cords[cross.first].part)} and itself`
      : `${namePart(cords[cross.first].part)} and ${namePart(cords[cross.second].part)}`;
    if (depth > most && depth > (deep.get(names)?.depth ??
      0))
      deep.set(names, { depth, sticks: kind === "sticks" });
    if (kind === "sticks")
      laps.push({ a, b, mark: 3, anchor: foot.way, feet: foot.feet, sunk: 0 });
    else if (layers.length === 0 || depth > most)
      laps.push({ a, b, mark: 0, anchor: [0, 0, 0], feet: [0, 0], sunk: more });
  }
  spread();
  for (const [names, { depth, sticks }] of deep)
    report.tell("conflict", [second, depth], "cords that are apart at the begin", `${names} overlap by ${depth} metres at second ${second}. ${sticks ? "They begin so, and stick to each other where they are" : "They begin so. This overlap pushes nothing, and only what goes deeper is pushed back"}.`, "Lay them apart, or state that they pass each other.");
  return [
    ...laps.filter(({ a, b }) => !(a < masses.length ? around[a] : [a - masses.length]).some((
      piece,
    ) => loosed.has(keyOf(piece, b)))),
    ...over.flatMap(({ a, b }): ILooseLap[] => (loosed.has(keyOf(a - masses.length, b)) ? [{ a, b, mark: 2, anchor: [0, 0, 0], feet: [0, 0], sunk: 0 }] : [])),
  ];
}
