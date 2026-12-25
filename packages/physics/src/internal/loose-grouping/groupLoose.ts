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
  for (let one: number = 0; one < members.length; ++one)
    for (let other: number = one + 1; other < members.length; ++other)
      if (canMeet(rooms[one], rooms[other], contacts)) links.push([one, other]);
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
  return answerWith([...new Set(labels)].map((label) => {
    const own: readonly number[] = [...members.keys()].filter((member) => labels[member] === label);
    return {
      members: own,
      leaders: [...leaders.keys()].filter((leader) => held.some((
        { member, to },
      ) => to.type === "leader" && to.leader === leader && labels[member] === label)
        || own.some((member) => canMeet(rooms[member], read[leader], contacts))),
    };
  }), report.findings);
}
