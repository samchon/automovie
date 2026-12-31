import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import type { IFrameBound } from "../influence/IFrameBound";
import { boundMove } from "../influence/boundMove";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseInroad } from "./ILooseInroad";
import type { ILoosePair } from "./ILoosePair";
import type { ILoosePointSide } from "./ILoosePointSide";
import type { ILooseState } from "./ILooseState";
import { boundPointWay } from "./boundPointWay";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";

/**
 * Find where a point first goes through a led solid on the cubics between two states, and bound how deep all others go in.
 *
 * A point counts as going through from half of the way to the middle of the solid on, since behind the middle the nearest
 * side is no longer the one by which it came in.
 *
 * In the axes of a solid a point goes along the line between two of its places but for the bow of its way, which its
 * greatest acceleration there bounds. The distance from a solid changes by no more than the way. A convex solid also lies
 * behind the plane through its nearest place, so a point that only slides along it needs no short times. A time in which
 * the bound lies more than the tolerance below what is read is halved.
 *
 * What overlaps at the begin may stay as deep as it is there.
 *
 * @param pairs Single points with led solids.
 * @param start Second of the first state.
 * @param end Second of the other one, behind it.
 * @param width Seconds that are not halved any more, above 0.
 * @param known What is read already at both states, by the number of the pair. Only distances themselves are taken
 *   from it, since a bound may have been read for a shorter way.
 */
