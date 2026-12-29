import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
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

  function hold(member: number, length: number, boxes: IBoxes): void {
    if (length > lengths[member]!) return;
    if (length < lengths[member]!) holders[member]!.clear();
    lengths[member] = length;
    holders[member]!.add(boxes);
  }

  for (const { member, to, during } of joins)
    if (to.type === "leader" && lasts(member, { during }))
      hold(member, members[member]!.reach, widen(to.place, members[member]!.reach));

  while (true) {
    let length: number = Infinity;
    for (let member: number = 0; member < members.length; ++member) {
      if (rooms[member] === null && lengths[member]! < length)
        length = lengths[member]!;
    }
    if (length === Infinity) break;

    // A member without a reach of its own is as near as the one that holds it, and shares its boxes.
    const level: Set<number> = new Set();
    const open: number[] = [];
    for (let member: number = 0; member < members.length; ++member) {
      if (rooms[member] === null && lengths[member] === length) {
        level.add(member);
        open.push(member);
      }
    }
    while (open.length > 0) {
      const member: number = open.pop()!;
      const neighbors: readonly number[] = heldByMember[member]!;
      for (let i: number = 0; i < neighbors.length; ++i) {
        const other: number = neighbors[i]!;
        if (rooms[other] !== null || length + members[other]!.reach !== length)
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
      rooms[member] =
      meetBoxes([...holders[member]!]);
    for (const member of level) {
      const neighbors: readonly number[] = heldByMember[member]!;
      for (let i: number = 0; i < neighbors.length; ++i) {
        const other: number = neighbors[i]!;
        if (rooms[other] === null)
          hold(other, length + members[other]!.reach, widen(rooms[member]!, members[other]!.reach));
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
    boxes: boxes.map((value, at) => (at % 6 < 3
      ? value - reach
      : value + reach)),
  };
}
