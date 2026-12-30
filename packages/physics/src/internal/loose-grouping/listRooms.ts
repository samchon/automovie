import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { IRoom } from "./IRoom";
import { meetBoxes } from "./meetBoxes";

/**
 * Tell for each member where it can be.
 *
 * Only a hold that lasts as long as the member is loose bounds it. Over members in between the
 * lengths add up, and the shortest chain counts by Dijkstra's method. Where several chains are
 * equally short, all of them hold, so their boxes are gathered until no shorter one is left and
 * are then met at once. Neither the order of the holds nor that of the members counts.
 *
 * @reference Dijkstra, A note on two problems in connexion with graphs,
 *   Numerische Mathematik 1, 1959: shortest-path relaxation for non-negative edge reaches.
 */
export function listRooms(
  members: readonly AutoMoviePhysicsLooseGrouping.IMember[],
  joins: readonly AutoMoviePhysicsLooseGrouping.IJoin[],
): readonly IRoom[] {
  type IBoxes = AutoMoviePhysicsLooseGrouping.IBoxes;
  /** The length of the shortest chain to each member, and the boxes to which such chains hold it. */
  const lengths: number[] = members.map(() => Infinity);
  const holders: Set<IBoxes>[] = members.map(() => new Set());
  const rooms: (IBoxes | null)[] = members.map(() => null);

  function lasts(
    member: number,
    { during }: Pick<AutoMoviePhysicsLooseGrouping.IJoin, "during">,
  ): boolean {
    return during.start <= members[member]!.during.start &&
      during.end >= members[member]!.during.end;
  }

  // Pre-index member-to-member holds once so Dijkstra pops never rescan all joins.
  const heldByMember: number[][] = Array.from({ length: members.length }, () => []);
  for (let i: number = 0; i < joins.length; ++i) {
    const join: AutoMoviePhysicsLooseGrouping.IJoin = joins[i]!;
    if (join.to.type !== "member") continue;
    const a: number = join.member;
    const b: number = join.to.member;
    if (lasts(b, join) && lasts(b, members[a]!)) heldByMember[a]!.push(b);
    if (lasts(a, join) && lasts(a, members[b]!)) heldByMember[b]!.push(a);
  }

  // Order ties by member number, as in the original scan. Stale heap entries are
  // ignored after a shorter path or a zero-reach component has settled a member.
  type Entry = { member: number; length: number };
  const heap: Entry[] = [];
  function earlier(a: Entry, b: Entry): boolean {
    return a.length < b.length || (a.length === b.length && a.member < b.member);
  }
  function enqueue(entry: Entry): void {
    let i = heap.length;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!earlier(entry, heap[parent]!)) break;
      heap[i] = heap[parent]!;
      i = parent;
    }
    heap[i] = entry;
  }
  function pop(): Entry {
    const first = heap[0]!;
    const last = heap.pop()!;
    if (heap.length > 0) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && earlier(heap[child + 1]!, heap[child]!)) ++child;
        if (!earlier(heap[child]!, last)) break;
        heap[i] = heap[child]!;
        i = child;
      }
      heap[i] = last;
    }
    return first;
  }
  function hold(member: number, length: number, boxes: IBoxes, reach: number = 0): void {
    if (length > lengths[member]!) return;
    if (length < lengths[member]! || holders[member]!.size === 0) {
      holders[member]!.clear();
      enqueue({ member, length });
    }
    lengths[member] = length;
    holders[member]!.add(reach === 0 ? boxes : widen(boxes, reach));
  }

  for (const { member, to, during } of joins)
    if (to.type === "leader" && lasts(member, { during }))
      hold(member, members[member]!.reach, to.place, members[member]!.reach);

  while (heap.length > 0) {
    const length = heap[0]!.length;
    // Settle all equally short paths together before propagating positive reaches.
    const level: Set<number> = new Set();
    const open: number[] = [];
    while (heap.length > 0 && heap[0]!.length === length) {
      const { member } = pop();
      if (rooms[member] !== null || lengths[member] !== length) continue;
      level.add(member);
      open.push(member);
    }
    while (open.length > 0) {
      const member: number = open.pop()!;
      const neighbors: readonly number[] = heldByMember[member]!;
      for (let i: number = 0; i < neighbors.length; ++i) {
        const other: number = neighbors[i]!;
        if (rooms[other] !== null || members[other]!.reach !== 0)
          continue;
        const before: number = lengths[other] === length
          ? holders[other]!.size
          : 0;
        for (const boxes of holders[member]!) hold(other, length, boxes);
        if (holders[other]!.size === before) continue;
        level.add(other);
        open.push(other);
      }
    }

    for (const member of level)
      rooms[member] = meetBoxes([...holders[member]!]);
    for (const member of level) {
      const neighbors: readonly number[] = heldByMember[member]!;
      for (let i: number = 0; i < neighbors.length; ++i) {
        const other: number = neighbors[i]!;
        if (rooms[other] === null)
          hold(other, upperSum(length, members[other]!.reach), rooms[member]!, members[other]!.reach);
      }
    }
  }

  return members.map(
    ({ part, during }, index): IRoom => ({
      part,
      during,
      boxes: rooms[index]!,
      wide: 0,
    }),
  );
}

/** Widen each box by a reach to all sides. */
function widen(
  { times, boxes }: AutoMoviePhysicsLooseGrouping.IBoxes,
  reach: number,
): AutoMoviePhysicsLooseGrouping.IBoxes {
  return {
    times,
    boxes: boxes.map((value, at) => {
      // An empty stretch remains empty even for unlimited reach.
      if (at % 6 < 3) return value === Infinity ? value : lowerSum(value, -reach);
      return value === -Infinity ? value : upperSum(value, reach);
    }),
  };
}
