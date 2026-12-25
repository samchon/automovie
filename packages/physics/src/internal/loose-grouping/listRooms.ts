import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import type { IRoom } from "./IRoom";

/**
 * Tell for each member where it can be.
 *
 * Only a hold that lasts as long as the member is loose bounds it. Over members in between the
 * lengths add up, and the shortest chain counts. The nearest open member is always taken next, so
 * what it reaches has its shortest chain already.
 */
export function listRooms(
  members: readonly AutoMoviePhysicsLooseGrouping.IMember[],
  joins: readonly AutoMoviePhysicsLooseGrouping.IJoin[],
): readonly IRoom[] {
  const rooms: IRoom[] = members.map(({ part, during }) => ({
    part,
    during,
    boxes: null,
    wide: Infinity,
  }));
  function lasts(
    member: number,
    { during }: AutoMoviePhysicsLooseGrouping.IJoin,
  ): boolean {
    return during.start <= members[member].during.start &&
      during.end >= members[member].during.end;
  }
  function bound(
    member: number,
    boxes: AutoMoviePhysicsLooseGrouping.IBoxes,
    from: number,
  ): void {
    const wide: number = from + members[member].reach;
    if (wide < rooms[member].wide)
      rooms[member] = { ...rooms[member], boxes, wide };
  }
  for (const join of joins)
    if (
    join.to.type === "leader" &&
    lasts(join.member, join)
  )
    bound(join.member, join.to.place, 0);
  const open: Set<number> = new Set(members.keys());
  while (open.size > 0) {
    const next: number = [...open].reduce(
      (least, member) => (rooms[member].wide < rooms[least].wide
        ? member
        : least),
    );
    open.delete(next);
    const { boxes, wide } = rooms[next];
    if (!boxes) break;
    for (const join of joins) {
      if (
        join.to.type !== "member" ||
        (join.member !== next &&
        join.to.member !== next)
      )
        continue;
      const other: number = join.member === next ? join.to.member : join.member;
      // The chain holds the other one only while its own part of it is loose and bounded.
      if (
        open.has(other) &&
        lasts(other, join) &&
        lasts(other, { ...join, during: members[next].during })
      )
        bound(other, boxes, wide);
    }
  }
  return rooms;
}
