import type { ILooseCase } from "./ILooseCase";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addForce } from "./addForce";
import { crossPart } from "./crossPart";

/**
 * Write the resistance of cords to a bend.
 *
 * Two neighbouring pieces with the directions `d` and `e` hold the energy `k (1 - d e)`,
 * which is `k` times half the squared angle between them for a small one. With `k` as the
 * stiffness over the length around the point the sum is that of an elastic rod.
 *
 * The stiffness of the system leaves out what comes from the turn of the forces. That
 * changes the number of rounds and not the answer.
 *
 * @reference Bergou, Wardetzky, Robinson, Audoly and Grinspun, Discrete elastic rods, ACM
 *   TOG 27(3), 2008, section 4.2: energy of a bend at a point of a straight rod.
 */
export function writeBends(
  { bends }: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
): void {
  const block: Float64Array = new Float64Array(9);
  for (const [a, b, c, stiffness] of bends) {
    const ends: readonly number[] = [a, b, c];
    const first: readonly number[] = [0, 1, 2].map(
      (axis) => places[3 * b + axis] - places[3 * a + axis],
    );
    const second: readonly number[] = [0, 1, 2].map(
      (axis) => places[3 * c + axis] - places[3 * b + axis],
    );
    const [long, wide]: [number, number] = [
      Math.sqrt(first[0] * first[0] + first[1] * first[1] + first[2] * first[2]),
      Math.sqrt(
        second[0] * second[0] + second[1] * second[1] + second[2] * second[2],
      ),
    ];
    const d: readonly number[] = first.map((one) => one / long);
    const e: readonly number[] = second.map((one) => one / wide);
    const even: number = d[0] * e[0] + d[1] * e[1] + d[2] * e[2];
    const push: readonly number[] = d.map(
      (one, axis) => (-stiffness * (e[axis] - even * one)) / long,
    );
    const lift: readonly number[] = e.map(
      (one, axis) => (stiffness * (d[axis] - even * one)) / wide,
    );
    addForce(system.forces, a, push, 1);
    addForce(system.forces, b, push, -1);
    addForce(system.forces, b, lift, -1);
    addForce(system.forces, c, lift, 1);

    const near: readonly number[] = crossPart(d[0], d[1], d[2]).map(
      (one) => one / long,
    );
    const far: readonly number[] = crossPart(e[0], e[1], e[2]).map(
      (one) => one / wide,
    );
    const slopes: readonly (readonly number[])[] = [
      near.map((one) => -one),
      near.map((one, k) => one + far[k]),
      far.map((one) => -one),
    ];
    for (const [row, own] of slopes.entries())
      for (const [column, other] of slopes.entries()) {
        for (let x: number = 0; x < 3; ++x)
          for (let y: number = 0; y < 3; ++y)
            block[3 * x +
              y] =
              own[3 *
              x] * other[y] + own[3 * x +
              1] * other[3 +
              y] + own[3 * x +
              2] * other[6 +
              y];
        addBlock(
          system,
          system.points[ends[row]],
          system.points[ends[column]],
          block,
          stiffness,
        );
      }
  }
}
