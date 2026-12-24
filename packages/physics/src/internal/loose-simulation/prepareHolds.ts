import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCarrier } from "./ILooseCarrier";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseRow } from "./ILooseRow";
import type { ILooseSeat } from "./ILooseSeat";
import { HELD } from "./HELD";
import { findCarrier } from "./findCarrier";
import { followPoints } from "./followPoints";

/** All three directions of a hold. */
const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/** An end of which nothing is known yet. */
const NONE: ILooseEnd = { points: [], weights: [], mover: -1, rigid: -1, shift: -1, own: null, index: -1 };

/**
 * Prepare the holds of a request that have an end on something that is moved here.
 *
 * An end on a part that is only carried is a place on the root of its body. An end on points of a
 * cord tells no axes, so where a hold asks for them the points are held in all directions.
 *
 * @param movers What leads so far. The led ends are added.
 */
export function prepareHolds(
  report: IFindingReport,
  props: AutoMoviePhysicsLooseSimulation.IProps,
  { matters, carried }: { readonly matters: readonly ILooseMatter[]; readonly carried: readonly ILooseMatter[] },
  movers: ILooseMover[],
  seatOf: (body: number, link: number) => ILooseSeat | null,
): readonly ILooseHold[] {
  function place(body: number, link: number, at: Float64Array): { readonly end: ILooseEnd; readonly known: boolean } {
    const { mover, rigid, shift, frame, known }: ILooseCarrier = findCarrier(props, movers, seatOf, body, link);
    const own: Float64Array = new Float64Array(FRAME);
    carryFrame(frame, 0, at, 0, own, 0);
    return { end: { ...NONE, mover, rigid, shift, own }, known };
  }
  function readEnd(end: AutoMoviePhysicsLooseSimulation.IEnd): ILooseEnd | null {
    const at: Float64Array = new Float64Array(FRAME);
    if (end.type === "link") {
      writeStillFrame(end.at, at, 0);
      const { end: own, known } = place(end.body, end.link, at);
      return known ? own : null;
    }
    const matter: ILooseMatter | undefined = [...matters, ...carried].find(({ part }) => part.body === end.body && part.loose === end.part);
    if (!matter || end.points.some((point) => point >= matter.declared.rest.length / 3)) return null;
    if (matters.includes(matter)) {
      const own = followPoints(matter, [...end.points], [...end.weights]);
      return own && { ...NONE, index: matter.index, points: own.points.map((point) => matter.first + point), weights: own.weights };
    }
    const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => end.points.reduce((sum, point, k) => sum + end.weights[k] * matter.rest[3 * point + axis], 0));
    writeStillFrame({ position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, at, 0);
    return place(end.body, 0, at).end;
  }

  const holds: ILooseHold[] = [];
  for (const { statement, during, a, b, directions, turns, rows = [], breaks } of props.holds) {
    // A hold between two led links, or inside of one body, is no matter of what is loose.
    const seats: readonly (ILooseSeat | null)[] = [a, b].map((end) => (end.type === "link" ? seatOf(end.body, end.link) : null));
    if (a.type === "link" && b.type === "link" && seats[0]?.rigid === seats[1]?.rigid) continue;
    const [one, other]: readonly (ILooseEnd | null)[] = [readEnd(a), readEnd(b)];
    if (!one || !other) {
      report.tell("reference", statement, "two ends that are moved here or whose movement is given", `An end of relation ${statement} is neither on a part of this request nor on a link with a known movement. Nothing is held.`, "Name the link among the led ones, or the part among the loose ones.", [statement]);
      continue;
    }
    if (one.points.length === 0 && other.points.length === 0 && one.rigid === other.rigid) continue;
    // The axes of the directions are those of the second end, and a turn needs both.
    // @todo Read the attitude of a place on a cord, and hold it.
    const [framed, bare]: [boolean, boolean] = [one.points.length === 0 && other.points.length === 0, other.points.length > 0];
    const asked: readonly ILooseRow[] = rows.filter(({ least, most }) => least !== null || most !== null);
    const turned: boolean = !framed && (turns || asked.some(({ axis }) => axis > 2));
    const placed: boolean = bare && ((directions.length > 0 && directions.length < 9) || asked.some(({ axis }) => axis < 3));
    if (turned)
      report.tell("uncalculated", [statement, 3], "a hold of the place of points alone", `Relation ${statement} holds the attitude of a place on a loose part, which is not read here yet. That attitude is free.`, "Hold the place alone.", [statement]);
    if (placed)
      report.tell("uncalculated", [statement, 0], "a hold of points in all directions", `Relation ${statement} is stated in the axes of a place on a loose part, which are not read here yet. The points are held in all directions.`, "Hold all three directions of the points.", [statement]);
    const able: readonly ILooseRow[] = asked.filter(({ axis }) => (axis < 3 ? !bare : framed));
    // Two conditions on one number have no single answer, and three directions leave no fourth.
    const ways: number = directions.length / 3;
    const kept: readonly ILooseRow[] = able.filter(({ axis }, at) =>
      (axis > 2 ? !turns : ways + able.slice(0, at).filter((row) => row.axis < 3).length < HELD / 2) && able.findIndex((row) => row.axis === axis) === at);
    if (kept.length < able.length)
      report.tell("conflict", statement, "one condition for each number between both ends", `Relation ${statement} states ${able.length - kept.length} conditions more than there are free numbers between its ends. The first ones count.`, "State each direction once.", [statement]);
    const hold: ILooseHold = { statement, a: one, b: other, directions: placed ? EVERY : directions, turns: turns && framed, rows: kept, breaks, during };
    if (hold.directions.length > 0 || hold.turns || kept.length > 0) holds.push(hold);
  }
  return holds;
}
