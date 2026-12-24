import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { measurePieces } from "./measurePieces";
import { namePart } from "./namePart";
import { namesPart } from "./namesPart";
import { readBase } from "./readBase";

/**
 * Refuse a state in which cords do what is not computed here: part, or meet each other.
 *
 * Two pieces that share a point or stand next to each other bend against each other and do
 * not meet.
 */
export function checkCords(
  given: ILooseCase,
  { places, bases }: ILooseState,
  second: number,
): IAutoMovieStagingResult<null> {
  const { props: { contacts }, cords, pieces, lengths } = given;
  // A strain that stayed counts too, so a cord that yields is not drawn out without an end.
  const [long, short]: readonly Float64Array[] = [places, readBase(given, bases, second)].map((all) => measurePieces(pieces, all));
  for (const { cord, start, pieces: own } of cords)
    for (let piece: number = start; piece < start + own; ++piece) {
      const strain: number = long[piece] / short[piece] - 1;
      // @todo Part the cord here and go on with one point more.
      if (cord.breaks !== undefined && strain > cord.breaks)
        return refuseInfluence(LOOSE, "unsupported", [second, strain], `a strain of at most ${cord.breaks}`, `Cord "${cord.id}" parts at second ${second} at piece ${piece - start}, and a cord is not parted here yet.`, "Pull it less, or declare no bound.");
    }

  /** Greatest distance over which the points of a cord spread from its first one. */
  const balls: readonly (readonly [number, number, number, number])[] = cords.map(({ first, count, cord: { radius } }) => {
    let most: number = 0;
    for (let point: number = first; point < first + count; ++point)
      most = Math.max(most, [0, 1, 2].reduce((sum, axis) => sum + (places[3 * point + axis] - places[3 * first + axis]) ** 2, 0));
    return [places[3 * first], places[3 * first + 1], places[3 * first + 2], Math.sqrt(most) + radius];
  });
  for (const [i, one] of cords.entries())
    for (let j: number = i; j < cords.length; ++j) {
      const other = cords[j];
      const apart: number = [0, 1, 2].reduce((sum, axis) => sum + (balls[i][axis] - balls[j][axis]) ** 2, 0);
      if (apart > (balls[i][3] + balls[j][3]) ** 2) continue;
      const stated = [...contacts].reverse().find(({ a, b, during }) => second >= during.start && second <= during.end
        && ((namesPart(a, one.part) && namesPart(b, other.part)) || (namesPart(a, other.part) && namesPart(b, one.part))));
      if (stated?.response === "passes") continue;
      const near: number = one.cord.radius + other.cord.radius;
      const along: number[] = [];
      let whole: number = 0;
      for (let piece: number = one.start; i === j && piece < one.start + one.pieces; ++piece) {
        along[piece] = whole;
        whole += lengths[piece];
      }
      for (let a: number = one.start; a < one.start + one.pieces; ++a)
        for (let b: number = i === j ? a + 1 : other.start; b < other.start + other.pieces; ++b) {
          // So near along the cord that even a straight one holds both within its width.
          if (i === j) {
            const forth: number = along[b] - along[a] - lengths[a];
            const back: number = one.cord.closed ? whole - along[b] - lengths[b] + along[a] : Infinity;
            if (Math.min(forth, back) <= (near * Math.PI) / 2) continue;
          }
          // @todo Let cords push each other, with one more block for each pair.
          if (readDistance(places, pieces[2 * a], pieces[2 * a + 1], pieces[2 * b], pieces[2 * b + 1]) < near)
            return refuseInfluence(LOOSE, "unsupported", [second, a - one.start, b - other.start], "cords that stay apart or pass each other", `At second ${second} ${namePart(one.part)} meets ${i === j ? "itself" : namePart(other.part)}, and cords do not push each other here yet.`, "State that the two pass each other, or keep them apart.");
        }
    }
  return { success: true, value: null };
}

/**
 * Find the least distance between two straight pieces.
 *
 * @reference Ericson, Real-Time Collision Detection, 2005, section 5.1.9: closest points of
 *   two segments.
 */
function readDistance(places: Float64Array, a: number, b: number, c: number, d: number): number {
  const [p, q, r]: readonly number[][] = [[a, b], [c, d], [c, a]].map(([from, to]) => [0, 1, 2].map((axis) => places[3 * to + axis] - places[3 * from + axis]));
  function dot(u: readonly number[], v: readonly number[]): number {
    return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  }
  const [long, wide, slant, first, second]: readonly number[] = [dot(p, p), dot(q, q), dot(p, q), dot(p, r), dot(q, r)];
  const flat: number = long * wide - slant * slant;
  let s: number = flat > 0 ? Math.min(1, Math.max(0, (slant * second - first * wide) / flat)) : 0;
  let t: number = (slant * s + second) / wide;
  if (t < 0 || t > 1) {
    t = t < 0 ? 0 : 1;
    s = Math.min(1, Math.max(0, (t * slant - first) / long));
  }
  const way: readonly number[] = [0, 1, 2].map((axis) => r[axis] + s * p[axis] - t * q[axis]);
  return Math.sqrt(dot(way, way));
}
