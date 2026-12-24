import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { prepareStream } from "../influence/prepareStream";
import { readPoint } from "../influence/readPoint";
import { refuseInfluence } from "../influence/refuseInfluence";
import { turnInto } from "../influence/turnInto";
import { writeStillFrame } from "../influence/writeStillFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCord } from "./ILooseCord";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseSeat } from "./ILooseSeat";
import { LOOSE } from "./LOOSE";
import { findLooseMover } from "./findLooseMover";
import { prepareRigids } from "./prepareRigids";
import { prepareSolids } from "./prepareSolids";
import { readLinkFrames } from "./readLinkFrames";

/** Cosine of the greatest bend of a cord at rest that counts as straight, 0.08 degrees. */
const STRAIGHT: number = 1 - 1 / 1_048_576;

/** All three directions of a hold. */
const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

/** Prepare the cords and the rigid bodies of a request, or name what is not known or not written yet. */
export function prepareLoose(props: AutoMoviePhysicsLooseSimulation.IProps): IAutoMovieStagingResult<ILooseCase> {
  const { bodies, led, holds: asked, changes, laws: acting, interval, tolerance } = props;
  if (!(interval.end > interval.start))
    return refuseInfluence(LOOSE, "range", [interval.start, interval.end], "an end after the begin", `The time from ${interval.start} to ${interval.end} seconds has no length.`, "Ask for a time with a length.");
  const cords: ILooseCord[] = [];
  const owners: number[] = [];
  const masses: number[] = [];
  const pieces: number[] = [];
  const lengths: number[] = [];
  const gives: number[] = [];
  const bends: (readonly [number, number, number, number])[] = [];
  const ties: { point: number; mover: number; at: IAutoMovieVector3 }[] = [];
  const holds: ILooseHold[] = [];
  const movers: ILooseMover[] = [];
  const free = prepareRigids(props, movers);
  if (!free.success) return free;
  const { rigids: loosened, joints, coordinates, groups, seatOf } = free.value;

  for (const [index, { body, rig: resolved, loose }] of bodies.entries()) {
    const { rig, links } = resolved;
    for (const part of loose) {
      const cord = rig.loose?.[part];
      if (!cord)
        return refuseInfluence(LOOSE, "reference", [body, part], "the number of a loose part of the rig", `Body ${body} has no loose part ${part}.`, "Name a part that the rig declares.");
      if (cord.type === "joints") continue;
      // @todo Move sheets and volumes by small steps.
      if (cord.type !== "cord")
        return refuseInfluence(LOOSE, "unsupported", [body, part], "a cord", `Loose part "${cord.id}" of body ${body} is of the type "${cord.type}", which is not moved here yet.`, "Leave the part out.");
      if (!(cord.damping >= 0 && cord.damping < 1))
        return refuseInfluence(LOOSE, "range", cord.damping, "a share from 0 up to, but not, 1", `Cord "${cord.id}" loses ${cord.damping} of its speed in a second.`, "State a share below 1.");
      const count: number = cord.rest.length / 3;
      const own: number = cord.closed ? count : count - 1;
      const [first, start, number]: [number, number, number] = [masses.length, lengths.length, cords.length];
      for (let point: number = 0; point < count; ++point) {
        owners.push(number);
        masses.push(0);
      }
      const ways: (readonly [number, number, number])[] = [];
      for (let piece: number = 0; piece < own; ++piece) {
        const [a, b]: [number, number] = [piece, (piece + 1) % count];
        const way: readonly [number, number, number] = [
          cord.rest[3 * b] - cord.rest[3 * a], cord.rest[3 * b + 1] - cord.rest[3 * a + 1], cord.rest[3 * b + 2] - cord.rest[3 * a + 2],
        ];
        const length: number = Math.sqrt(way[0] ** 2 + way[1] ** 2 + way[2] ** 2);
        if (!(length > 0))
          return refuseInfluence(LOOSE, "range", [body, part, a, b], "two places that differ", `Points ${a} and ${b} of cord "${cord.id}" lie at one place.`, "Leave one of them out.");
        ways.push([way[0] / length, way[1] / length, way[2] / length]);
        pieces.push(first + a, first + b);
        lengths.push(length);
        gives.push(cord.stretch === null ? 0 : 1 / cord.stretch);
        for (const point of [a, b]) masses[first + point] += (cord.density * length) / 2;
      }
      if (cord.bend > 0)
        for (let point: number = cord.closed ? 0 : 1; point < own; ++point) {
          const before: number = (point + own - 1) % own;
          const [d, e] = [ways[before], ways[point]];
          // @todo Carry an attitude for each piece, so that a cord with a bent rest shape keeps it.
          if (d[0] * e[0] + d[1] * e[1] + d[2] * e[2] < STRAIGHT)
            return refuseInfluence(LOOSE, "unsupported", [body, part, point], "a cord that is straight at rest, or one without a stiffness", `Cord "${cord.id}" is bent at point ${point} at rest and resists a bend, which needs its twist.`, "Declare it straight, or its bend as 0.");
          bends.push([first + before, first + point, first + ((point + 1) % count), (2 * cord.bend) / (lengths[start + before] + lengths[start + point])]);
        }

      // The rest shape is stated in the root, so a tie to another link needs where that rests.
      const rests: readonly Float64Array[] = cord.fixed.length > 0 ? readLinkFrames(resolved, resolved.coordinates.map(({ rest }) => rest)) : [];
      const fixed: Set<number> = new Set();
      for (const { link, points } of cord.fixed) {
        const place: number = links.findIndex(({ id }) => id === link);
        const seat: ILooseSeat | null = place < 0 ? null : seatOf(body, place);
        const mover: number = place < 0 || seat ? -1 : findLooseMover(props, movers, { type: "link", body, link: place });
        if (!seat && mover < 0)
          return refuseInfluence(LOOSE, "missing", [body, place], "the movement of the link", `Cord "${cord.id}" is fixed to link "${link}" of body ${body}, whose movement in the world is not given.`, "Name the link among the led ones.");
        const stand: Float64Array = rests[place];
        for (const point of points) {
          if (point >= count || fixed.has(point))
            return refuseInfluence(LOOSE, point >= count ? "reference" : "conflict", [body, part, point], "a point of the cord, fixed once", point >= count ? `Cord "${cord.id}" has no point ${point}.` : `Point ${point} of cord "${cord.id}" is fixed twice.`, "Fix each point to one link.");
          fixed.add(point);
          const [x, y, z] = turnInto(stand, 0, cord.rest[3 * point] - stand[0], cord.rest[3 * point + 1] - stand[1], cord.rest[3 * point + 2] - stand[2]);
          if (!seat) {
            ties.push({ point: first + point, mover, at: { x, y, z } });
            continue;
          }
          const [a, b, c] = readPoint(seat.frame, 0, { x, y, z });
          const at: Float64Array = new Float64Array(FRAME);
          writeStillFrame({ position: { x: a, y: b, z: c }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, at, 0);
          holds.push({
            statement: -1, during: { start: -Infinity, end: Infinity }, directions: EVERY, turns: false, breaks: null,
            a: { points: [first + point], weights: [1], mover: -1, rigid: -1, own: null }, b: { points: [], weights: [], mover: -1, rigid: seat.rigid, own: at },
          });
        }
      }
      cords.push({
        index, cord, first, count, start, pieces: own, part: { body, link: null, loose: part },
        material: rig.materials?.find(({ id }) => id === cord.material) ?? null,
      });
    }
  }

  function readEnd(end: AutoMoviePhysicsLooseSimulation.IEnd): ILooseEnd | null {
    if (end.type === "points") {
      const cord: ILooseCord | undefined = cords.find(({ part }) => part.body === end.body && part.loose === end.part);
      return cord ? { points: Array.from(end.points, (point) => cord.first + point), weights: [...end.weights], mover: -1, rigid: -1, own: null } : null;
    }
    const at: Float64Array = new Float64Array(FRAME);
    writeStillFrame(end.at, at, 0);
    const seat: ILooseSeat | null = seatOf(end.body, end.link);
    if (seat) {
      const own: Float64Array = new Float64Array(FRAME);
      carryFrame(seat.frame, 0, at, 0, own, 0);
      return { points: [], weights: [], mover: -1, rigid: seat.rigid, own };
    }
    const mover: number = findLooseMover(props, movers, end);
    return mover < 0 ? null : { points: [], weights: [], mover, rigid: -1, own: at };
  }
  for (const { statement, during, a, b, directions, turns, breaks } of asked) {
    // A hold between two led links, or inside of one body, is no matter of what is loose.
    const seats: readonly (ILooseSeat | null)[] = [a, b].map((end) => (end.type === "link" ? seatOf(end.body, end.link) : null));
    if (a.type === "link" && b.type === "link" && seats[0]?.rigid === seats[1]?.rigid) continue;
    const [one, other] = [readEnd(a), readEnd(b)];
    if (!one || !other)
      return refuseInfluence(LOOSE, "missing", statement, "two ends that are moved here or whose movement is given", `An end of relation ${statement} is neither a part of this request nor a link with a known movement.`, "Name the link among the led ones, or the part among the loose ones.");
    if (turns && (a.type === "points" || b.type === "points"))
      return refuseInfluence(LOOSE, "unsupported", statement, "a hold that leaves the turn open", `Relation ${statement} holds the turn of a cord, whose points have none.`, "Hold two neighbouring points instead.");
    if (b.type === "points" && directions.length !== 9)
      return refuseInfluence(LOOSE, "unsupported", statement, "all three directions, or a link as the second end", `Relation ${statement} holds ${directions.length / 3} directions in the axes of a cord, which has none.`, "State the relation in the axes of the link.");
    holds.push({ statement, during, a: one, b: other, directions, turns, breaks });
  }

  const laws: ILooseLaw[] = [];
  for (const law of acting) {
    if (law.type !== "field" && law.type !== "fluid") continue;
    const reached: readonly number[] = cords.flatMap(({ part }, cord) => (law.on.includes(part.body) ? [cord] : []));
    if (reached.length === 0) continue;
    const frame: AutoMoviePhysicsInfluencePreparing.IFrame = law.type === "field" ? law.in : law.surface;
    const mover: number = findLooseMover(props, movers, frame);
    if (mover < 0)
      return refuseInfluence(LOOSE, "missing", law.statement, "a frame whose movement is given", `Influence ${law.statement} is stated in a link whose movement is not given.`, "Name the link among the led ones.");
    let own: Float64Array | null = null;
    if (frame.type === "link") {
      own = new Float64Array(FRAME);
      writeStillFrame(frame.at, own, 0);
    }
    laws.push({ law, mover, own, cords: reached, vary: law.type === "fluid" ? prepareStream(law) : null });
  }
  for (const change of changes) {
    // @todo Part a cord where an edge or a line cuts it.
    if (change.type !== "shape")
      return refuseInfluence(LOOSE, "unsupported", change.statement, "another rest shape", `Change ${change.statement} cuts part ${change.part.loose} of body ${change.part.body}, and nothing is cut here yet.`, "Leave the cut out.");
  }

  const carriers: readonly number[] = [
    ...led.map(({ body, link }) => findLooseMover(props, movers, { type: "link", body, link })), ...free.value.solids.map(() => -1),
  ];
  const measured = prepareSolids(
    [...led.map(({ body, link, solid, material }) => ({ part: { body, link, loose: null }, solid, material, rigid: -1 })), ...free.value.solids],
    loosened, owners.map((owner) => cords[owner].cord.radius), lengths.map((length, piece) => [cords[owners[pieces[2 * piece]]].cord.radius, length]),
  );
  if (!measured.success) return measured;
  return {
    success: true,
    value: {
      props, cords, owners, bends, ties, movers, carriers, holds, laws, joints, coordinates, groups, ...measured.value,
      masses: Float64Array.from(masses), pieces: Uint32Array.from(pieces), lengths: Float64Array.from(lengths), gives: Float64Array.from(gives),
      distance: tolerance.distance, angle: Math3.radians(tolerance.angle), time: tolerance.time,
    },
  };
}
