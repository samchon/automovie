import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { namesPart } from "../loose-simulation/namesPart";
import type { IRoom } from "./IRoom";
import { boxAt } from "./boxAt";

/**
 * Tell whether two things can be at one place at one second and do something to each other there.
 *
 * Streams the already-sorted box time arrays of `one` and `other` together with the contact
 * window endpoints in linear time, advancing box indices with cursors and returning on the
 * first overlapping non-passing interval.
 */
export function canMeet(
  one: IRoom,
  other: IRoom,
  contacts: readonly AutoMoviePhysicsLooseSimulation.IContact[],
): boolean {
  const start: number = Math.max(one.during.start, other.during.start);
  const end: number = Math.min(one.during.end, other.during.end);
  if (start > end) return false;
  const named: AutoMoviePhysicsLooseSimulation.IContact[] = [];
  for (let i: number = 0; i < contacts.length; ++i) {
    const contact: AutoMoviePhysicsLooseSimulation.IContact = contacts[i]!;
    if (
      (concerns(contact.a, one.part) && concerns(contact.b, other.part)) ||
      (concerns(contact.a, other.part) && concerns(contact.b, one.part))
    )
      named.push(contact);
  }
  if (start === end)
    return reachesAt(one, other, start) && !passes(named, one.part, other.part, start);

  // Collect only contact endpoints strictly inside (start, end).
  const contactTimes: number[] = [];
  for (let i: number = 0; i < named.length; ++i) {
    const { during } = named[i]!;
    if (during.start > start && during.start < end) contactTimes.push(during.start);
    if (during.end > start && during.end < end) contactTimes.push(during.end);
  }
  if (contactTimes.length > 1) contactTimes.sort((a, b) => a - b);

  const timesA: Float64Array | null = one.boxes ? one.boxes.times : null;
  const timesB: Float64Array | null = other.boxes ? other.boxes.times : null;
  const boxesA: Float64Array | null = one.boxes ? one.boxes.boxes : null;
  const boxesB: Float64Array | null = other.boxes ? other.boxes.boxes : null;
  const lenA: number = timesA ? timesA.length : 0;
  const lenB: number = timesB ? timesB.length : 0;
  const wide: number = one.wide + other.wide;

  // Position stream cursors at the first knot strictly greater than `start`.
  let idxA: number = timesA ? upperBound(timesA, start) : 0;
  let idxB: number = timesB ? upperBound(timesB, start) : 0;
  let idxC: number = 0;
  // Track the active box segment covering the current midpoint.
  let segA: number = idxA > 0 ? Math.min(idxA - 1, Math.max(0, lenA - 2)) : 0;
  let segB: number = idxB > 0 ? Math.min(idxB - 1, Math.max(0, lenB - 2)) : 0;

  let prev: number = start;
  while (prev < end) {
    let next: number = end;
    while (idxA < lenA && timesA![idxA]! <= prev) ++idxA;
    while (idxB < lenB && timesB![idxB]! <= prev) ++idxB;
    while (idxC < contactTimes.length && contactTimes[idxC]! <= prev) ++idxC;
    if (idxA < lenA && timesA![idxA]! < next) next = timesA![idxA]!;
    if (idxB < lenB && timesB![idxB]! < next) next = timesB![idxB]!;
    if (idxC < contactTimes.length && contactTimes[idxC]! < next) next = contactTimes[idxC]!;
    const mid: number = (prev + next) / 2;

    let overlap: boolean = true;
    if (
      timesA !== null &&
      boxesA !== null &&
      lenA >= 2 &&
      mid >= timesA[0]! &&
      mid <= timesA[lenA - 1]! &&
      timesB !== null &&
      boxesB !== null &&
      lenB >= 2 &&
      mid >= timesB[0]! &&
      mid <= timesB[lenB - 1]!
    ) {
      while (segA + 2 < lenA && timesA[segA + 1]! <= mid) ++segA;
      while (segB + 2 < lenB && timesB[segB + 1]! <= mid) ++segB;
      const offA: number = 6 * segA;
      const offB: number = 6 * segB;
      overlap =
        boxesA[offA]! - wide <= boxesB[offB + 3]! &&
        boxesB[offB]! - wide <= boxesA[offA + 3]! &&
        boxesA[offA + 1]! - wide <= boxesB[offB + 4]! &&
        boxesB[offB + 1]! - wide <= boxesA[offA + 4]! &&
        boxesA[offA + 2]! - wide <= boxesB[offB + 5]! &&
        boxesB[offB + 2]! - wide <= boxesA[offA + 5]!;
    }
    if (overlap && !passes(named, one.part, other.part, mid)) return true;
    prev = next;
  }
  return false;
}

/** First index in sorted `times` whose value is strictly greater than `target`. */
function upperBound(times: Float64Array, target: number): number {
  let low: number = 0;
  let high: number = times.length;
  while (low < high) {
    const mid: number = (low + high) >> 1;
    if (times[mid]! <= target) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Whether a group of a statement names a thing, a part of it, or all of its body. */
function concerns(
  group: readonly AutoMoviePhysicsLooseSimulation.IPart[],
  { body, link, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): boolean {
  return group.some((part) => namesPart([{ body: part.body, link: part.link, loose: part.loose }], { body, link, loose }))
    || (link === null &&
      loose === null &&
      group.some((part) => part.body === body));
}

/**
 * Whether everything of both goes through each other without a force. Of the statements that hold at
 * the second the last one counts, as in the simulation. One about a part alone frees no more than it.
 */
function passes(
  named: readonly AutoMoviePhysicsLooseSimulation.IContact[],
  one: AutoMoviePhysicsLooseSimulation.IPart,
  other: AutoMoviePhysicsLooseSimulation.IPart,
  second: number,
): boolean {
  for (let i: number = named.length - 1; i >= 0; --i) {
    const { a, b, during, response, resists } = named[i]!;
    if (second < during.start || second >= during.end) continue;
    if (response !== "passes" || (resists ?? 0) > 0) return false;
    if (
      (namesPart(a, one) &&
      namesPart(b, other)) ||
      (namesPart(a, other) &&
      namesPart(b, one))
    )
      return true;
  }
  return false;
}

function reachesAt(one: IRoom, other: IRoom, second: number): boolean {
  const first: Float64Array | null = boxAt(one.boxes, second);
  const last: Float64Array | null = boxAt(other.boxes, second);
  if (!first || !last) return true;
  const wide: number = one.wide + other.wide;
  return (
    first[0]! - wide <= last[3]! && last[0]! - wide <= first[3]! &&
    first[1]! - wide <= last[4]! && last[1]! - wide <= first[4]! &&
    first[2]! - wide <= last[5]! && last[2]! - wide <= first[5]!
  );
}
