import { AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightTime } from "./IFlightTime";
import type { ITargetPiece } from "./ITargetPiece";
import { addPolynomials } from "./addPolynomials";
import { findRoots } from "./findRoots";
import { listTargetPieces } from "./listTargetPieces";
import { multiplyPolynomials } from "./multiplyPolynomials";
import { valuePolynomial } from "./valuePolynomial";

/** Share by which a speed may miss its bound through rounding. */
const ROUNDING: number = 1 / 1_073_741_824;

/**
 * Find how long a body flies to a place under its weight alone.
 *
 * With the way `D(T)` to the place at the second `T`, less the fall `g T² / 2`, it leaves
 * with `D / T`. So each wish is a polynomial in `T` for each piece of the way of the
 * place, and a place that stands still is no other case. A height, a direction or a place
 * on the way fixes single seconds, of which the first one is taken. A speed bounds a range,
 * of which the first one is taken, that of the flat way. In it the slowest begin is
 * preferred.
 *
 * Where the wishes contradict each other, the first one in the text that a time does counts
 * and the others are told. Where no time does any, the nearest one is given.
 */
export function findFlightTime(
  report: IFindingReport,
  { from, velocity, gravity, begins, target, offset, wishes, tolerance }: IQuestion,
): IFlightTime {
  const weight: number = Vector.length(gravity);
  const up: IAutoMovieVector3 = weight === 0
    ? { x: 0, y: 0, z: 0 }
    : Vector.scale(gravity, -1 / weight);
  const origin: IAutoMovieVector3 = Vector.subtract(from, offset);
  const pieces: readonly (ITargetPiece & { readonly way: readonly (readonly number[])[]; readonly time: readonly number[]; readonly square: readonly number[] })[] =
    listTargetPieces(target.at, begins).map((piece) => {
      const time: readonly number[] = [piece.from, 1];
      const fall: readonly number[] = multiplyPolynomials(time, time);
      const way: readonly (readonly number[])[] = [[origin.x, gravity.x], [origin.y, gravity.y], [origin.z, gravity.z]].map(
        ([start, pull], axis) =>
          addPolynomials(
            addPolynomials(piece.place[axis], [start], -1),
            fall,
            -pull / 2,
          ),
      );
      return {
        ...piece,
        way,
        time,
        square: way.reduce<number[]>(
          (sum, one) => addPolynomials(sum, multiplyPolynomials(one, one), 1),
          [0],
        ),
      };
    });
  /** Every second at which a polynomial that is made for each piece is 0. */
  const list = (
    make: (piece: (typeof pieces)[number]) => readonly number[],
  ): number[] =>
    pieces.flatMap((piece) =>
      findRoots(make(piece), 0, piece.to - piece.from).map(
        (root) => piece.from + root,
      ),
    );
  const read = (seconds: number): IAutoMovieVector3 => {
    const piece = pieces.find(({ to }) => seconds < to) ??
      pieces[pieces.length -
      1];
    const [x, y, z] = piece.way.map((one) =>
      valuePolynomial(one, seconds - piece.from),
    );
    return { x, y, z };
  };
  const speed = (seconds: number): number => (seconds === Infinity
    ? weight === 0
      ? 0
      : Infinity
    : Vector.length(read(seconds)) / seconds);
  const only = (seconds: number, several: boolean = false): IFlightTime => ({
    least: seconds,
    most: seconds,
    prefers: seconds,
    several,
  });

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
    const miss = (seconds: number): number => Vector.length(
      Vector.addScaled(read(seconds), velocity, -seconds),
    );
    // One that begins at the place has to leave it before it can get there.
    let away: boolean = false;
    for (const seconds of near)
      if (miss(seconds) > tolerance) away = true;
      else if (away) return only(seconds);
    if (miss(0) <= tolerance) {
      report.tell(
        "range",
        [target.statement, begins],
        "a place that it has to get to",
        `The body is at the place of statement ${target.statement} when it leaves, and with the speed that is given it does not come back to it. Its flight there takes no time.`,
        "Change the speed, or move the place.",
      );
      return only(0);
    }
    const nearest: number = near.reduce(
      (best, seconds) => (miss(seconds) < miss(best) ? seconds : best),
    );
    report.tell(
      "missed",
      [target.statement, miss(nearest), nearest],
      `a distance of at most ${tolerance} metres`,
      `With the speed that is given the body passes the place of statement ${target.statement} at ${miss(nearest)} metres, ${nearest} seconds after it leaves.`,
      "Leave the speed open, or move the place.",
      [target.statement],
    );
    return only(nearest);
  }

  /** Whether it is at the place when it leaves, and the speed of that place, with which it would stay there. */
  const rests: boolean = Vector.length(read(0)) <= tolerance;
  const leaves: number = Math.sqrt(
    pieces[0].way.reduce((sum, one) => sum + (one[1] ?? 0) ** 2, 0),
  );
  const stays = (): IFlightTime => {
    report.tell(
      "range",
      [target.statement, begins],
      "a place that it has to get to",
      `The body is at the place of statement ${target.statement} when it leaves at second ${begins}, so nothing tells when it shall come back to it. Its flight there takes no time.`,
      "State the second at which it arrives, or how high it rises on the way.",
    );
    return only(0);
  };

  let [slow, fast]: [number, number] = [0, Infinity];
  const statements: number[] = [target.statement];
  const speeds: readonly number[] = wishes.filter(({ type }) => type === "speed").map(
    ({ statement }) => statement,
  );
  let exact: { readonly statement: number; readonly seconds: () => number[]; readonly holds: (
    seconds: number,
  ) => boolean; readonly name: string
  }[] = [];
  for (const wish of wishes) {
    if (wish.type === "speed") {
      [slow, fast] = [Math.max(slow, wish.least), Math.min(fast, wish.most)];
      statements.push(wish.statement);
    } else if (wish.type === "height") {
      statements.push(wish.statement);
      const rise: number = Math.sqrt(2 * weight * wish.above);
      exact.push({
        statement: wish.statement,
        name: `a highest place ${wish.above} metres above the begin`,
        // It comes down on the place, so the top lies before it.
        seconds: () => list(({ way, time }) => addPolynomials([up.x, up.y, up.z].reduce<number[]>((
          sum,
          share,
          axis,
        ) => addPolynomials(sum, way[axis], share), [0]), time, -rise))
          .filter((seconds) => seconds >= (rise / weight) * (1 - ROUNDING)),
        holds: (seconds) => {
          const climb: number = Vector.dot(read(seconds), up) / seconds;
          return Math.abs((climb * Math.abs(climb)) / (2 * weight) - wish.above) <= tolerance;
        },
      });
    } else if (wish.type === "direction") {
      statements.push(wish.statement);
      const { direction, statement } = wish;
      const across: IAutoMovieVector3 = Vector.cross(direction, gravity);
      const steep: number = Vector.length(across);
      const holds = (seconds: number): boolean => {
        const way: IAutoMovieVector3 = read(seconds);
        const along: number = Vector.dot(way, direction);
        return along > 0 &&
          Vector.length(Vector.addScaled(way, direction, -along)) <= tolerance;
      };
      // Along the weight, or without any, every second keeps the direction or none does.
      if (steep <= ROUNDING * weight || weight === 0) {
        const whole: readonly number[] = list(({ way }) =>
          [direction.x, direction.y, direction.z].reduce<number[]>(
            (sum, share, axis) => addPolynomials(sum, way[axis], share),
            [0],
          ),
        );
        const marks: readonly number[] = [0, ...whole, ...pieces.map((
          { from: knot },
        ) => knot)].sort(
          (a, b) => a - b,
        );
        const last: number = marks[marks.length - 1];
        if (
          [...marks.map((mark, index) => (index + 1 < marks.length ? (mark + marks[index + 1]) / 2 : 2 * last + 1))].some(
            holds,
          )
        ) {
          exact.push({
            statement,
            name: "its direction",
            seconds: () => [],
            holds,
          });
          continue;
        }
        report.tell(
          "conflict",
          statements,
          "a place in the direction",
          `The place of statement ${target.statement} does not lie in the direction of statement ${statement}. The body goes to the place.`,
          "Change the direction or the place.",
          [statement],
        );
        continue;
      }
      const normal: IAutoMovieVector3 = Vector.scale(
        Vector.cross(across, direction),
        1 / steep,
      );
      exact.push({
        statement,
        name: "its direction",
        holds,
        seconds: () =>
          list(({ way }) => [normal.x, normal.y, normal.z].reduce<number[]>((
            sum,
            share,
            axis,
          ) => addPolynomials(sum, way[axis], share), [0])).filter(
            (seconds) => seconds > 0,
          ),
      });
    }
  }

  const fixed = exact.find(({ seconds }) => seconds().length > 0);
  if (
    exact.length > 0 &&
    (fixed ||
    exact.some(({ name }) => name !== "its direction"))
  ) {
    const all: readonly number[] = (fixed?.seconds() ?? []).filter((seconds) => exact.every((
      { holds },
    ) => holds(seconds))).sort(
      (a, b) => a - b,
    );
    const met: number | undefined = all.find(
      (seconds) => speed(seconds) >= slow * (1 - ROUNDING) && speed(seconds) <= fast * (1 + ROUNDING),
    );
    if (met !== undefined)
      return only(met, all.some((seconds) => seconds > met && speed(seconds) >= slow * (1 - ROUNDING) && speed(seconds) <= fast * (1 + ROUNDING)));
    const own: readonly number[] = exact.map(({ statement }) => statement);
    if (all.length > 0) {
      // Of two statements that contradict each other the first in the text counts.
      const slows: boolean = speeds.includes(
        wishes.find(({ statement }) => own.includes(statement) || speeds.includes(statement))!.statement,
      );
      const off = (seconds: number): number => Math.max(
        slow - speed(seconds),
        speed(seconds) - fast,
      );
      const best: number = all.reduce((one, other) => (off(other) < off(one)
        ? other
        : one));
      report.tell(
        "conflict",
        [...statements, speed(best), best],
        `a speed from ${slow} to ${fast} metres per second`,
        `The way that is stated begins with ${speed(best)} metres per second and lasts ${best} seconds. Statement ${(slows ? own : speeds).join(" and ")} is left out.`,
        "Widen the speed, or free the direction or the height.",
        slows ? own : speeds,
      );
      if (!slows) return only(best);
    } else {
      const leads: number | undefined = exact.flatMap(({ seconds, holds }) =>
        seconds().filter(holds).sort((a, b) => a - b).slice(0, 1),
      )[0];
      const lost: readonly number[] = exact.filter(({ holds }) => leads === undefined || !holds(leads)).map(
        ({ statement }) => statement,
      );
      const climb: number = Math.max(0, Vector.dot(read(0), up));
      const asks: string = exact.map(({ name, seconds, holds }) => `${name} asks for ${seconds().filter(holds).join(" or ") || "no"} seconds`).join(
        ", ",
      );
      report.tell(
        "conflict",
        [...statements, climb],
        exact.map(({ name }) => name).join(" and "),
        `No flight to the place of statement ${target.statement}, which lies ${climb} metres above the begin, has ${exact.map(({ name }) => name).join(" and ")}: ${asks}. Statement ${lost.join(" and ")} is left out.`,
        "Raise the height, or change the direction or the place.",
        lost,
      );
      if (leads !== undefined) return only(leads);
    }
    exact = [];
  }

  const turns: readonly number[] = [
    // The square of the speed is `D² / T²`, which turns where `(D²)' T = 2 D²`.
    ...list(({ square, time }) => addPolynomials(multiplyPolynomials(square.slice(1).map((
      one,
      order,
    ) => (order + 1) * one), time), square, -2)),
    ...pieces.slice(1).map(({ from: knot }) => knot),
  ].filter((seconds) => seconds > 0);
  const bounds: readonly number[] = [slow, fast].flatMap(
    (one) => (one === 0 || one === Infinity
      ? []
      : list(({ square, time }) =>
          addPolynomials(square, multiplyPolynomials(time, time), -one * one),
        )),
  );
  const marks: readonly number[] = [
    0,
    ...[...new Set([...bounds, ...turns])].filter((seconds) => seconds > 0).sort((
      a,
      b,
    ) => a - b),
    Infinity,
  ];
  const admits = (seconds: number): boolean => speed(seconds) >= slow &&
    speed(seconds) <= fast &&
    exact.every((
    { holds },
  ) => holds(seconds));
  const inside: readonly boolean[] = marks.slice(1).map((to, index) =>
    admits(to === Infinity ? 2 * marks[index] + 1 : (marks[index] + to) / 2),
  );
  let first: number = inside.indexOf(true);
  if (first < 0) {
    // A range may be a single second: that of the one speed which is asked, or the slowest begin.
    const single: number | undefined = marks.find((seconds) => seconds > 0 && seconds < Infinity
      && speed(seconds) >= slow * (1 - ROUNDING) && speed(seconds) <= fast * (1 + ROUNDING) && exact.every((
        { holds },
      ) => holds(seconds)));
    if (single !== undefined) return only(single);
    if (turns.length === 0) return stays();
    const best: number = turns.reduce((one, other) => (speed(other) < speed(one)
      ? other
      : one));
    if (speed(best) > fast) {
      report.tell(
        "conflict",
        [...statements, speed(best), best],
        `at most ${fast} metres per second`,
        `The place of statement ${target.statement} is reached with no less than ${speed(best)} metres per second, in ${best} seconds. This speed is taken.`,
        "Allow this speed, or bring the place nearer.",
        speeds,
      );
      return only(best);
    }
    const last: number = turns.reduce((one, other) => (speed(other) > speed(one)
      ? other
      : one));
    report.tell(
      "conflict",
      [...statements, speed(last), last],
      `at least ${slow} metres per second`,
      `The place of statement ${target.statement} is reached with no more than ${speed(last)} metres per second, in ${last} seconds. This speed is taken.`,
      "Allow this speed, or move the place farther away.",
      speeds,
    );
    return only(last);
  }
  const several: boolean = inside.some(
    (one, index) => one && index > first && !inside[index - 1],
  );
  const least: number = marks[first];
  while (inside[first + 1]) ++first;
  const most: number = marks[first + 1];
  const prefers: number = [least, ...turns.filter((seconds) => seconds > least && seconds < most), most]
    .filter((seconds) => seconds > 0).reduce((best, seconds) => (speed(seconds) < speed(best) ? seconds : best));
  // From the place itself it gets there the slower the sooner, so no begin is the slowest one.
  if (
    least === 0 &&
    rests &&
    (prefers === Infinity ||
    speed(prefers) >= leaves)
  )
    return stays();
  if (prefers === Infinity) {
    const seconds: number = Math.max(least, ASSUMED);
    report.tell(
      "missing",
      [...statements, seconds],
      "a speed or a second",
      `Nothing pulls the body, so the slower it leaves the later it is at the place of statement ${target.statement}, and no begin is the slowest. ${seconds} seconds are assumed.`,
      "State its speed or the second at which it arrives.",
    );
    return { least, most, prefers: seconds, several };
  }
  return { least, most, prefers, several };
}

/** Seconds of a flight that nothing pulls and whose speed nobody stated. A guess, which the finding names. */
const ASSUMED: number = 1;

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
