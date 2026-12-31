import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightTime } from "./IFlightTime";

/**
 * Find how long a body flies over a way under its weight alone.
 *
 * With the way `D`, the weight `g` and the time `T` it leaves with `D / T - g T / 2`. So a highest place, a direction
 * and a place on the way each give the time by one root. A speed `V` bounds it by both roots
 * of `g² T⁴ / 4 - (V² + D g) T² + D² = 0`, and the slowest begin of all needs `sqrt(2 D / g)`. Of the
 * two ranges that a least speed leaves that of the flat way counts.
 *
 * Where the wishes contradict each other, the first one in the text that gives a time counts and the others are
 * told.
 */
export function timeShot(
  report: IFindingReport,
  { way, pass, lift, gravity, vertical, wishes, statement, tolerance }: IQuestion,
): IShot {
  const weight: number = AutoMovieGeometryVector3.length(gravity);
  const up: IAutoMovieVector3 = weight === 0
    ? { x: 0, y: 0, z: 0 }
    : AutoMovieGeometryVector3.scale(gravity, -1 / weight);
  const flat = (one: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.addScaled(
    one,
    up,
    -AutoMovieGeometryVector3.dot(one, up),
  );
  const far: number = AutoMovieGeometryVector3.length(way);
  const climb: number = AutoMovieGeometryVector3.dot(way, up);
  const level: IAutoMovieVector3 = flat(way);
  /** The speed with which it leaves for a time. */
  const leave = (seconds: number): IAutoMovieVector3 => (seconds > 0
    ? AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(way, 1 / seconds), gravity, -seconds / 2)
    : { x: 0, y: 0, z: 0 });

  /** Whether it goes straight up and down, and at which share of its time it is beside the place on its way. */
  const plumb: boolean = weight > 0 &&
    AutoMovieGeometryVector3.length(level) <= tolerance &&
    AutoMovieGeometryVector3.length(flat(pass ?? way)) <= tolerance;
  const long: number = AutoMovieGeometryVector3.dot(level, level);
  const share: number = pass && !plumb && long > 0
    ? Math.min(1, Math.max(0, AutoMovieGeometryVector3.dot(flat(pass), level) / long))
    : 0;
  let projected: number | null = null;
  const only = (seconds: number): IShot => answer({
    least: seconds,
    most: seconds,
    prefers: seconds,
    several: false,
  });
  const answer = (time: IFlightTime): IShot => {
    const rise: number = AutoMovieGeometryVector3.dot(leave(time.prefers), up);
    const top: number = pass ? AutoMovieGeometryVector3.dot(pass, up) : 0;
    return {
      ...time,
      projected: projected === null ? null : [projected, share * projected],
      passes: plumb
        ? Math.max(0, rise - Math.sqrt(Math.max(0, rise * rise - 2 * weight * top))) / weight
        : share * time.prefers,
    };
  };

  type Exact = Exclude<AutoMoviePhysicsFlight.IWish, { readonly type: "speed" }>;
  /** The time that one wish alone asks for, or `null` when it tells none. */
  function solve(wish: Exact): number | null {
    if (weight === 0) return null;
    if (wish.type === "height") {
      const above: number = wish.above + lift;
      const high: number = AutoMovieGeometryVector3.dot(way, vertical.up);
      return vertical.weight > 0 && above > 0 && above >= high - tolerance
        ? Math.sqrt((2 * above) / vertical.weight) + Math.sqrt((2 * Math.max(0, above - high)) / vertical.weight)
        : null;
    }
    if (wish.type === "direction") {
      const across = (one: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.addScaled(
        one,
        wish.direction,
        -AutoMovieGeometryVector3.dot(one, wish.direction),
      );
      const pull: IAutoMovieVector3 = across(gravity);
      const square: number = AutoMovieGeometryVector3.dot(pull, pull);
      const seconds: number = Math.sqrt(
        Math.max(
          0,
          square === 0 ? 0 : (2 * AutoMovieGeometryVector3.dot(across(way), pull)) / square,
        ),
      );
      return seconds > 0 && holds(wish, seconds) ? seconds : null;
    }
    if (wish.type !== "place" || !pass) return null;
    const top: number = AutoMovieGeometryVector3.dot(pass, up);
    if (plumb)
      return top > Math.max(0, climb)
        ? Math.sqrt((2 * top) / weight) + Math.sqrt((2 * (top - climb)) / weight)
        : null;
    const above: number = top - share * climb;
    if (share <= 0 || share >= 1 || above <= 0) return null;
    const seconds: number = Math.sqrt(
      (2 * above) / (weight * share * (1 - share)),
    );
    if (holds(wish, seconds)) return seconds;
    // A moving waypoint can cross the flight plane before arrival. Its
    // projection supplies trial times, never an accepted pass.
    projected = seconds;
    return null;
  }
  /** Whether a flight of this time does what is stated. */
  function holds(wish: Exact, seconds: number): boolean {
    if (seconds <= 0) return false;
    const speed: IAutoMovieVector3 = leave(seconds);
    if (wish.type === "height") {
      const rises: number = AutoMovieGeometryVector3.dot(speed, vertical.up);
      return vertical.weight > 0 && Math.abs((rises * Math.abs(rises)) / (2 * vertical.weight) - wish.above - lift) <= tolerance;
    }
    const rise: number = AutoMovieGeometryVector3.dot(speed, up);
    if (wish.type === "direction") {
      const along: number = AutoMovieGeometryVector3.dot(speed, wish.direction);
      return along > 0 &&
        AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(speed, wish.direction, -along)) * seconds <= tolerance;
    }
    if (wish.type !== "place" || !pass) return true;
    const top: number = AutoMovieGeometryVector3.dot(pass, up);
    if (plumb)
      return (Math.max(0, rise) * rise) / (2 * weight) >= top - tolerance &&
        top >= Math.min(0, climb) - tolerance;
    const part: number = weight > 0
      ? share
      : far > 0
        ? Math.min(1, Math.max(0, AutoMovieGeometryVector3.dot(pass, way) / (far * far)))
        : 0;
    return AutoMovieGeometryVector3.distance(
      AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.scale(way, part),
        up,
        (weight * seconds * seconds * part * (1 - part)) / 2,
      ),
      pass,
    ) <= tolerance;
  }
  const name = (wish: Exact): string => (wish.type === "height"
    ? `a highest place ${wish.above} metres above the begin`
    : wish.type === "direction"
      ? "the stated direction"
      : "a place on the way above the straight line to the last one");

  let [slow, fast]: [number, number] = [0, Infinity];
  for (const wish of wishes)
    if (wish.type === "speed")
      [slow, fast] = [Math.max(slow, wish.least), Math.min(fast, wish.most)];
  const speeds: readonly number[] = wishes.filter(({ type }) => type === "speed").map(
    (wish) => wish.statement,
  );
  const exact: readonly Exact[] = wishes.filter(
    (wish) => wish.type !== "speed",
  );
  const own: readonly number[] = exact.map((wish) => wish.statement);
  /** Tell the wishes that a flight of some time does not do. */
  const drop = (lost: readonly Exact[], seconds: number): void => {
    if (lost.length === 0) return;
    const names: readonly number[] = lost.map((wish) => wish.statement);
    report.tell(
      "conflict",
      [statement, ...names, seconds],
      lost.map(name).join(" and "),
      `The flight to the place of statement ${statement} lasts ${seconds} seconds and leaves with ${AutoMovieGeometryVector3.length(leave(seconds))} metres per second, which is not what statement ${names.join(" and ")} asks for. Statement ${names.join(" and ")} is left out.`,
      "Drop one of the statements, or move one of the places.",
      names,
    );
  };

  const leads = exact.map((wish) => ({ wish, seconds: solve(wish) })).find(
    ({ seconds }) => seconds !== null,
  );
  let open: readonly Exact[] = exact;
  if (leads) {
    projected = null;
    const seconds: number = leads.seconds!;
    const speed: number = AutoMovieGeometryVector3.length(leave(seconds));
    const same: number = tolerance / seconds;
    if (speed >= slow - same && speed <= fast + same) {
      drop(
        exact.filter((wish) => wish !== leads.wish && !holds(wish, seconds)),
        seconds,
      );
      return only(seconds);
    }
    // Of two statements that contradict each other the first in the text counts.
    const slows: boolean = wishes.findIndex(({ type }) => type === "speed") <
      wishes.indexOf(leads.wish);
    const lost: readonly number[] = slows ? own : speeds;
    report.tell(
      "conflict",
      [statement, ...own, ...speeds, speed, seconds],
      `a speed from ${slow} to ${fast} metres per second`,
      `The way that is stated begins with ${speed} metres per second and lasts ${seconds} seconds. Statement ${lost.join(" and ")} is left out.`,
      "Widen the speed, or free the direction, the height or the place on the way.",
      lost,
    );
    if (!slows) {
      drop(
        exact.filter((wish) => wish !== leads.wish && !holds(wish, seconds)),
        seconds,
      );
      return only(seconds);
    }
    open = [];
  }
  const range: IFlightTime = findRange();
  drop(
    open.filter((wish) => !holds(wish, range.prefers)),
    range.prefers,
  );
  return answer(range);

  /** The times that the speed admits. */
  function findRange(): IFlightTime {
    if (far <= tolerance) {
      if (slow > 0 && weight > 0)
        return {
          least: (2 * slow) / weight,
          most: (2 * fast) / weight,
          prefers: (2 * slow) / weight,
          several: false,
        };
      report.tell(
        "range",
        [statement],
        "a place that it has to get to",
        `The body is at the place of statement ${statement} when it leaves, so nothing tells when it shall come back to it. Its flight there takes no time.`,
        "State the second at which it arrives, or how high it rises on the way.",
      );
      return { least: 0, most: 0, prefers: 0, several: false };
    }
    if (weight === 0) {
      const least: number = far / fast;
      if (slow > 0)
        return { least, most: far / slow, prefers: far / slow, several: false };
      const prefers: number = Math.max(least, ASSUMED);
      report.tell(
        "missing",
        [statement, ...speeds, prefers],
        "a speed or a second",
        `Nothing pulls the body, so the slower it leaves the later it is at the place of statement ${statement}, and no begin is the slowest. ${prefers} seconds are assumed.`,
        "State its speed or the second at which it arrives.",
      );
      return { least, most: Infinity, prefers, several: false };
    }
    const slowest: number = Math.sqrt((2 * far) / weight);
    const least: number = AutoMovieGeometryVector3.length(leave(slowest));
    if (least > fast + tolerance / slowest) {
      report.tell(
        "conflict",
        [statement, ...speeds, least, slowest],
        `at most ${fast} metres per second`,
        `The place of statement ${statement} is reached with no less than ${least} metres per second, in ${slowest} seconds. This speed is taken.`,
        "Allow this speed, or bring the place nearer.",
        speeds,
      );
      return {
        least: slowest,
        most: slowest,
        prefers: slowest,
        several: false,
      };
    }
    /** Both times at which it leaves with a speed. */
    const bound = (speed: number): readonly [number, number] => {
      if (speed === Infinity) return [0, Infinity];
      const middle: number = speed * speed + AutoMovieGeometryVector3.dot(way, gravity);
      const late: number = Math.sqrt(
        2 * (middle + Math.sqrt(Math.max(0, middle * middle - weight * weight * far * far))),
      ) / weight;
      return [(2 * far) / (weight * late), late];
    };
    const [early, late] = bound(Math.max(fast, least));
    if (slow <= least)
      return { least: early, most: late, prefers: slowest, several: false };
    const [before] = bound(slow);
    return { least: early, most: before, prefers: before, several: true };
  }
}

