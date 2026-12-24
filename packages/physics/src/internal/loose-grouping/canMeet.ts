import type { AutoMoviePhysicsLooseGrouping } from "../../services/AutoMoviePhysicsLooseGrouping";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { namesPart } from "../loose-simulation/namesPart";
import type { IRoom } from "./IRoom";

/** Tell whether two things can be at one place at one second and do something to each other there. */
export function canMeet(
  one: IRoom,
  other: IRoom,
  contacts: readonly AutoMoviePhysicsLooseSimulation.IContact[],
): boolean {
  const [start, end]: [number, number] = [
    Math.max(one.during.start, other.during.start),
    Math.min(one.during.end, other.during.end),
  ];
  if (start > end) return false;
  const named: readonly AutoMoviePhysicsLooseSimulation.IContact[] = contacts.filter((
    { a, b },
  ) =>
    (concerns(a, one.part) && concerns(b, other.part)) || (concerns(a, other.part) && concerns(b, one.part)));
  const knots: readonly number[] = [...new Set([
    start, end, ...(one.boxes?.times ?? []), ...(other.boxes?.times ?? []), ...named.flatMap((
      { during },
    ) => [during.start, during.end]),
  ])].filter((second) => second >= start && second <= end).sort((a, b) => a - b);
  const seconds: readonly number[] = knots.length === 1
    ? knots
    : knots.slice(1).map((second, k) => (knots[k] + second) / 2);
  return seconds.some(
    (second) => reaches(one, other, second) && !passes(named, one.part, other.part, second),
  );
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
  for (const { a, b, during, response, resists } of [...named].reverse()) {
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

function reaches(one: IRoom, other: IRoom, second: number): boolean {
  const [first, last]: readonly (Float64Array | null)[] = [
    boxAt(one.boxes, second),
    boxAt(other.boxes, second),
  ];
  if (!first || !last) return true;
  const wide: number = one.wide + other.wide;
  return [0, 1, 2].every(
    (axis) => first[axis] - wide <= last[3 + axis] && last[axis] - wide <= first[3 + axis],
  );
}

function boxAt(
  boxes: AutoMoviePhysicsLooseGrouping.IBoxes | null,
  second: number,
): Float64Array | null {
  if (
    !boxes ||
    !(second >=
    boxes.times[0]) ||
    second > boxes.times[boxes.times.length -
    1]
  )
    return null;
  let [low, high]: [number, number] = [0, boxes.times.length - 1];
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (boxes.times[middle] <= second) low = middle;
    else high = middle;
  }
  return boxes.boxes.subarray(6 * low, 6 * low + 6);
}
