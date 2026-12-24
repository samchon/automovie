import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { measurePieces } from "./measurePieces";
import { meetPieces } from "./meetPieces";
import { namePart } from "./namePart";
import { namesPart } from "./namesPart";
import { readBase } from "./readBase";

/**
 * Refuse a step in which cords do what is not computed here: part, or meet each other.
 *
 * Two cords are followed over the whole way of the step, so thin ones cannot pass each other
 * between its begin and its end. Two pieces that share a point or stand next to each other bend
 * against each other and do not meet.
 *
 * @param before Places of all points at the begin of the step. The same as in the state when
 *   only that one is asked for.
 * @param begin Second of the begin.
 * @param second Second of the state.
 */
export function checkCords(
  given: ILooseCase,
  before: Float64Array,
  { places, bases }: Pick<ILooseState, "places" | "bases">,
  begin: number,
  second: number,
): IAutoMovieStagingResult<null> {
  const { props: { contacts }, cords, pieces, lengths } = given;
  // A strain that stayed counts too, so a cord that yields is not drawn out without an end.
  if (cords.some(({ cord }) => cord.breaks !== undefined)) {
    const [long, short]: readonly Float64Array[] = [places, readBase(given, bases, second)].map((all) => measurePieces(pieces, all));
    for (const { cord, start, pieces: own } of cords)
      for (let piece: number = start; piece < start + own; ++piece) {
        const strain: number = long[piece] / short[piece] - 1;
        // @todo Part the cord here and go on with one point more.
        if (cord.breaks !== undefined && strain > cord.breaks)
          return refuseInfluence(LOOSE, "unsupported", [second, strain], `a strain of at most ${cord.breaks}`, `Cord "${cord.id}" parts at second ${second} at piece ${piece - start}, and a cord is not parted here yet.`, "Pull it less, or declare no bound.");
      }
  }

  /** The box around both ends of the way of some points: three least and three greatest numbers. */
  function boxOf(points: readonly number[], radius: number): readonly number[] {
    const [least, most]: [number[], number[]] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (const all of [before, places])
      for (const point of points)
        for (let axis: number = 0; axis < 3; ++axis) {
          least[axis] = Math.min(least[axis], all[3 * point + axis] - radius);
          most[axis] = Math.max(most[axis], all[3 * point + axis] + radius);
        }
    return [...least, ...most];
  }
  function apart(a: readonly number[], b: readonly number[]): boolean {
    return a[0] > b[3] || b[0] > a[3] || a[1] > b[4] || b[1] > a[4] || a[2] > b[5] || b[2] > a[5];
  }
  const boxes: readonly (readonly number[])[] = cords.map(({ first, count, cord: { radius } }) => boxOf(Array.from({ length: count }, (_, k) => first + k), radius));
  const small: readonly (readonly number[])[] = cords.flatMap(({ start, pieces: own, cord: { radius } }) =>
    Array.from({ length: own }, (_, k) => boxOf([pieces[2 * (start + k)], pieces[2 * (start + k) + 1]], radius)));
  for (const [i, one] of cords.entries())
    for (let j: number = i; j < cords.length; ++j) {
      const other = cords[j];
      if (apart(boxes[i], boxes[j])) continue;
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
      for (let a: number = one.start; a < one.start + one.pieces; ++a) {
        if (apart(small[a], boxes[j])) continue;
        for (let b: number = i === j ? a + 1 : other.start; b < other.start + other.pieces; ++b) {
          if (apart(small[a], small[b])) continue;
          // So near along the cord that even a straight one holds both within its width.
          if (i === j) {
            const forth: number = along[b] - along[a] - lengths[a];
            const back: number = one.cord.closed ? whole - along[b] - lengths[b] + along[a] : Infinity;
            if (Math.min(forth, back) <= (near * Math.PI) / 2) continue;
          }
          // @todo Let cords push each other, with one more block for each pair.
          const share: number | null = meetPieces(before, places, [pieces[2 * a], pieces[2 * a + 1]], [pieces[2 * b], pieces[2 * b + 1]], near);
          if (share === null) continue;
          const at: number = begin + share * (second - begin);
          return refuseInfluence(LOOSE, "unsupported", [at, a - one.start, b - other.start], "cords that stay apart or pass each other", `At second ${at} ${namePart(one.part)} meets ${i === j ? "itself" : namePart(other.part)}, and cords do not push each other here yet.`, "State that the two pass each other, or keep them apart.");
        }
      }
    }
  return { success: true, value: null };
}
