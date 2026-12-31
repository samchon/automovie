import type { ILooseCase } from "./ILooseCase";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";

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
  if (bends.length === 0) return;
  const { forces, points } = system;
  const block: Float64Array = new Float64Array(9);
  const s0: Float64Array = new Float64Array(9);
  const s1: Float64Array = new Float64Array(9);
  const s2: Float64Array = new Float64Array(9);
  const slopes: readonly [Float64Array, Float64Array, Float64Array] = [s0, s1, s2];
  for (let i: number = 0; i < bends.length; ++i) {
    const [a, b, c, stiffness] = bends[i]!;
    const a3: number = 3 * a;
    const b3: number = 3 * b;
    const c3: number = 3 * c;
    const f0: number = places[b3]! - places[a3]!;
    const f1: number = places[b3 + 1]! - places[a3 + 1]!;
    const f2: number = places[b3 + 2]! - places[a3 + 2]!;
    const g0: number = places[c3]! - places[b3]!;
    const g1: number = places[c3 + 1]! - places[b3 + 1]!;
    const g2: number = places[c3 + 2]! - places[b3 + 2]!;
    const long: number = Math.sqrt(f0 * f0 + f1 * f1 + f2 * f2);
    const wide: number = Math.sqrt(g0 * g0 + g1 * g1 + g2 * g2);
    const d0: number = f0 / long;
    const d1: number = f1 / long;
    const d2: number = f2 / long;
    const e0: number = g0 / wide;
    const e1: number = g1 / wide;
    const e2: number = g2 / wide;
    const even: number = d0 * e0 + d1 * e1 + d2 * e2;
    const p0: number = (-stiffness * (e0 - even * d0)) / long;
    const p1: number = (-stiffness * (e1 - even * d1)) / long;
    const p2: number = (-stiffness * (e2 - even * d2)) / long;
    const l0: number = (stiffness * (d0 - even * e0)) / wide;
    const l1: number = (stiffness * (d1 - even * e1)) / wide;
    const l2: number = (stiffness * (d2 - even * e2)) / wide;
    forces[a3]! += p0;
    forces[a3 + 1]! += p1;
    forces[a3 + 2]! += p2;
    forces[b3]! += -p0 - l0;
    forces[b3 + 1]! += -p1 - l1;
    forces[b3 + 2]! += -p2 - l2;
    forces[c3]! += l0;
    forces[c3 + 1]! += l1;
    forces[c3 + 2]! += l2;

    const na: number = points[a]!;
    const nb: number = points[b]!;
    const nc: number = points[c]!;
    if (na < 0 && nb < 0 && nc < 0) continue;

    const n0: number = (1 - d0 * d0) / long;
    const n1: number = (-d0 * d1) / long;
    const n2: number = (-d0 * d2) / long;
    const n3: number = (-d1 * d0) / long;
    const n4: number = (1 - d1 * d1) / long;
    const n5: number = (-d1 * d2) / long;
    const n6: number = (-d2 * d0) / long;
    const n7: number = (-d2 * d1) / long;
    const n8: number = (1 - d2 * d2) / long;

    const m0: number = (1 - e0 * e0) / wide;
    const m1: number = (-e0 * e1) / wide;
    const m2: number = (-e0 * e2) / wide;
    const m3: number = (-e1 * e0) / wide;
    const m4: number = (1 - e1 * e1) / wide;
    const m5: number = (-e1 * e2) / wide;
    const m6: number = (-e2 * e0) / wide;
    const m7: number = (-e2 * e1) / wide;
    const m8: number = (1 - e2 * e2) / wide;

    s0[0] = -n0; s0[1] = -n1; s0[2] = -n2;
    s0[3] = -n3; s0[4] = -n4; s0[5] = -n5;
    s0[6] = -n6; s0[7] = -n7; s0[8] = -n8;

    s1[0] = n0 + m0; s1[1] = n1 + m1; s1[2] = n2 + m2;
    s1[3] = n3 + m3; s1[4] = n4 + m4; s1[5] = n5 + m5;
    s1[6] = n6 + m6; s1[7] = n7 + m7; s1[8] = n8 + m8;

    s2[0] = -m0; s2[1] = -m1; s2[2] = -m2;
    s2[3] = -m3; s2[4] = -m4; s2[5] = -m5;
    s2[6] = -m6; s2[7] = -m7; s2[8] = -m8;

    for (let row: number = 0; row < 3; ++row) {
      const rNode: number = row === 0 ? na : row === 1 ? nb : nc;
      if (rNode < 0) continue;
      const own: Float64Array = slopes[row]!;
      for (let column: number = 0; column < 3; ++column) {
        const cNode: number = column === 0 ? na : column === 1 ? nb : nc;
        if (cNode < 0) continue;
        const other: Float64Array = slopes[column]!;
        for (let x: number = 0; x < 3; ++x) {
          const rx: number = 3 * x;
          const o0: number = own[rx]!;
          const o1: number = own[rx + 1]!;
          const o2: number = own[rx + 2]!;
          block[rx] = o0 * other[0]! + o1 * other[3]! + o2 * other[6]!;
          block[rx + 1] = o0 * other[1]! + o1 * other[4]! + o2 * other[7]!;
          block[rx + 2] = o0 * other[2]! + o1 * other[5]! + o2 * other[8]!;
        }
        addBlock(system, rNode, cNode, block, stiffness);
      }
    }
  }
}