export function findInroad(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  from: Pick<ILooseState, "places" | "speeds" | "marks">,
  to: Pick<ILooseState, "places" | "speeds">,
  start: number,
  end: number,
  width: number,
  known: Readonly<Record<"begun" | "ended", ReadonlyMap<number, ILoosePointSide>>>,
): {
  /** The first points that go through, or may do so, or `null` where it is proved that none does. */
  readonly inroad: ILooseInroad | null;

  /** Metres that no other point goes deeper than. 0 where that is within the tolerance. */
  readonly depth: number;

  /** What is read at the first and at the second state, by the number of the pair. */
  readonly begun: ReadonlyMap<number, ILoosePointSide>;
  readonly ended: ReadonlyMap<number, ILoosePointSide>;
} {
  const { links, solids, movers, carriers, radii, distance } = one;
  if (!links || pairs.length === 0) return { inroad: null, depth: 0, ...known };
  const length: number = end - start;
  const led: readonly number[] = [...new Set(pairs.map(({ solid }) => carriers[solid]!))];
  /** Seconds between which no movement of a solid has a knot. */
  const marks: readonly number[] = [
    ...new Set([
      start,
      ...led.flatMap((mover) => listFrameSeconds(movers[mover]!.move, start, end)).filter(
        (second) => second > start && second < end,
      ),
      end,
    ]),
  ].sort((a, b) => a - b);
  const paces: ReadonlyMap<number, readonly IFrameBound[]> = new Map(
    led.map((mover) => [
      mover,
      marks.slice(1).map((mark, index) => boundMove(movers[mover]!.move, marks[index]!, mark)),
    ]),
  );
  const begun: ReadonlyMap<number, Float64Array> = framesAt(start, "right");

  const rows: IRow[] = [];
  let near: number = 0;
  for (const pair of pairs) {
    one.work?.debit("operations");
    const { item, solid } = pair;
    const mover: number = carriers[solid]!;
    const pace = boundPointWay(from, to, item, length);
    const at: ILoosePointSide["at"] = enter(begun.get(mover)!, from.places, item);
    let lever: number = upperHypot3(at[0], at[1], at[2]);
    let travel: number = 0;
    for (const [index, bound] of paces.get(mover)!.entries()) {
      const way = measureWay(pace, bound, lever, upperSum(marks[index + 1]!, -marks[index]!));
      travel = upperSum(travel, way.most);
      lever = way.reach;
    }
    const keep: number = Math.max(solids[solid]!.clearance, radii[item]!);
    const [x, y, z, radius]: readonly number[] = [0, 1, 2, 3].map((k) => links.balls[4 * solid + k]!);
    const away: number = Math.sqrt((at[0] - x!) * (at[0] - x!) + (at[1] - y!) * (at[1] - y!) + (at[2] - z!) * (at[2] - z!));
    if (lowerSum(away * (1 - SPARE), -upperSum(radius!, keep)) > travel) continue;
    near = Math.max(near, upperSum(travel, distance));
    const through: number = (keep + solids[solid]!.inner) / 2;
    rows.push({
      pair, mover, pace, through,
      tolerance: Math.min(distance, through / 2),
      isConvex: links.links[solid]!.solids.length === 1 && Boolean(links.cores[solid]?.[0]),
      allowed: 0, out: null, in: null, passes: false,
    });
  }
  if (rows.length === 0) return { inroad: null, depth: 0, ...known };

  let looks: number = 0;
  let depth: number = 0;
  const laid: readonly ILoosePointSide[] = lookBeside(known.begun, start, "right", begun);
  let sides: readonly ILoosePointSide[] = laid;
  for (const [k, row] of rows.entries()) {
    // A lower bound may lie below 0 where both only touch.
    row.allowed = Math.max(0, from.marks.get(row.pair.slot)?.sunk ?? 0, -sides[k]!.near);
    row.out = sides[k]!;
  }
  for (const [index, mark] of marks.slice(1).entries()) {
    const next: readonly ILoosePointSide[] = mark === end
      ? lookBeside(known.ended, end, "left")
      : look(rows, mark, "left");
    search(rows, sides, next, index);
    sides = next;
  }

  /** Those that go through, by the last second at which they are known to be out. */
  const passing: readonly IRow[] = rows.filter(({ passes }) => passes).sort(
    (a, b) => a.out!.second - b.out!.second,
  );
  let entry: number = Infinity;
  for (const row of passing) {
    if (row.out!.second > entry) break;
    // Its distance falls below the tolerance between both, so its sign there tells the half.
    while (row.in!.second - row.out!.second > width) {
      const middle: number = row.out!.second + (row.in!.second - row.out!.second) / 2;
      const [side]: readonly ILoosePointSide[] = look([row], middle, "left");
      if (isOut(row, side!)) row.out = side!;
      else row.in = side!;
    }
    entry = Math.min(entry, row.out!.second);
  }
  return {
    depth,
    inroad: passing.length === 0 ? null : {
      second: entry,
      pairs: passing.filter(({ out }) => out!.second <= entry + width).map(({ pair, out }) => ({ pair, normal: out!.normal })),
    },
    begun: bySlot(laid),
    ended: bySlot(sides),
  };

  function bySlot(all: readonly ILoosePointSide[]): ReadonlyMap<number, ILoosePointSide> {
    return new Map(all.map((side, k) => [rows[k]!.pair.slot, side]));
  }

  /** Read only what is not read already at one of both states. */
  function lookBeside(
    told: ReadonlyMap<number, ILoosePointSide>,
    second: number,
    side: "left" | "right",
    frames?: ReadonlyMap<number, Float64Array>,
  ): readonly ILoosePointSide[] {
    const missing: readonly IRow[] = rows.filter(({ pair }) => !told.get(pair.slot)?.exact);
    if (missing.length === 0) return rows.map(({ pair }) => told.get(pair.slot)!);
    const read: Iterator<ILoosePointSide> = look(missing, second, side, frames).values();
    return rows.map(({ pair }) => {
      const one: ILoosePointSide | undefined = told.get(pair.slot);
      return one?.exact ? one : read.next().value!;
    });
  }

  /** Search a time without a knot, its earlier half first. */
  function search(
    all: readonly IRow[],
    before: readonly ILoosePointSide[],
    after: readonly ILoosePointSide[],
    index: number,
  ): void {
    const [first, last]: [number, number] = [before[0]!.second, after[0]!.second];
    const middle: number = first + (last - first) / 2;
    const isLast: boolean = last - first <= width || looks >= MOST_LOOKS || middle <= first || middle >= last;
    const open: number[] = [];
    for (const [k, row] of all.entries()) {
      if (row.passes) continue;
      one.work?.debit("operations");
      const [had, has]: [ILoosePointSide, ILoosePointSide] = [before[k]!, after[k]!];
      const least: number = boundLeast(row, paces.get(row.mover)![index]!, had, has);
      const read: number = Math.min(0, had.near + row.allowed, has.near + row.allowed);
      if (!isLast && least < read - row.tolerance) {
        open.push(k);
        continue;
      }
      if (isOut(row, had)) [row.out, row.in] = [had, null];
      if (row.in === null && !isOut(row, has)) row.in = has;
      if (least <= -row.through) {
        row.passes = true;
        row.in ??= has;
      } else if (least < -distance) depth = Math.max(depth, -least);
    }
    if (open.length === 0) return;
    one.work?.debit("operations");
    const own: readonly IRow[] = open.map((k) => all[k]!);
    const between: readonly ILoosePointSide[] = look(own, middle, "left");
    search(own, open.map((k) => before[k]!), between, index);
    search(own, between, open.map((k) => after[k]!), index);
  }

  /** Whether a point is out of its solid to within the tolerance, beside what it overlapped. */
  function isOut({ allowed, tolerance }: IRow, { near: least }: ILoosePointSide): boolean {
    return least + allowed >= -tolerance;
  }

  /** Bound from below the distance between two readings, with what overlapped at the begin added. */
  function boundLeast(
    { allowed, pace, isConvex }: IRow,
    led: IFrameBound,
    before: ILoosePointSide,
    after: ILoosePointSide,
  ): number {
    // Nothing can be read there, or nothing bounds how deep it was.
    if (before.near === Infinity || after.near === Infinity) return Infinity;
    if (allowed === Infinity || after.near === -Infinity) return -Infinity;
    const [had, has]: [number, number] = [lowerSum(before.near, allowed), lowerSum(after.near, allowed)];
    const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => after.at[axis]! - before.at[axis]!);
    const lever: number = upperHypot3(before.at[0], before.at[1], before.at[2]);
    const { most, bow, spare } = measureWay(pace, led, lever, upperSum(after.second, -before.second));
    const way: number = Math.min(most, upperSum(upperSum(upperHypot3(x!, y!, z!), 2 * bow), spare));
    const least: number = lowerSum(lowerSum(had, has), -way) / 2;
    if (!isConvex) return least;
    const off: number = upperSum(bow, spare);
    /** The same from the plane at one of both ends. */
    const behind = ({ exact, normal }: ILoosePointSide, own: number, sign: 1 | -1): number =>
      exact
        ? lowerSum(lowerSum(own, Math.min(0, sign * (normal[0] * x! + normal[1] * y! + normal[2] * z!))), -off)
        : -Infinity;
    return Math.max(least, behind(before, had, 1), behind(after, has, -1));
  }

  function look(
    all: readonly IRow[],
    second: number,
    side: "left" | "right",
    frames: ReadonlyMap<number, Float64Array> = framesAt(second, side),
  ): readonly ILoosePointSide[] {
    ++looks;
    const release = one.work?.reserve(from.places.byteLength);
    try {
      const places: Float64Array = from.places.slice();
      if (second >= end) places.set(to.places);
      else if (second > start) {
        const u: number = (second - start) / length;
        const rest: number = 1 - u;
        for (const { pair: { item } } of all)
          for (let at: number = 3 * item; at < 3 * item + 3; ++at)
            places[at] =
              rest * rest * (1 + 2 * u) * from.places[at]! +
              u * u * (3 - 2 * u) * to.places[at]! +
              u * rest * length * (rest * from.speeds[at]! - u * to.speeds[at]!);
      }
      const read = readPairs(one, all.map(({ pair }) => pair), places, NO_RIGIDS, second, near);
      return all.map(({ pair: { item }, mover }, k): ILoosePointSide => {
        const { near: least, exact, normal: { x, y, z } } = read[k]!;
        const frame: Float64Array = frames.get(mover)!;
        return { second, near: least, exact, at: enter(frame, places, item), normal: turnInto(frame, 0, x, y, z) };
      });
    } finally {
      release?.();
    }
  }

  function framesAt(second: number, side: "left" | "right"): ReadonlyMap<number, Float64Array> {
    return new Map(led.map((mover) => [mover, readMover(movers[mover]!, null, second, side)]));
  }
}

