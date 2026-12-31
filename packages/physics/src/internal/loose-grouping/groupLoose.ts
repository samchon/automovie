import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ISweptBoundedItem } from "../spatial-search/ISweptBoundedItem";
import { sweepBipartiteBoundedPairs } from "../spatial-search/sweepBipartiteBoundedPairs";
import { sweepBoundedPairs } from "../spatial-search/sweepBoundedPairs";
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
  // Index contacts once by referenced body so pairwise checks scan only relevant rules.
  const contactsByBody: Map<number, AutoMoviePhysicsLooseSimulation.IContact[]> = new Map();
  const addContactBody = (
    body: number,
    contact: AutoMoviePhysicsLooseSimulation.IContact,
  ): void => {
    let list: AutoMoviePhysicsLooseSimulation.IContact[] | undefined = contactsByBody.get(body);
    if (list === undefined) {
      list = [contact];
      contactsByBody.set(body, list);
    } else if (list[list.length - 1] !== contact) {
      list.push(contact);
    }
  };
  for (let i: number = 0; i < contacts.length; ++i) {
    const contact: AutoMoviePhysicsLooseSimulation.IContact = contacts[i]!;
    for (let j: number = 0; j < contact.a.length; ++j)
      addContactBody(contact.a[j]!.body, contact);
    for (let j: number = 0; j < contact.b.length; ++j)
      addContactBody(contact.b[j]!.body, contact);
  }
  const relevantContacts = (
    bodyA: number,
    bodyB: number,
  ): readonly AutoMoviePhysicsLooseSimulation.IContact[] => {
    const listA: readonly AutoMoviePhysicsLooseSimulation.IContact[] | undefined =
      contactsByBody.get(bodyA);
    if (listA === undefined) return EMPTY_CONTACTS;
    const listB: readonly AutoMoviePhysicsLooseSimulation.IContact[] | undefined =
      contactsByBody.get(bodyB);
    if (listB === undefined) return EMPTY_CONTACTS;
    return listA.length <= listB.length ? listA : listB;
  };

  const memberEnvelopes: readonly (IRoomEnvelope | null)[] = rooms.map(
    computeRoomEnvelope,
  );
  // Uncovered seconds are unbounded. Sweep a room only when its boxes
  // cover its entire active interval, retaining touching endpoints.
  const moving: ISweptRoom[] = [];
  let earliest = Infinity;
  let latest = -Infinity;
  for (const [index, { during }] of rooms.entries()) {
    earliest = Math.min(earliest, during.start);
    latest = Math.max(latest, during.end);
    enter(moving, index, memberEnvelopes[index]!, during.start, during.end);
  }
  sweepBoundedPairs(moving, (a, b, separated) => {
    if (separated) return true;
    const one = Math.min(a.index, b.index);
    const other = Math.max(a.index, b.index);
    const roomA = rooms[one]!;
    const roomB = rooms[other]!;
    if (!envelopesApart(roomA, memberEnvelopes[one]!, roomB, memberEnvelopes[other]!) &&
      canMeet(roomA, roomB, relevantContacts(roomA.part.body, roomB.part.body)))
      links.push([one, other]);
    return true;
  });
  const labels: readonly number[] = AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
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
  // Group members by disjoint-set label and index held leaders in one linear pass each.
  const membersByLabel: Map<number, number[]> = new Map();
  for (let member: number = 0; member < members.length; ++member) {
    const label: number = labels[member]!;
    let group: number[] | undefined = membersByLabel.get(label);
    if (group === undefined) {
      group = [member];
      membersByLabel.set(label, group);
    } else {
      group.push(member);
    }
  }
  const heldLeadersByLabel: Map<number, Set<number>> = new Map();
  for (let i: number = 0; i < held.length; ++i) {
    const { member, to } = held[i]!;
    if (to.type !== "leader") continue;
    const label: number = labels[member]!;
    let set: Set<number> | undefined = heldLeadersByLabel.get(label);
    if (set === undefined) {
      set = new Set();
      heldLeadersByLabel.set(label, set);
    }
    set.add(to.leader);
  }
  function testLeader(member: number, leader: number): void {
    const label = labels[member]!;
    const known = heldLeadersByLabel.get(label);
    if (known?.has(leader)) return;
    const room = rooms[member]!;
    const other = read[leader]!;
    if (envelopesApart(room, memberEnvelopes[member]!, other, leaderEnvelopes[leader]!)) return;
    if (!canMeet(room, other, relevantContacts(room.part.body, other.part.body))) return;
    if (known) known.add(leader);
    else heldLeadersByLabel.set(label, new Set([leader]));
  }
  if (leaders.length > 0 && moving.length > 0) {
    const fixed: ISweptRoom[] = [];
    for (let i = 0; i < leaders.length; ++i)
      enter(fixed, i, leaderEnvelopes[i]!, earliest, latest);
    sweepBipartiteBoundedPairs(moving, fixed, (member, leader, separated) => {
      if (!separated) testLeader(member.index, leader.index);
      return true;
    });
  }
  const groups: AutoMoviePhysicsLooseGrouping.IGroup[] = [];
  for (const [label, own] of membersByLabel) {
    const leadersOfGroup = heldLeadersByLabel.get(label);
    groups.push({ members: own, leaders: leadersOfGroup ? [...leadersOfGroup].sort((a, b) => a - b) : [] });
  }
  return answerWith(groups, report.findings);
}

const EMPTY_CONTACTS: readonly AutoMoviePhysicsLooseSimulation.IContact[] = [];

interface ISweptRoom extends ISweptBoundedItem {
  readonly index: number;
}

/** Holds are indexed even when a leader has no solids to enter in the sweep. */
function enter(
  items: ISweptRoom[],
  index: number,
  envelope: IRoomEnvelope | null,
  start: number,
  end: number,
): void {
  const covered = envelope && envelope.coverStart <= start && envelope.coverEnd >= end;
  if (covered && envelope.minX === Infinity && envelope.maxX === -Infinity) return;
  items.push({
    key: String(index), index, margin: 0,
    bounds: covered ? {
      min: { x: envelope.minX, y: envelope.minY, z: envelope.minZ },
      max: { x: envelope.maxX, y: envelope.maxY, z: envelope.maxZ },
    } : {
      min: { x: -Infinity, y: -Infinity, z: -Infinity },
      max: { x: Infinity, y: Infinity, z: Infinity },
    },
  });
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
  if (!boxes || boxes.times.length < 2 || boxes.boxes.length < 6 * (boxes.times.length - 1)) return null;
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
  // A covered empty room excludes the pair even if the other side is unknown.
  if (
    (envA && envA.coverStart <= start && envA.coverEnd >= end && envA.minX > envA.maxX) ||
    (envB && envB.coverStart <= start && envB.coverEnd >= end && envB.minX > envB.maxX)
  ) return true;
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
