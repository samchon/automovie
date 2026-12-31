import { turnInto } from "../influence/turnInto";
import type { ILooseBeside } from "./ILooseBeside";
import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseState } from "./ILooseState";
import type { ILooseStop } from "./ILooseStop";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";

/**
 * Push points out of the solids in which they lie, once and by the shortest way.
 *
 * What overlapped at the begin may stay as deep as it then was, as cloth on a body whose solids are a little too wide.
 *
 * @param pairs The points with the solids that they meet.
 * @param places Three numbers for each point. They are changed.
 * @param known What each pair keeps, with how far it may overlap. Absent at the begin, where nothing is pushed.
 * @param beside Sides of led solids from which points came, on another side of which none is pushed out. It takes the
 *   readings of those that are not moved here.
 * @returns The same with what each pair still overlaps, and the greatest depth that is left.
 */
export function keepOut(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  second: number,
  known: ILooseState["marks"] | null,
  beside?: ILooseBeside,
): Pick<ILooseState, "marks"> & { readonly depth: number } {
  const begun: Float64Array = places.slice();
  /** Pairs that a side of the solid keeps, whose nearest way out does not count. */
  const stopped: Set<number> = new Set();
  const marks: ILooseState["marks"] = new Map();
  for (const [slot, mark] of known ??
    [])
    if (mark.mark !== 0) marks.set(slot, { ...mark, sunk: 0 });
  const readings = readPairs(
    one,
    pairs,
    places,
    new Float64Array(0),
    second,
    one.distance,
  );
  if (readings.length === 0) return { marks, depth: 0 };
  /** Metres that a point went along the way out of a solid since the distances were read. */
  function wentOut(index: number): number {
    const { item } = pairs[index];
    const { normal: { x, y, z } } = readings[index];
    return x * (places[3 * item] - begun[3 * item]) +
      y * (places[3 * item + 1] - begun[3 * item + 1]) +
      z * (places[3 * item + 2] - begun[3 * item + 2]);
  }
  for (const [index, { item, slot }] of pairs.entries()) {
    const { distance, normal: { x, y, z } } = readings[index];
    const depth: number = -distance;
    const stop: ILooseStop | undefined = beside?.stops.get(slot);
    if (stop && stopAt(index, stop)) {
      stopped.add(index);
      const mark = known?.get(slot);
      if (mark && mark.sunk > 0) marks.set(slot, mark);
      continue;
    }
    if (depth <= 0) continue;
    const sunk: number = known
      ? Math.min(known.get(slot)?.sunk ?? 0, depth)
      : depth;
    if (sunk > 0)
      marks.set(slot, { mark: 0, anchor: [0, 0, 0], ...marks.get(slot), sunk });
    const out: number = depth - sunk - wentOut(index);
    if (out <= 0) continue;
    places[3 * item] += out * x;
    places[3 * item + 1] += out * y;
    places[3 * item + 2] += out * z;
  }
  const depth: number = readings.reduce(
    (most, { distance }, index) => (distance < 0 && !stopped.has(index)
      ? Math.max(most, -distance - wentOut(index))
      : most),
    0,
  );
  if (beside) handSides(beside.sides);
  return { marks, depth };

  /** Hand on the distances themselves of the points that are still where they were read. */
  function handSides(sides: ILooseBeside["sides"]): void {
    const frames: Map<number, Float64Array> = new Map();
    for (const [index, { item, solid, slot }] of pairs.entries()) {
      const { near, exact, normal: { x, y, z } } = readings[index]!;
      if (!exact || [0, 1, 2].some((axis) => places[3 * item + axis] !== begun[3 * item + axis])) continue;
      const mover: number = one.carriers[solid]!;
      let frame: Float64Array | undefined = frames.get(mover);
      if (frame === undefined) {
        frame = readMover(one.movers[mover]!, null, second, "left");
        frames.set(mover, frame);
      }
      sides.set(slot, {
        second, near, exact,
        at: turnInto(frame, 0, places[3 * item]! - frame[0]!, places[3 * item + 1]! - frame[1]!, places[3 * item + 2]! - frame[2]!),
        normal: turnInto(frame, 0, x, y, z),
      });
    }
  }

  /** Bring a point back that is beyond the side from which it came. A point that this side still faces goes the shortest way. */
  function stopAt(index: number, { normal, offset }: ILooseStop): boolean {
    const { item, solid } = pairs[index]!;
    const { distance, normal: { x, y, z } } = readings[index]!;
    const frame: Float64Array = readMover(one.movers[one.carriers[solid]!]!, null, second, "left");
    const out: readonly number[] = [0, 1, 2].map((row) =>
      frame[3 + 3 * row]! * normal[0] + frame[4 + 3 * row]! * normal[1] + frame[5 + 3 * row]! * normal[2],
    );
    if (distance < 0 && x * out[0]! + y * out[1]! + z * out[2]! > 0) return false;
    const below: number = offset - out.reduce(
      (sum, way, axis) => sum + way * (places[3 * item + axis]! - frame[axis]!),
      0,
    );
    if (below <= 0) return false;
    for (let axis: number = 0; axis < 3; ++axis) places[3 * item + axis]! += below * out[axis]!;
    return true;
  }
}
