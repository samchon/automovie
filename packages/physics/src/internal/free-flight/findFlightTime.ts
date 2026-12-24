import { AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { IFlightTime } from "./IFlightTime";
import type { ITargetPiece } from "./ITargetPiece";
import { addPolynomials } from "./addPolynomials";
import { findRoots } from "./findRoots";
import { listTargetPieces } from "./listTargetPieces";
import { multiplyPolynomials } from "./multiplyPolynomials";
import { valuePolynomial } from "./valuePolynomial";

/** Share by which a speed may miss its bound through rounding. */
const ROUNDING: number = 1 / 1_073_741_824;

/** What a flight is timed by. */
interface IQuestion {
  /** Where the centre of mass begins, metres. */
  readonly from: IAutoMovieVector3;

  /** Its speed there when it is closed, else `null`. */
  readonly velocity: IAutoMovieVector3 | null;

  readonly gravity: IAutoMovieVector3;

  /** Second at which it leaves. */
  readonly begins: number;

  /** The place that it has to reach, and what lies between it and the centre of mass. */
  readonly target: { readonly statement: number; readonly at: IAutoMovieStagedCurve };
  readonly offset: IAutoMovieVector3;

  readonly wishes: readonly AutoMoviePhysicsFlight.IWish[];

  /** Greatest distance that counts as met, metres. */
  readonly tolerance: number;
}

/**
 * Find how long a body flies to a place under its weight alone.
 *
 * With the way `D(T)` to the place at the second `T`, less the fall `g T² / 2`, it leaves
 * with `D / T`. So each wish is a polynomial in `T` for each piece of the way of the
 * place, and a place that stands still is no other case. A height, a direction or a place
 * on the way fixes single seconds, of which the first one is taken. A speed bounds a range,
 * of which the first one is taken, that of the flat way. In it the slowest begin is
 * preferred.
 */
export function findFlightTime(
  producer: string,
  { from, velocity, gravity, begins, target, offset, wishes, tolerance }: IQuestion,
): IAutoMovieStagingResult<IFlightTime> {
  const weight: number = Vector.length(gravity);
  const up: IAutoMovieVector3 = weight === 0 ? { x: 0, y: 0, z: 0 } : Vector.scale(gravity, -1 / weight);
  const origin: IAutoMovieVector3 = Vector.subtract(from, offset);
  const pieces: readonly (ITargetPiece & { readonly way: readonly (readonly number[])[]; readonly time: readonly number[]; readonly square: readonly number[] })[] =
    listTargetPieces(target.at, begins).map((piece) => {
      const time: readonly number[] = [piece.from, 1];
      const fall: readonly number[] = multiplyPolynomials(time, time);
      const way: readonly (readonly number[])[] = [[origin.x, gravity.x], [origin.y, gravity.y], [origin.z, gravity.z]].map(([start, pull], axis) =>
        addPolynomials(addPolynomials(piece.place[axis], [start], -1), fall, -pull / 2));
      return { ...piece, way, time, square: way.reduce<number[]>((sum, one) => addPolynomials(sum, multiplyPolynomials(one, one), 1), [0]) };
    });
  /** Every second at which a polynomial that is made for each piece is 0. */
  const list = (make: (piece: (typeof pieces)[number]) => readonly number[]): number[] =>
    pieces.flatMap((piece) => findRoots(make(piece), 0, piece.to - piece.from).map((root) => piece.from + root));
  const read = (seconds: number): IAutoMovieVector3 => {
    const piece = pieces.find(({ to }) => seconds < to) ?? pieces[pieces.length - 1];
    const [x, y, z] = piece.way.map((one) => valuePolynomial(one, seconds - piece.from));
    return { x, y, z };
  };
  const speed = (seconds: number): number => (seconds === Infinity ? (weight === 0 ? 0 : Infinity) : Vector.length(read(seconds)) / seconds);
  const refuse = (value: readonly number[], expected: string, reason: string, fix: string): ReturnType<typeof refuseInfluence> =>
    refuseInfluence(producer, "conflict", value, expected, reason, fix);

  if (velocity) {
    // The distance to the place is least where its square turns.
    const start: readonly number[] = [velocity.x, velocity.y, velocity.z];
    const near: readonly number[] = [0, ...list(({ way, time }) => {
      const miss: readonly number[] = way.reduce<number[]>((sum, one, axis) => {
        const own: readonly number[] = addPolynomials(one, time, -start[axis]);
        return addPolynomials(sum, multiplyPolynomials(own, own), 1);
      }, [0]);
      return miss.slice(1).map((one, order) => (order + 1) * one);
    }), ...pieces.slice(1).map(({ from: knot }) => knot)].sort((a, b) => a - b);
    const miss = (seconds: number): number => Vector.length(Vector.addScaled(read(seconds), velocity, -seconds));
    // One that begins at the place has to leave it before it can get there.
    let away: boolean = false;
    for (const seconds of near)
      if (miss(seconds) > tolerance) away = true;
      else if (away) return { success: true, value: { least: seconds, most: seconds, prefers: seconds, several: false } };
    if (miss(0) <= tolerance)
      return refuseInfluence(producer, "range", [target.statement, begins], "a place that it has to get to", `The body is at the place of statement ${target.statement} when it leaves, and with the speed that is given it does not come back to it.`, "Change the speed, or move the place.");
    const nearest: number = near.reduce((best, seconds) => (miss(seconds) < miss(best) ? seconds : best));
    return refuse([target.statement, miss(nearest), nearest], `a distance of at most ${tolerance} metres`, `With the speed that is given the body passes the place of statement ${target.statement} at ${miss(nearest)} metres, ${nearest} seconds after it leaves.`, "Leave the speed open, or move the place.");
  }

  /** Whether it is at the place when it leaves, and the speed of that place, with which it would stay there. */
  const rests: boolean = Vector.length(read(0)) <= tolerance;
  const leaves: number = Math.sqrt(pieces[0].way.reduce((sum, one) => sum + (one[1] ?? 0) ** 2, 0));
  const stays = (): ReturnType<typeof refuseInfluence> =>
    refuseInfluence(producer, "range", [target.statement, begins], "a place that it has to get to", `The body is at the place of statement ${target.statement} when it leaves at second ${begins}, so nothing tells when it shall come back to it.`, "State the second at which it arrives, or how high it rises on the way.");

  let [slow, fast]: [number, number] = [0, Infinity];
  const statements: number[] = [target.statement];
  const exact: { readonly seconds: () => number[]; readonly holds: (seconds: number) => boolean; readonly name: string }[] = [];
  for (const wish of wishes) {
    if (wish.type === "speed") {
      [slow, fast] = [Math.max(slow, wish.least), Math.min(fast, wish.most)];
      statements.push(wish.statement);
    } else if (wish.type === "height") {
      statements.push(wish.statement);
      if (weight === 0)
        return refuse([wish.statement], "a weight", `Statement ${wish.statement} asks for a highest place, and nothing pulls the body down.`, "State its speed or its second.");
      const rise: number = Math.sqrt(2 * weight * wish.above);
      exact.push({
        name: `a highest place ${wish.above} metres above the begin`,
        // It comes down on the place, so the top lies before it.
        seconds: () => list(({ way, time }) => addPolynomials([up.x, up.y, up.z].reduce<number[]>((sum, share, axis) => addPolynomials(sum, way[axis], share), [0]), time, -rise))
          .filter((seconds) => seconds >= (rise / weight) * (1 - ROUNDING)),
        holds: (seconds) => {
          const climb: number = Vector.dot(read(seconds), up) / seconds;
          return Math.abs((climb * Math.abs(climb)) / (2 * weight) - wish.above) <= tolerance;
        },
      });
    } else if (wish.type === "direction") {
      statements.push(wish.statement);
      const { direction } = wish;
      const across: IAutoMovieVector3 = Vector.cross(direction, gravity);
      const steep: number = Vector.length(across);
      const holds = (seconds: number): boolean => {
        const way: IAutoMovieVector3 = read(seconds);
        const along: number = Vector.dot(way, direction);
        return along > 0 && Vector.length(Vector.addScaled(way, direction, -along)) <= tolerance;
      };
      // Along the weight, or without any, every second keeps the direction or none does.
      if (steep <= ROUNDING * weight || weight === 0) {
        const whole: readonly number[] = list(({ way }) => [direction.x, direction.y, direction.z].reduce<number[]>((sum, share, axis) => addPolynomials(sum, way[axis], share), [0]));
        const marks: readonly number[] = [0, ...whole, ...pieces.map(({ from: knot }) => knot)].sort((a, b) => a - b);
        const last: number = marks[marks.length - 1];
        if ([...marks.map((mark, index) => (index + 1 < marks.length ? (mark + marks[index + 1]) / 2 : 2 * last + 1))].some(holds)) {
          exact.push({ name: "its direction", seconds: () => [], holds });
          continue;
        }
        return refuse(statements, "a place in the direction", `The place of statement ${target.statement} does not lie in the direction of statement ${wish.statement}.`, "Change the direction or the place.");
      }
      const normal: IAutoMovieVector3 = Vector.scale(Vector.cross(across, direction), 1 / steep);
      exact.push({
        name: "its direction", holds,
        seconds: () => list(({ way }) => [normal.x, normal.y, normal.z].reduce<number[]>((sum, share, axis) => addPolynomials(sum, way[axis], share), [0])).filter((seconds) => seconds > 0),
      });
    }
  }

  const fixed = exact.find(({ seconds }) => seconds().length > 0);
  if (exact.length > 0 && (fixed || exact.some(({ name }) => name !== "its direction"))) {
    const all: readonly number[] = (fixed?.seconds() ?? []).filter((seconds) => exact.every(({ holds }) => holds(seconds))).sort((a, b) => a - b);
    const met: number | undefined = all.find((seconds) => speed(seconds) >= slow * (1 - ROUNDING) && speed(seconds) <= fast * (1 + ROUNDING));
    if (met !== undefined)
      return { success: true, value: { least: met, most: met, prefers: met, several: all.some((seconds) => seconds > met && speed(seconds) >= slow * (1 - ROUNDING) && speed(seconds) <= fast * (1 + ROUNDING)) } };
    if (all.length > 0)
      return refuse([...statements, speed(all[0]), all[0]], `a speed from ${slow} to ${fast} metres per second`, `The way that is stated begins with ${speed(all[0])} metres per second and lasts ${all[0]} seconds.`, "Widen the speed, or free the direction or the height.");
    const climb: number = Math.max(0, Vector.dot(read(0), up));
    const asks: string = exact.map(({ name, seconds, holds }) => `${name} asks for ${seconds().filter(holds).join(" or ") || "no"} seconds`).join(", ");
    return refuse([...statements, climb], exact.map(({ name }) => name).join(" and "), `No flight to the place of statement ${target.statement}, which lies ${climb} metres above the begin, has ${exact.map(({ name }) => name).join(" and ")}: ${asks}.`, "Raise the height, or change the direction or the place.");
  }

  const turns: readonly number[] = [
    // The square of the speed is `D² / T²`, which turns where `(D²)' T = 2 D²`.
    ...list(({ square, time }) => addPolynomials(multiplyPolynomials(square.slice(1).map((one, order) => (order + 1) * one), time), square, -2)),
    ...pieces.slice(1).map(({ from: knot }) => knot),
  ].filter((seconds) => seconds > 0);
  const bounds: readonly number[] = [slow, fast].flatMap((one) => (one === 0 || one === Infinity ? []
    : list(({ square, time }) => addPolynomials(square, multiplyPolynomials(time, time), -one * one))));
  const marks: readonly number[] = [0, ...[...new Set([...bounds, ...turns])].filter((seconds) => seconds > 0).sort((a, b) => a - b), Infinity];
  const admits = (seconds: number): boolean => speed(seconds) >= slow && speed(seconds) <= fast && exact.every(({ holds }) => holds(seconds));
  const inside: readonly boolean[] = marks.slice(1).map((to, index) => admits(to === Infinity ? 2 * marks[index] + 1 : (marks[index] + to) / 2));
  let first: number = inside.indexOf(true);
  if (first < 0) {
    // A range may be a single second: that of the one speed which is asked, or the slowest begin.
    const only: number | undefined = marks.find((seconds) => seconds > 0 && seconds < Infinity
      && speed(seconds) >= slow * (1 - ROUNDING) && speed(seconds) <= fast * (1 + ROUNDING) && exact.every(({ holds }) => holds(seconds)));
    if (only !== undefined) return { success: true, value: { least: only, most: only, prefers: only, several: false } };
    if (turns.length === 0) return stays();
    const best: number = turns.reduce((one, other) => (speed(other) < speed(one) ? other : one));
    if (speed(best) > fast)
      return refuse([...statements, speed(best), best], `at most ${fast} metres per second`, `The place of statement ${target.statement} is reached with no less than ${speed(best)} metres per second, in ${best} seconds.`, "Allow this speed, or bring the place nearer.");
    const last: number = turns.reduce((one, other) => (speed(other) > speed(one) ? other : one));
    return refuse([...statements, speed(last), last], `at least ${slow} metres per second`, `The place of statement ${target.statement} is reached with no more than ${speed(last)} metres per second, in ${last} seconds.`, "Allow this speed, or move the place farther away.");
  }
  const several: boolean = inside.some((one, index) => one && index > first && !inside[index - 1]);
  const least: number = marks[first];
  while (inside[first + 1]) ++first;
  const most: number = marks[first + 1];
  const prefers: number = [least, ...turns.filter((seconds) => seconds > least && seconds < most), most]
    .filter((seconds) => seconds > 0).reduce((best, seconds) => (speed(seconds) < speed(best) ? seconds : best));
  // From the place itself it gets there the slower the sooner, so no begin is the slowest one.
  if (least === 0 && rests && (prefers === Infinity || speed(prefers) >= leaves)) return stays();
  if (prefers === Infinity)
    return refuseInfluence(producer, "missing", statements, "a speed or a second", `Nothing pulls the body, so the slower it leaves the later it is at the place of statement ${target.statement}, and no begin is the slowest.`, "State its speed or the second at which it arrives.");
  return { success: true, value: { least, most, prefers, several } };
}
