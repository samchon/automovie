import { readSize } from "../influence/readSize";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILoosePush } from "./ILoosePush";
import { gripEnd } from "./gripEnd";
import { ownsImpulse } from "./ownsImpulse";
import { readEnd } from "./readEnd";
import { readGrips } from "./readGrips";

/**
 * Read what the forces or the pushes of a second give the points of loose parts, each by its share of the place.
 *
 * What carries the same place and is rigid gets its share by itself.
 *
 * @param type Forces that act up to the second, newtons, with what jumps there as it was before, or pushes that happen there,
 *   newton seconds.
 * @returns Three numbers for each point, or `null` when nothing acts.
 */
export function pushPoints(
  one: ILooseCase,
  type: ILoosePush["law"]["type"],
  places: Float64Array,
  states: Float64Array,
  second: number,
): Float64Array | null {
  const acting: readonly ILoosePush[] = one.pushes.filter(
    ({ law: { type: own, during: { start, end } } }) =>
      own === type &&
      (type === "impulse"
        ? ownsImpulse(one.props.interval.start, second, start)
        : second > start && second <= end),
  );
  if (acting.length === 0) return null;
  const out: Float64Array = new Float64Array(3 * one.masses.length);
  const side: "left" | "right" = type === "force" ? "left" : "right";
  for (const { law, at, axes } of acting) {
    const known: ILooseEndReading = readEnd(one, at, places, states, second, side);
    const frame: Float64Array = readEnd(
      one,
      axes,
      places,
      states,
      second,
      side,
    ).frame!;
    const size: number = readSize(law.size, second, side);
    const { grips } = gripEnd(
      one,
      null,
      at,
      1,
      known.place,
      places,
      states,
      second,
      known,
      side,
    );
    const way: readonly number[] = [
      ...turnVector(frame, law.type === "force" ? law.force : law.impulse, size),
      ...(law.moment ? turnVector(frame, law.moment, size) : [0, 0, 0]),
    ];
    for (const { point, numbers } of readGrips(grips, way))
      if (point >= 0)
        for (let axis: number = 0; axis < 3; ++axis)
          out[3 * point + axis] += numbers[axis];
  }
  return out;
}
