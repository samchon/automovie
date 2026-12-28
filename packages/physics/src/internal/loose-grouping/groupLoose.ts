import { AutoMovieGeometryDisjointSetOperations as Sets } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IRoom } from "./IRoom";
import { canMeet } from "./canMeet";
import { listRooms } from "./listRooms";

/**
 * Divide the members by what each of them can meet or is held by using disjoint-set union.
 *
 * @reference Tarjan, Efficiency of a Good But Not Linear Set Union Algorithm,
 *   Journal of the ACM 22(2), 1975: disjoint-set connected components for grouping.
 */
export function groupLoose(
  { members, leaders, joins, together = [], contacts }: AutoMoviePhysicsLooseGrouping.IProps,
): IAutoMovieStagingResult<readonly AutoMoviePhysicsLooseGrouping.IGroup[], readonly AutoMoviePhysicsLooseGrouping.IGroup[]> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsLooseGrouping.group",
  );
  const held: readonly AutoMoviePhysicsLooseGrouping.IJoin[] = joins.filter(
    ({ member, to }, join) => {
      const other: number = to.type === "member" ? to.member : to.leader;
      if (members[member] && (to.type === "member" ? members : leaders)[other])
        return true;
      report.tell(
        "reference",
        [join, member, other],
        "two ends of a hold that are listed",
        `Hold ${join} names member ${member} and ${to.type} ${other}, of which one is not listed. It is left out.`,
        "Name numbers of the lists.",
      );
      return false;
    },
  );
  const rooms: readonly IRoom[] = listRooms(members, held);
  const links: [number, number][] = held.flatMap(
    ({ member, to }): [number, number][] => (to.type === "member"
      ? [[member, to.member]]
      : []),
  );
  for (const [set, own] of together.entries()) {
    const listed: readonly number[] = own.filter((member) => members[member]);
    if (listed.length < own.length)
      report.tell("reference", [set, ...own], "members that are listed", `Set ${set} of members that move each other names one that is not listed. It is left out of it.`, "Name numbers of the list.");
    for (const member of listed.slice(1)) links.push([listed[0], member]);
  }
  const memberEnvelopes: readonly (IRoomEnvelope | null)[] = rooms.map(
    computeRoomEnvelope,
  );
  for (let one: number = 0; one < members.length; ++one) {
    const envA: IRoomEnvelope | null = memberEnvelopes[one]!;
    const roomA: IRoom = rooms[one]!;
    for (let other: number = one + 1; other < members.length; ++other) {
      const roomB: IRoom = rooms[other]!;
      if (envelopesApart(roomA, envA, roomB, memberEnvelopes[other]!)) continue;
      if (canMeet(roomA, roomB, contacts)) links.push([one, other]);
    }
  }
  const labels: readonly number[] = Sets.labelDisjointSet(
    members.length,
    links,
  );
  const read: readonly IRoom[] = leaders.map(({ part, boxes }) => ({
    part,
    during: { start: -Infinity, end: Infinity },
    boxes,
    wide: 0,
  }));
  const leaderEnvelopes: readonly (IRoomEnvelope | null)[] = read.map(
    computeRoomEnvelope,
  );
  return answerWith([...new Set(labels)].map((label) => {
    const own: readonly number[] = [...members.keys()].filter((member) => labels[member] === label);
    return {
      members: own,
      leaders: [...leaders.keys()].filter((leader) => held.some((
        { member, to },
      ) => to.type === "leader" && to.leader === leader && labels[member] === label)
        || own.some((member) =>
          !envelopesApart(rooms[member]!, memberEnvelopes[member]!, read[leader]!, leaderEnvelopes[leader]!)
          && canMeet(rooms[member]!, read[leader]!, contacts))),
    };
  }), report.findings);
}

/** Union AABB of a room's boxes over its time coverage `[start, end]`. */
interface IRoomEnvelope {
  readonly coverStart: number;
  readonly coverEnd: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
}

function computeRoomEnvelope(room: IRoom): IRoomEnvelope | null {
  const { boxes } = room;
  if (!boxes || boxes.times.length < 2 || boxes.boxes.length < 6) return null;
  const coverStart: number = boxes.times[0]!;
  const coverEnd: number = boxes.times[boxes.times.length - 1]!;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  const data: Float64Array = boxes.boxes;
  for (let at: number = 0; at + 5 < data.length; at += 6) {
    const x0: number = data[at]!;
    const y0: number = data[at + 1]!;
    const z0: number = data[at + 2]!;
    const x1: number = data[at + 3]!;
    const y1: number = data[at + 4]!;
    const z1: number = data[at + 5]!;
    if (x0 < minX) minX = x0;
    if (y0 < minY) minY = y0;
    if (z0 < minZ) minZ = z0;
    if (x1 > maxX) maxX = x1;
    if (y1 > maxY) maxY = y1;
    if (z1 > maxZ) maxZ = z1;
  }
  return { coverStart, coverEnd, minX, minY, minZ, maxX, maxY, maxZ };
}

/** True only when both rooms are guaranteed disjoint over their entire shared time interval. */
function envelopesApart(
  one: IRoom,
  envA: IRoomEnvelope | null,
  other: IRoom,
  envB: IRoomEnvelope | null,
): boolean {
  const start: number = Math.max(one.during.start, other.during.start);
  const end: number = Math.min(one.during.end, other.during.end);
  if (start > end) return true;
  if (envA === null || envB === null) return false;
  // Only reject when both box sequences cover the full shared interval (no uncovered `null` window).
  if (
    envA.coverStart > start || envA.coverEnd < end ||
    envB.coverStart > start || envB.coverEnd < end
  )
    return false;
  const wide: number = one.wide + other.wide;
  return (
    envA.minX - wide > envB.maxX || envB.minX - wide > envA.maxX ||
    envA.minY - wide > envB.maxY || envB.minY - wide > envA.maxY ||
    envA.minZ - wide > envB.maxZ || envB.minZ - wide > envA.maxZ
  );
}
