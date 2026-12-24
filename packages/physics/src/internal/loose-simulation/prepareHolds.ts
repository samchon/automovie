import { AutoMovieGeometryLooseSiteOperations as LooseSites } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { refuseInfluence } from "../influence/refuseInfluence";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { LOOSE } from "./LOOSE";
import { findLooseMover } from "./findLooseMover";

/** An end at which nothing is left. */
const LOST: ILooseEnd = { points: [], weights: [], mover: -1, rigid: -1, own: null, site: null, index: -1 };

/**
 * Prepare the holds of a request that have an end on something that is moved here.
 *
 * An end on points follows them through all cuts: it stays on the half that carries more of
 * it. A hold whose place was cut away holds nothing any more.
 *
 * @param movers What leads so far. The led ends are added.
 */
export function prepareHolds(
  props: AutoMoviePhysicsLooseSimulation.IProps,
  matters: readonly ILooseMatter[],
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): IAutoMovieStagingResult<readonly ILooseHold[]> {
  function readEnd(end: AutoMoviePhysicsLooseSimulation.IEnd, stands: boolean): ILooseEnd | null {
    if (end.type === "points") {
      const matter: ILooseMatter | undefined = matters.find(({ part }) => part.body === end.body && part.loose === end.part);
      if (!matter) return null;
      const { declared, mesh, first, index } = matter;
      const kept: ILooseEnd = { ...LOST, index };
      if (!stands && mesh.count === declared.rest.length / 3)
        return { ...kept, points: Array.from(end.points, (point) => first + point), weights: [...end.weights] };
      const [site] = LooseSites.followLooseSite(
        declared, Array.from(end.points, (point, k) => ({ index: point, weight: end.weights[k] })), [{ points: mesh.count, from: mesh, cells: mesh.cells }],
      );
      if (!site) return kept;
      if (stands) return { ...kept, points: Array.from(site.points, (point) => first + point), weights: [...site.weights], site };
      const own: readonly number[] = [...site.points.keys()].filter((k) => site.weights[k] !== 0);
      return { ...kept, points: own.map((k) => first + site.points[k]), weights: own.map((k) => site.weights[k]) };
    }
    const at: Float64Array = new Float64Array(FRAME);
    writeStillFrame(end.at, at, 0);
    const seat: ILooseSeat | null = seatOf(end.body, end.link);
    if (seat) {
      const own: Float64Array = new Float64Array(FRAME);
      carryFrame(seat.frame, 0, at, 0, own, 0);
      return { ...LOST, rigid: seat.rigid, own };
    }
    const mover: number = findLooseMover(props, movers, end);
    return mover < 0 ? null : { ...LOST, mover, own: at };
  }

  const holds: ILooseHold[] = [];
  for (const { statement, during, a, b, directions, turns, breaks } of props.holds) {
    // A hold between two led links, or inside of one body, is no matter of what is loose.
    const seats: readonly (ILooseSeat | null)[] = [a, b].map((end) => (end.type === "link" ? seatOf(end.body, end.link) : null));
    if (a.type === "link" && b.type === "link" && seats[0]?.rigid === seats[1]?.rigid) continue;
    // The axes of the directions are those of the second end, and a turn needs both.
    const [one, other] = [readEnd(a, turns), readEnd(b, turns || directions.length !== 9)];
    if (!one || !other)
      return refuseInfluence(LOOSE, "missing", statement, "two ends that are moved here or whose movement is given", `An end of relation ${statement} is neither a part of this request nor a link with a known movement.`, "Name the link among the led ones, or the part among the loose ones.");
    const lost: boolean = [one, other].some((end) => end.index >= 0 && end.points.length === 0);
    holds.push({ statement, a: one, b: other, directions, turns, breaks, during: lost ? { start: Infinity, end: Infinity } : during });
  }
  return { success: true, value: holds };
}