/**
 * Fixed film-second fallback (`1 s`) used only when neither gravity nor an
 * initial speed sets a physical time scale; always reported via a `"missing"`
 * finding in `report.tell`.
 */
const ASSUMED: number = 1;

/** The time of a flight, and that at which it is at the place on its way. */
interface IShot extends IFlightTime {
  /** Trial arrival and pass times for leading a waypoint off the flight plane. */
  readonly projected: readonly [number, number] | null;

  /** Seconds after the begin. */
  readonly passes: number;
}

/** What a flight is timed by. */
interface IQuestion {
  /** From the begin of the centre of mass to its end, metres. */
  readonly way: IAutoMovieVector3;

  /** From its begin to the place on the way, or `null` for none. The wish with a place is that one. */
  readonly pass: IAutoMovieVector3 | null;

  /** Metres that a stated highest place is raised to make up for what forces take. */
  readonly lift: number;

  readonly gravity: IAutoMovieVector3;

  /** Height follows the original vertical, even under a sideways field. */
  readonly vertical: { readonly up: IAutoMovieVector3; readonly weight: number };

  /** What is stated beside the last place, in the order of the text. */
  readonly wishes: readonly AutoMoviePhysicsFlight.IWish[];

  /** Number of the statement of the last place. */
  readonly statement: number;

  /** Greatest distance that counts as met, metres. */
  readonly tolerance: number;
}
