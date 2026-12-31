import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseState } from "./ILooseState";
import type { ILooseTouch } from "./ILooseTouch";
import { multiplyTurns } from "./multiplyTurns";
import { prepareNearing } from "./prepareNearing";
import { preparePointTravel } from "./preparePointTravel";
import { readFrameTurn } from "./readFrameTurn";
import { readTurn } from "./readTurn";
import { upperLooseTravel } from "./upperLooseTravel";

/**
 * Find the greatest way that something goes against a surface in a step, over its distance
 * from it and what it may sink in. Above 1 it may have gone through unseen.
 *
 * Of a piece of a cord every place between both ends counts.
 *
 * @param near The pairs of cords with their distance at the begin, those of solids, and how far both were looked for.
 * @param before Places of points and rigid bodies at the begin.
 * @param after The same at the end.
 * @param frames The link of each solid at the begin and at the end.
 * @param start First second of the step.
 * @param finish Last second of the step.
 * @param travel Existing upper bound on relative travel, when the broadphase needed it.
 * @param touches Contacts already answered at the end, by pair slot.
 */
export function measureWay(
  one: ILooseCase,
  near: { readonly near: number; readonly pairs: readonly { readonly pair: ILoosePair; readonly gap: number }[]; readonly meets: readonly Pick<ILooseGap, "meet" | "gap">[] },
  before: Pick<ILooseState, "places" | "speeds" | "rigids" | "marks">,
  after: Pick<ILooseState, "places" | "speeds" | "rigids">,
  frames: readonly (readonly [Float64Array, Float64Array])[],
  start: number,
  finish: number,
  travel?: number,
  touches?: readonly ILooseTouch[],
): number {
  const { solids, rigids, cords, links, masses } = one;
  const motion = near.pairs.length ? preparePointTravel(one, before, after, frames, start, finish) : null;
  /** Way of a place against a solid. */
  function apart(
    solid: number,
    from: readonly number[],
    to: readonly number[],
  ): number {
    const [begin, end] = frames[solid];
    const [a, b] = [
      turnInto(
        begin,
        0,
        from[0] - begin[0],
        from[1] - begin[1],
        from[2] - begin[2],
      ),
      turnInto(end, 0, to[0] - end[0], to[1] - end[1], to[2] - end[2]),
    ];
    return upperHypot3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  let most: number = 0;
  let answered: Set<number> | undefined;
  /** Lower endpoint gaps. A tied point can be absent even when it is close. */
  const gaps: Map<number, number> = new Map();
  for (const { pair: { points, solid }, gap } of near.pairs)
    if (points.length === 1) gaps.set(solid * masses.length + points[0]!, gap);
  /** Way of a point against a solid. */
  function wayOf(solid: number, point: number): number {
    const way = motion!.travel(solid, point);
    if (way < Infinity) return way;
    travel ??= prepareNearing(one, before, start, finish, {
      first: 0, last: one.strung, rigids: true,
    })(after);
    return travel;
  }
  for (const { pair: { points, solid, cord, rule, slot }, gap } of near.pairs) {
    if (rule.kind === "passes" || before.marks.get(slot)?.mark === 2) continue;
    const full: number = cords[cord].radius;
    if (gap <= 0) {
      // A contact at both ends can still bow through a thin wall.
      for (const point of points) {
        const bow: number = motion!.bow(solid, point);
        most = Math.max(most, upperDiv(bow < Infinity ? bow : wayOf(solid, point), lowerSum(full, solids[solid].inner)));
      }
      continue;
    }
    // A shallow chord near an edge need not cross a whole cord radius.
    // Keep the existing through-passage check on a resolved contact.
    if (full > one.distance && touches?.length)
      answered ??= new Set(touches.map(({ pair }) => pair.slot));
    const radius: number = answered?.has(slot) ? full : Math.min(full, one.distance);
    const [a, b]: readonly number[] = points;
    if (b === undefined) {
      most = Math.max(most, upperDiv(wayOf(solid, a!), lowerSum(gap, radius)));
      continue;
    }
    // A place of a piece goes no farther than the same share of the ways of both ends. It is as far from the solid as the
    // whole piece at least, and as an end less the length between both.
    const [goes, gone]: [number, number] = [wayOf(solid, a!), wayOf(solid, b)];
    const [first, last]: readonly number[] = [a!, b].map((point) => gaps.get(solid * masses.length + point) ?? gap);
    const size: number = upperLooseTravel(before.places, 3 * a!, before.places, 3 * b);
    // Between intersections of the three affine lower gaps the ratio
    // of travel to clearance is monotone. Enclose each intersection
    // separately so that a rounded share cannot skip a narrow maximum.
    function check(low: number, high: number): void {
      if (high < 0 || low > 1) return;
      const left = upperSum(1, -Math.max(0, low));
      const right = Math.min(1, high);
      const way = upperSum(upperProduct(left, goes), upperProduct(right, gone));
      const free = Math.max(
        gap,
        lowerSum(first, -upperProduct(right, size)),
        lowerSum(last, -upperProduct(left, size)),
      );
      most = Math.max(most, upperDiv(way, lowerSum(free, radius)));
    }
    if (size === 0 || !(size < Infinity && first < Infinity && last < Infinity)) {
      most = Math.max(most, upperDiv(Math.max(goes, gone), lowerSum(gap, radius)));
      continue;
    }
    check(0, 0);
    check(1, 1);
    // Solve for a share or for its complement. A negative numerator
    // places the breakpoint outside the piece.
    function crossing(low: number, high: number, reverse: boolean): void {
      if (high < 0 || low > size) return;
      const a = low <= 0 ? 0 : Math.max(0, AutoMovieGeometryMath.adjacentFloat64(low / size, false));
      const b = high >= size ? 1 : upperDiv(high, size);
      if (reverse) check(lowerSum(1, -b), upperSum(1, -a));
      else check(a, b);
    }
    crossing(lowerSum(first, -gap), upperSum(first, -gap), false);
    crossing(lowerSum(last, -gap), upperSum(last, -gap), true);
    const low = lowerSum(lowerSum(first, -last), size);
    const high = upperSum(upperSum(first, -last), size);
    crossing(
      low <= 0 ? 0 : Math.max(0, AutoMovieGeometryMath.adjacentFloat64(low / 2, false)),
      high <= 0 ? 0 : upperProduct(high, 0.5),
      false,
    );
  }
  for (const { meet: { a, b }, gap } of near.meets) {
    if (gap <= 0) continue;
    const { shape, reach } = rigids[solids[a].rigid];
    const at: number = STATE * solids[a].rigid;
    const [x0, y0, z0, radius] = links!.balls.subarray(4 * a, 4 * a + 4);
    // Where something moves inside the body its centre of mass is no fixed place of the solid, so the ball around the solid is followed.
    const [from, to]: readonly (readonly number[])[] = shape.firm
      ? [before.rigids, after.rigids].map((all) => [
          ...all.subarray(at, at + 3),
        ])
      : frames[a].map((frame) => readPoint(frame, 0, { x: x0, y: y0, z: z0 }));
    const [first, last]: readonly (readonly [number, number, number, number])[] = [0, 1].map(
      (side) => {
        const [x, y, z, w] = readFrameTurn(frames[b][side]);
        return multiplyTurns([-x, -y, -z, w], readFrameTurn(frames[a][side]));
      },
    );
    const [x, y, z, w] = first;
    const [u, v, s] = readTurn(multiplyTurns(last, [-x, -y, -z, w]));
    const turned: number = (shape.firm ? reach : radius) *
      Math.sqrt(u * u + v * v + s * s);
    most =
      Math.max(most, (apart(b, from, to) + turned) / (gap + solids[a].inner + solids[b].inner));
  }
  // An indeterminate ratio cannot exclude a passage.
  return most < Infinity ? most : Infinity;
}
