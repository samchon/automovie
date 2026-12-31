import { readSize } from "../influence/readSize";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseSystem } from "./ILooseSystem";
import { loadEnd } from "./loadEnd";
import { ownsImpulse } from "./ownsImpulse";
import { readEnd } from "./readEnd";
import { readWay } from "./readWay";

/**
 * Turn cords about their own line by the moments that are stated at places on them.
 *
 * The points of a cord bear what turns it across its line, as `pushPoints` gives it to them. The rest twists the
 * pieces at the place where a link holds their twist, and so reaches that link through the cord. Where none does, the
 * root of the body bears it, whose turn the axes of the place follow. A cord has no inertia about its line, so a push of
 * one second goes to the root at once.
 *
 * @param second End of the step. What jumps there counts as it was before.
 * @param shoved The second of the pushes that the step gives, and the seconds over which it gives them, or `null`.
 * @returns What links receive.
 */
export function twistCords(
  one: ILooseCase,
  { twists, rigids, right, elimination: { starts } }: Pick<ILooseSystem, "twists" | "rigids" | "right" | "elimination">,
  places: Float64Array,
  states: Float64Array,
  second: number,
  shoved: {
    readonly second: number;
    readonly length: number;
    readonly places: Float64Array;
    readonly rigids: Float64Array;
  } | null,
): readonly ILooseLoad[] {
  const { pushes, pieces, clamps, gripped } = one;
  const loads: ILooseLoad[] = [];
  function give(
    load: ILooseLoad,
    moment: readonly [number, number, number],
  ): void {
    loads.push({ ...load, moment });
    if (load.rigid < 0) return;
    for (let axis: number = 0; axis < 3; ++axis)
      right[starts[rigids[load.rigid]] + 3 + axis] += moment[axis];
  }
  for (const { law, at, axes } of pushes) {
    if (law.moment === null) continue;
    const { statement, during: { start, end } } = law;
    if (law.type === "impulse"
      ? shoved === null || !ownsImpulse(one.props.interval.start, shoved.second, start)
      : second <= start || second > end)
      continue;
    const jump = law.type === "impulse" ? shoved : null;
    const time = jump?.second ?? second;
    const side = jump ? "right" : "left";
    const points = jump?.places ?? places;
    const bodies = jump?.rigids ?? states;
    const size: number = readSize(law.size, time, side) / (jump?.length ?? 1);
    const known: ILooseEndReading = readEnd(one, at, points, bodies, time, side);
    const frame: Float64Array = readEnd(one, axes, points, bodies, time, side).frame!;
    const push = {
      statement,
      force: turnVector(
        frame,
        law.type === "force" ? law.force : law.impulse,
        size,
      ),
      moment: turnVector(frame, law.moment, size),
      point: known.place,
    };
    for (
      const { cord, ...load } of
      loadEnd(one, at, push, points, bodies, time, known, side)
    ) {
      // What carries the place by itself gets its share as a rigid body or as what leads.
      if (!cord) continue;
      const own: readonly number[] = law.type === "impulse"
        ? []
        : [...gripped].filter((piece) =>
            cord.includes(pieces[2 * piece]) &&
            cord.includes(pieces[2 * piece + 1]) &&
            (twists[piece] >= 0 || clamps.some((clamp) => clamp.piece === piece)));
      const [x, y, z]: readonly number[] = load.moment!;
      const rest: [number, number, number] = [x, y, z];
      for (const piece of own) {
        const { unit } = readWay(
          places,
          pieces[2 * piece],
          pieces[2 * piece + 1],
        );
        const about: number = (x * unit[0] +
          y * unit[1] +
          z * unit[2]) /
          own.length;
        for (let axis: number = 0; axis < 3; ++axis)
          rest[axis] -= about * unit[axis];
        if (twists[piece] >= 0) {
          right[starts[twists[piece]]] += about;
          continue;
        }
        const { mover, rigid }: ILooseClamp = clamps.find(
          (clamp) => clamp.piece === piece,
        )!;
        give({ ...load, mover: rigid >= 0 ? -1 : mover, rigid }, [
          about * unit[0],
          about * unit[1],
          about * unit[2],
        ]);
      }
      give(load, rest);
    }
  }
  return loads;
}
