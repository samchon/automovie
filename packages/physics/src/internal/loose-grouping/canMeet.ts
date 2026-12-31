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
  // Inspect windows only after the first possible spatial meeting. Contact
  // boundaries split overlapping stretches without subdividing empty ones.
  let named: AutoMoviePhysicsLooseSimulation.IContact[] | undefined;
  const contactTimes: number[] = [];
  let at: number = 0;
  function reacts(from: number, to: number): boolean {
    if (!contacts.length) return true;
    if (named === undefined) {
      named = [];
      for (const contact of contacts) {
        if (
          (concerns(contact.a, one.part) && concerns(contact.b, other.part)) ||
          (concerns(contact.a, other.part) && concerns(contact.b, one.part))
        ) {
          const { during } = contact;
          if (during.end <= from || during.start > end) continue;
          named.push(contact);
          if (during.start > from && during.start < end) contactTimes.push(during.start);
          if (during.end > from && during.end < end) contactTimes.push(during.end);
        }
      }
      if (contactTimes.length > 1) contactTimes.sort((a, b) => a - b);
    }
    if (!passes(named, one.part, other.part, from)) return true;
    while (at < contactTimes.length && contactTimes[at]! < to) {
      const second: number = contactTimes[at++]!;
      if (second > from && !passes(named, one.part, other.part, second)) return true;
      while (at < contactTimes.length && contactTimes[at] === second) ++at;
    }
    return false;
  }
  if (start === end) return reachesAt(one, other, start) && reacts(start, end);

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
  let prev: number = start;
  while (prev < end) {
    let next: number = end;
    while (idxA < lenA && timesA![idxA]! <= prev) ++idxA;
    while (idxB < lenB && timesB![idxB]! <= prev) ++idxB;
    if (idxA < lenA && timesA![idxA]! < next) next = timesA![idxA]!;
    if (idxB < lenB && timesB![idxB]! < next) next = timesB![idxB]!;
    // Each cursor points just past the start of this stretch. A rounded
    // midpoint can land in the next stretch when knots are adjacent.
    const a = idxA > 0 && idxA < lenA ? boxesA : null;
    const b = idxB > 0 && idxB < lenB ? boxesB : null;
    if (overlap(a, 6 * (idxA - 1), b, 6 * (idxB - 1), wide) &&
      reacts(prev, next)) return true;
    prev = next;
  }
  return false;
}

/** First index in sorted `times` whose value is strictly greater than `target`. */
function upperBound(times: Float64Array, target: number): number {
  let low: number = 0;
  let high: number = times.length;
  while (low < high) {
    const mid: number = Math.floor((low + high) / 2);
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
  return group.some((part) => part.body === body && (
    (part.link === null && part.loose === null) ||
    (link === null && loose === null) ||
    (part.link === link && part.loose === loose)
  ));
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
  return overlap(first, 0, last, 0, one.wide + other.wide);
}

/** An absent solid cannot touch even an unbounded or unlocated part. */
function overlap(
  first: Float64Array | null,
  a: number,
  last: Float64Array | null,
  b: number,
  wide: number,
): boolean {
  if (first && first.length < a + 6) first = null;
  if (last && last.length < b + 6) last = null;
  if (first && first[a] === Infinity && first[a + 3] === -Infinity) return false;
  if (last && last[b] === Infinity && last[b + 3] === -Infinity) return false;
  if (!first || !last) return true;
  return (
    first[a]! - wide <= last[b + 3]! && last[b]! - wide <= first[a + 3]! &&
    first[a + 1]! - wide <= last[b + 4]! && last[b + 1]! - wide <= first[a + 4]! &&
    first[a + 2]! - wide <= last[b + 5]! && last[b + 2]! - wide <= first[a + 5]!
  );
}
