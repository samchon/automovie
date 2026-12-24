import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsLinkTravel } from "@automovie/kinematics";

import type { IStagedFold } from "./IStagedFold";
import { stagedWay } from "./stagedWay";

/**
 * Cut an interval into the even steps at which the surface of a skin is read.
 *
 * Between two seconds that lie `h` apart a point is never further than `h² a / 8`
 * from the straight line, when `a` bounds its acceleration. With the turning speeds
 * `w` and slides `v` of the joints between both sides of a fold, their sums `W` and
 * `V`, and the levers `r` with the greatest `R`,
 *
 *     a = sum r w' + sum v' + W² R + 2 W V.
 *
 * The first two terms are changes of speed, the third is the pull toward the axes
 * and the fourth the turning of a slide. A joint that carries both sides together is
 * not on the way between them. A shape that a channel moves by up to `D` adds
 * `D |q''|`. So the step follows from the curves, for a lid as for a crane.
 *
 * The interval is cut where a value or a rate jumps, and where any body changes its
 * holder or begins or ceases to exist. A part in which the body does not exist is
 * left out.
 *
 * @param reaches Greatest displacement by a channel, metres, by its coordinate.
 * @param tolerance Metres between the skin and the line, by the greatest lever of a fold.
 * @param longest Seconds that no step exceeds.
 */
export function stagedSkinSteps({ motion, body, interval, folds, reaches, tolerance, longest }: {
  readonly motion: IAutoMovieStagedMotion;
  readonly body: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly folds: readonly IStagedFold[];
  readonly reaches: ReadonlyMap<number, number>;
  readonly tolerance: (lever: number) => number;
  readonly longest: number;
}): readonly IStagedSteps[] {
  const { rig, coordinates, exists: lives }: IAutoMovieStagedBody = motion.bodies[body]!;
  const ways = folds.map(
    (fold) => [fold, stagedWay(rig, fold.from, fold.to)] as const,
  );
  let shortest: number = longest;
  for (const [coordinate, reach] of reaches) {
    const curve: IAutoMovieStagedCurve | undefined = motion.curves[coordinates[coordinate]!];
    if (curve)
      shortest =
        Math.min(shortest, stepOf(tolerance(reach), reach * bendOf(curve)));
  }

  const changes: readonly number[] = motion.bodies.flatMap(
    ({ exists, placements }): readonly number[] =>
      [...exists, ...placements.map((placement): IAutoMovieMotionInterval => placement.interval)].flatMap(
        ({ start, end }): readonly number[] => [start, end],
      ),
  );
  const wholes: readonly IAutoMovieMotionInterval[] = cut(interval, changes).filter(
    ({ start, end }): boolean =>
      lives.some((life): boolean => life.start <= start && life.end >= end),
  );
  return wholes.flatMap((whole): readonly IStagedSteps[] => {
    const prepared: ReturnType<typeof AutoMovieKinematicsLinkTravel.prepare> =
      AutoMovieKinematicsLinkTravel.prepare({ movement: { type: "motion", motion }, bodies: Int32Array.of(body), interval: whole });
    if (!prepared.success)
      throw new Error(prepared.errors[0]!.reason, { cause: prepared.errors });
    const { jumps, knots, links, first, place, bend }: AutoMovieKinematicsLinkTravel.ITravel = prepared.value;
    const base: number = first[body]!;
    const places: Float64Array = new Float64Array(7 * links.length);
    const rates: Float64Array = new Float64Array(4 * links.length);
    return cut(whole, [...jumps]).map((part): IStagedSteps => {
      let step: number = shortest;
      for (const { start, end } of cut(part, [...knots])) {
        place(Float64Array.of(start), places);
        bend(start, end, rates);
        for (const [{ radius }, way] of ways)
          step = Math.min(step, stepOver(way, radius, end - start));
      }
      return { ...part, count: Math.max(1, Math.ceil((part.end - part.start) / step)) };
    });

    /** The longest step that a fold allows, read from the end of its way back to the begin. */
    function stepOver(
      way: ReturnType<typeof stagedWay>,
      radius: number,
      seconds: number,
    ): number {
      let [reach, lever, bent, turning, sliding]: [number, number, number, number, number] = [radius, 0, 0, 0, 0];
      for (const { link, up } of [...way].reverse()) {
        const at: number = 4 * (base + link);
        const [slide, speeding, turn, veering]: readonly [number, number, number, number] = [rates[at]!, rates[at + 1]!, rates[at + 2]!, rates[at + 3]!];
        const [a, b]: readonly [number, number] = [7 * (base + link), 7 * (base + rig.links[link]!.parent)];
        const arm: number = Math.hypot(places[a]! - places[b]!, places[a + 1]! - places[b + 1]!, places[a + 2]! - places[b + 2]!) + slide * seconds;
        // The axis goes through the lower link, so on the way up the arm lies between it and the point.
        const own: number = up ? reach + arm : reach;
        bent += own * veering + speeding;
        turning += turn;
        sliding += slide;
        if (turn > 0) lever = Math.max(lever, own);
        if (slide > 0) lever = Math.max(lever, reach + arm);
        reach += arm;
      }
      return stepOf(tolerance(lever), bent + turning * turning * lever + 2 * turning * sliding);
    }
  });

  function stepOf(error: number, acceleration: number): number {
    return acceleration > 0
      ? Math.min(longest, Math.sqrt((8 * error) / acceleration))
      : longest;
  }
}

/** An interval without a jump, in even steps. */
interface IStagedSteps extends IAutoMovieMotionInterval {
  /** Number of steps, at least 1. */
  readonly count: number;
}

/** The greatest second rate of a curve of one number. */
function bendOf({ times, coefficients }: IAutoMovieStagedCurve): number {
  let most: number = 0;
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
      coefficients,
      4 * piece,
      0,
      times[piece + 1]! - times[piece]!,
      2,
    );
    most = Math.max(most, Math.abs(least), Math.abs(greatest));
  }
  return most;
}

/** Cut an interval at the seconds inside it. An interval without length stays whole. */
function cut(
  { start, end }: IAutoMovieMotionInterval,
  seconds: readonly number[],
): readonly IAutoMovieMotionInterval[] {
  const inside: readonly number[] = [...new Set(seconds)].filter((
    second,
  ): boolean => second > start && second < end)
    .sort((a: number, b: number): number => a - b);
  const ends: readonly number[] = [start, ...inside, end];
  return ends.slice(1).map(
    (second, i): IAutoMovieMotionInterval => ({ start: ends[i]!, end: second }),
  );
}
