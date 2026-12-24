import { AutoMovieGeometryLooseSiteOperations, AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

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

/** The place of the points itself, in the axes of the part. */
const HERE: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** An end of which nothing is known yet. */
const NONE: ILooseEnd = { points: [], weights: [], mover: -1, rigid: -1, shift: -1, own: null, index: -1 };

/**
 * Prepare the holds of a request that have an end on something that is moved here.
 *
 * An end on a part that is only carried is a place on the root of its body. An end on points has the axes that
 * the matter around them tells, and those are read only where a hold asks for them. The points of a cord do
 * not tell how it is twisted. So where no rigid body is held to it, its turn about its own line stays free.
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
  /** @param framed Whether the hold asks for the axes of this end. */
  function readEnd(statement: number, end: AutoMoviePhysicsLooseSimulation.IEnd, framed: boolean): ILooseEnd | null {
    const at: Float64Array = new Float64Array(FRAME);
    if (end.type === "link") {
      writeStillFrame(end.at, at, 0);
      const { end: own, known } = place(end.body, end.link, at);
      return known ? own : null;
    }
    const matter: ILooseMatter | undefined = [...matters, ...carried].find(({ part }) => part.body === end.body && part.loose === end.part);
    if (!matter || end.points.some((point) => point >= matter.declared.rest.length / 3)) return null;
    const { position, rotation } = end.at ?? HERE;
    if (!matters.includes(matter)) {
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => end.points.reduce((sum, point, k) => sum + end.weights[k] * matter.rest[3 * point + axis], 0));
      writeStillFrame({ position: { x: x + position.x, y: y + position.y, z: z + position.z }, rotation }, at, 0);
      return place(end.body, 0, at).end;
    }
    const { declared, mesh, first, index } = matter;
    // Whatever parts makes a copy of a point.
    const whole: boolean = mesh.count === declared.rest.length / 3;
    const [site] = AutoMovieGeometryLooseSiteOperations.followLooseSite(
      declared, Array.from(end.points, (point, k) => ({ index: point, weight: end.weights[k] })),
      [whole ? { points: mesh.count } : { points: mesh.count, from: { points: mesh.points, weights: mesh.weights }, cells: mesh.cells }], rotation);
    // Nothing there was left.
    if (!site) return null;
    const read: readonly number[] = Array.from(site.points, (point) => first + point);
    const own: readonly number[] = [...site.weights.keys()].filter((k) => site.weights[k] !== 0);
    const bare: ILooseEnd = { ...NONE, index, points: own.map((k) => read[k]), weights: own.map((k) => site.weights[k]) };
    const beside: boolean = position.x !== 0 || position.y !== 0 || position.z !== 0;
    if (!framed && !beside) return bare;
    writeStillFrame(HERE, at, 0);
    return { ...bare, site: { statement, site, points: read, offset: beside ? Quaternion.rotateVector(Quaternion.inverse(rotation), position) : null, root: place(end.body, 0, at).end } };
  }

  const holds: ILooseHold[] = [];
  for (const { statement, during, a, b, directions, turns, rows = [], breaks } of props.holds) {
    // A hold between two led links, or inside of one body, is no matter of what is loose.
    const seats: readonly (ILooseSeat | null)[] = [a, b].map((end) => (end.type === "link" ? seatOf(end.body, end.link) : null));
    if (a.type === "link" && b.type === "link" && seats[0]?.rigid === seats[1]?.rigid) continue;
    // The axes of the directions are those of the second end, and a turn needs both.
    const asked: readonly ILooseRow[] = rows.filter(({ least, most }) => least !== null || most !== null);
    const turned: boolean = turns || asked.some(({ axis }) => axis > 2);
    const placed: boolean = (directions.length > 0 && directions.length < 9) || asked.some(({ axis }) => axis < 3);
    const [one, other]: readonly (ILooseEnd | null)[] = [readEnd(statement, a, turned), readEnd(statement, b, turned || placed)];
    if (!one || !other) {
      report.tell("reference", statement, "two ends that are moved here or whose movement is given", `An end of relation ${statement} is neither on a part of this request nor on a link with a known movement. Nothing is held.`, "Name the link among the led ones, or the part among the loose ones.", [statement]);
      continue;
    }
    if (one.points.length === 0 && other.points.length === 0 && one.rigid === other.rigid) continue;
    if (turned && one.rigid < 0 && other.rigid < 0 && [one, other].some(({ site }) => site?.site.tangent))
      report.tell("missing", [statement, 3], "a cord whose points tell its twist", `Relation ${statement} holds the attitude of a place on a cord. The points of a cord tell its direction and not its twist, so it is taken as free to turn about its own line there.`, "Hold the place and the direction of the cord alone.", [statement]);
    // Two conditions on one number have no single answer, and three directions leave no fourth.
    const ways: number = directions.length / 3;
    const kept: readonly ILooseRow[] = asked.filter(({ axis }, at) =>
      (axis > 2 ? !turns : ways + asked.slice(0, at).filter((row) => row.axis < 3).length < HELD / 2) && asked.findIndex((row) => row.axis === axis) === at);
    if (kept.length < asked.length)
      report.tell("conflict", statement, "one condition for each number between both ends", `Relation ${statement} states ${asked.length - kept.length} conditions more than there are free numbers between its ends. The first ones count.`, "State each direction once.", [statement]);
    const hold: ILooseHold = { statement, a: one, b: other, directions, turns, rows: kept, breaks, during };
    if (hold.directions.length > 0 || hold.turns || kept.length > 0) holds.push(hold);
  }
  return holds;
}