/**
 * Bound the way of a point in the axes of a solid over a time without a knot.
 *
 * @param pace Bounds of the point in the world.
 * @param led Those of the solid.
 * @param lever Metres of the point from the origin of the solid at the begin.
 */
function measureWay(
  { speed, acceleration }: IRow["pace"],
  led: IFrameBound,
  lever: number,
  seconds: number,
): {
  /** Metres of the way. */
  readonly most: number;
  /** Metres by which it leaves the line between its ends. */
  readonly bow: number;
  /** Metres that rounding adds to its places. */
  readonly spare: number;
  /** Metres of the point from the origin of the solid at any second of it. */
  readonly reach: number;
} {
  const goes: number = upperSum(speed, led.speed);
  const reach: number = upperSum(lever, upperProduct(goes, seconds));
  const slips: number = upperSum(goes, upperProduct(led.turning, reach));
  // In turning axes both accelerations count, that of the turning, its square, and twice the turning times the speed there.
  const rate: number = upperSum(
    upperSum(
      upperSum(acceleration, led.acceleration),
      upperProduct(upperSum(led.twist, upperProduct(led.turning, led.turning)), reach),
    ),
    upperProduct(2 * led.turning, slips),
  );
  const spare: number = upperProduct(8 * SPARE, upperSum(led.reach, reach));
  return {
    most: upperSum(upperProduct(slips, seconds), spare),
    bow: upperProduct(rate, upperProduct(seconds, seconds)) / 8,
    spare,
    reach,
  };
}

/** Write a point in the axes of a frame. */
function enter(
  frame: Float64Array,
  places: Float64Array,
  point: number,
): [number, number, number] {
  return turnInto(
    frame,
    0,
    places[3 * point]! - frame[0]!,
    places[3 * point + 1]! - frame[1]!,
    places[3 * point + 2]! - frame[2]!,
  );
}

/** A point beside a solid that it can reach. */
interface IRow {
  readonly pair: ILoosePair;

  /** Number of what carries the solid. */
  readonly mover: number;

  /** Bounds of the point in the world. */
  readonly pace: ReturnType<typeof boundPointWay>;

  /** Metres of depth from which on it counts as going through. */
  readonly through: number;

  /** Metres that count as nothing beside that. */
  readonly tolerance: number;

  /** Whether the solid lies behind the plane through its place nearest to the point. */
  readonly isConvex: boolean;

  /** Metres by which it overlapped at the begin. */
  allowed: number;

  /** The last reading at which it was out, and the first one behind that at which it was in. */
  out: ILoosePointSide | null;
  in: ILoosePointSide | null;

  /** Whether it goes through, or may do so. */
  passes: boolean;
}

/** Nothing that follows has a rigid body. */
const NO_RIGIDS: Float64Array = new Float64Array(0);

/** Readings of one frame behind which no time is halved any more. The bounds then count as they are. */
const MOST_LOOKS: number = 64;
