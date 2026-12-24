import { pushRod } from "../influence/pushRod";
import { readAcceleration } from "../influence/readAcceleration";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseWetting } from "./ILooseWetting";
import { addBlock } from "./addBlock";
import { addForce } from "./addForce";
import { crossPart } from "./crossPart";
import { readMover } from "./readMover";

/**
 * Write weight, fields, the lift and the drag of fluids, and what the speeds need.
 *
 * A fluid pushes a piece across itself by the speed of its middle against the stream, and
 * bears it by the weight of the volume that it takes. A cylinder that speeds up across
 * itself moves its own volume of the fluid along, which is one more mass of it.
 *
 * @param old Places that a point would have at the end if it came to rest at once.
 * @param drive Speeds that nothing has changed.
 * @param length Seconds that turn a way from `old` into a speed.
 * @reference Lamb, Hydrodynamics, 6th edition, 1932, article 68: the mass that moves along with a
 *   cylinder.
 */
export function writeWeights(
  { props: { gravity }, cords, owners, masses, strung, pieces, lengths, laws, movers }: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  old: Float64Array,
  drive: Float64Array,
  length: number,
  second: number,
  wetted: readonly ILooseWetting[],
): void {
  const { points, forces } = system;
  const pulls: readonly (readonly [frame: Float64Array, law: number])[] = laws.flatMap((
    { law, mover, own },
    number,
  ) =>
    (law.type === "field" && second > law.during.start && second <= law.during.end ? [[readMover(movers[mover], own, second, "left"), number] as const] : []));
  const falls: Float64Array = new Float64Array(3 * masses.length);
  // The small steps drive sheets and volumes by themselves.
  for (const [point, mass] of masses.subarray(0, strung).entries()) {
    const fall: [number, number, number] = [gravity.x, gravity.y, gravity.z];
    for (const [frame, number] of pulls) {
      const { law, matters: reached } = laws[number];
      if (law.type !== "field" || !reached.includes(owners[point])) continue;
      const more: [number, number, number] = readAcceleration(
        law,
        second,
        frame,
        places.subarray(3 * point, 3 * point + 3),
      );
      for (let axis: number = 0; axis < 3; ++axis) fall[axis] += more[axis];
    }
    falls.set(fall, 3 * point);
    addForce(forces, point, fall, mass);
    const inert: number = mass / (length * length);
    addBlock(
      system,
      points[point],
      points[point],
      [1, 0, 0, 0, 1, 0, 0, 0, 1],
      inert,
    );
    addForce(
      forces,
      point,
      [0, 1, 2].map(
        (axis) => places[3 * point + axis] - old[3 * point + axis] - length * drive[3 * point + axis],
      ),
      -inert,
    );
  }
  for (const { law: number, piece, share, stream } of wetted) {
    const { law } = laws[number];
    if (law.type !== "fluid") continue;
    const ends: readonly number[] = [pieces[2 * piece], pieces[2 * piece + 1]];
    const { radius } = cords[owners[ends[0]]].cord;
    const wet: number = share * lengths[piece];
    const carried: number = law.density * Math.PI * radius * radius * wet;
    const way: readonly number[] = [0, 1, 2].map(
      (axis) => old[3 * ends[1] + axis] - old[3 * ends[0] + axis],
    );
    const long: number = Math.sqrt(way[0] ** 2 + way[1] ** 2 + way[2] ** 2);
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
    const drag: number = wet *
      pushRod(Math.sqrt(side[0] ** 2 + side[1] ** 2 + side[2] ** 2), 2 * radius, law.density, law.viscosity);
    for (const [k, point] of ends.entries()) {
      addForce(
        forces,
        point,
        falls.subarray(3 * point, 3 * point + 3),
        -carried / 2,
      );
      addForce(forces, point, side, -drag / 2);
      const late: readonly number[] = [0, 1, 2].map(
        (axis) => speeds[k][axis] - drive[3 * point + axis],
      );
      addForce(
        forces,
        point,
        [0, 1, 2].map(
          (row) => across[3 * row] * late[0] + across[3 * row + 1] * late[1] + across[3 * row + 2] * late[2],
        ),
        -carried / 2 / length,
      );
      addBlock(
        system,
        points[point],
        points[point],
        across,
        carried / 2 / (length * length),
      );
      for (const other of ends)
        addBlock(system, points[point], points[other], across, drag / 4 / length);
    }
  }
}
