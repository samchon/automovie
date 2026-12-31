import { readAcceleration } from "../influence/readAcceleration";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseWetting } from "./ILooseWetting";
import { addBlock } from "./addBlock";
import { addDiagonal } from "./addDiagonal";
import { addForce } from "./addForce";
import { crossPart } from "./crossPart";
import { pushPoints } from "./pushPoints";
import { readFace } from "./readFace";
import { readLawFrame } from "./readLawFrame";

/**
 * Write weight, fields, stated forces, the lift and the drag of fluids, and what the speeds need.
 *
 * A fluid pushes a piece across itself by the speed of its middle against the stream, and
 * bears it by the weight of the volume that it takes.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param old Places that a point would have at the end if it came to rest at once.
 * @param drive Speeds that nothing has changed.
 * @param length Seconds that turn a way from `old` into a speed.
 * @param second End of the step. What jumps there counts as it was before.
 * @param kicks Newton seconds that the step gives each point, or `null`.
 */
export function writeWeights(
  one: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  states: Float64Array,
  old: Float64Array,
  drive: Float64Array,
  length: number,
  second: number,
  wetted: readonly ILooseWetting[],
  kicks: Float64Array | null,
  rate: number = length,
): void {
  const { props: { gravity }, cords, owners, masses, strung, pieces, lengths, laws } = one;
  const { points, forces } = system;
  const pulls: readonly (readonly [frame: Float64Array, law: number])[] = laws.length === 0
    ? []
    : laws.flatMap((
      pull,
      number,
    ) =>
      (pull.law.type === "field" && second > pull.law.during.start && second <= pull.law.during.end ? [[readLawFrame(one, pull, places, states, second, "left"), number] as const] : []));
  const pushes: Float64Array | null = pushPoints(
    one,
    "force",
    places,
    states,
    second,
  );
  if (pushes !== null || kicks !== null) {
    const limit: number = 3 * strung;
    for (let k: number = 0; k < limit; ++k)
      forces[k]! += (pushes?.[k] ?? 0) + (kicks?.[k] ?? 0) / rate;
  }
  const falls: Float64Array | null = wetted.length > 0
    ? new Float64Array(3 * masses.length)
    : null;
  const invStep: number = 1 / (length * rate);
  // The small steps drive sheets and volumes by themselves.
  for (let point: number = 0; point < strung; ++point) {
    const mass: number = masses[point]!;
    let fx: number = gravity.x;
    let fy: number = gravity.y;
    let fz: number = gravity.z;
    if (pulls.length > 0) {
      for (const [frame, number] of pulls) {
        const { law, matters: reached } = laws[number]!;
        if (law.type !== "field" || !reached.includes(owners[point]!)) continue;
        const more: [number, number, number] = readAcceleration(
          law,
          second,
          frame,
          places.subarray(3 * point, 3 * point + 3),
          0,
          "left",
        );
        fx += more[0];
        fy += more[1];
        fz += more[2];
      }
    }
    const at: number = 3 * point;
    if (falls !== null) {
      falls[at] = fx;
      falls[at + 1] = fy;
      falls[at + 2] = fz;
    }
    const inert: number = mass * invStep;
    forces[at]! +=
      mass * fx - inert * (places[at]! -
      old[at]! -
      length * drive[at]!);
    forces[at +
      1]! +=
      mass * fy - inert * (places[at +
      1]! -
      old[at +
      1]! -
      length * drive[at +
      1]!);
    forces[at +
      2]! +=
      mass * fz - inert * (places[at +
      2]! -
      old[at +
      2]! -
      length * drive[at +
      2]!);
    const node: number = points[point]!;
    if (node >= 0) {
      addDiagonal(system, node, 0, inert);
      addDiagonal(system, node, 1, inert);
      addDiagonal(system, node, 2, inert);
    }
  }
  if (wetted.length === 0) return;
  for (const { law: number, piece, share, stream } of wetted) {
    const { law } = laws[number];
    if (law.type !== "fluid") continue;
    const ends: readonly number[] = [pieces[2 * piece], pieces[2 * piece + 1]];
    const cord: number = owners[ends[0]];
    const { radius } = cords[cord].cord;
    const wet: number = share * lengths[piece];
    const carried: number = law.density * Math.PI * radius * radius * wet;
    const way: readonly number[] = [0, 1, 2].map(
      (axis) => old[3 * ends[1] + axis] - old[3 * ends[0] + axis],
    );
    const long: number = Math.sqrt(
      way[0] * way[0] + way[1] * way[1] + way[2] * way[2],
    );
    const across: readonly number[] = crossPart(
      way[0] / long,
      way[1] / long,
      way[2] / long,
    );
    const speeds: readonly (readonly number[])[] = ends.map((point) =>
      [0, 1, 2].map(
        (axis) => (places[3 * point + axis] - old[3 * point + axis]) / length,
      ),
    );
    const against: readonly number[] = [0, 1, 2].map(
      (axis) => (speeds[0][axis] + speeds[1][axis]) / 2 - stream[axis],
    );
    const side: readonly number[] = [0, 1, 2].map(
      (row) => across[3 * row] * against[0] + across[3 * row + 1] * against[1] + across[3 * row + 2] * against[2],
    );
    const drag: number = 0.5 *
      law.density *
      readFace(one, cord) *
      2 *
      radius *
      wet *
      Math.sqrt(side[0] * side[0] + side[1] * side[1] + side[2] * side[2]);
    for (const point of ends) {
      addForce(
        forces,
        point,
        falls!.subarray(3 * point, 3 * point + 3),
        -carried / 2,
      );
      addForce(forces, point, side, -drag / 2);
      for (const other of ends)
        addBlock(system, points[point], points[other], across, drag / 4 / length);
    }
  }
}
