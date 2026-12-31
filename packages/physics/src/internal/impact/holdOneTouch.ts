import type { IImpactAim } from "./IImpactAim";
import { STILL } from "./STILL";
import { eliminateRows } from "./eliminateRows";
import { prepareContact } from "./prepareContact";
import { solveTouch } from "./solveTouch";

/**
 * Try the branch on which one of two frictional contacts sticks.
 *
 * With the sticking rows first, write the mobility as [A B, Bᵀ C]. Their target speeds give
 * p = A⁻¹(target - v) - A⁻¹ B q. Thus the other touch has mobility C - Bᵀ A⁻¹ B and can use
 * the single-contact solve even if both touches together have a redundant direction. The caller
 * must still test both friction disks and both normal speeds in the original system.
 *
 * @returns A trial impulse, or null if the held rows are dependent or the other solve is unresolved.
 */
export function holdOneTouch(
  inverse: Float64Array,
  speeds: Float64Array,
  held: IImpactAim,
  other: IImpactAim,
): Float64Array | null {
  const size: number = speeds.length;
  const a: number = held.contact.row;
  const b: number = other.contact.row;
  const matrix = new Float64Array(9);
  const rights = new Float64Array(12);
  for (let i: number = 0; i < 3; ++i) {
    rights[4 * i] = (i === 0 ? held.aim : 0) - speeds[a + i]!;
    for (let j: number = 0; j < 3; ++j) {
      matrix[3 * i + j] = inverse[(a + i) * size + a + j]!;
      rights[4 * i + 1 + j] = -inverse[(a + i) * size + b + j]!;
    }
  }
  const { solution, spare } = eliminateRows(matrix, rights, 3, 4);
  if (spare.length) return null;
  const incoming: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < 3; ++i) {
    const row: number = (b + i) * size;
    incoming[i] = speeds[b + i]!;
    for (let j: number = 0; j < 3; ++j) matrix[3 * i + j] = inverse[row + b + j]!;
    for (let k: number = 0; k < 3; ++k) {
      const by: number = inverse[row + a + k]!;
      incoming[i]! += by * solution[4 * k]!;
      for (let j: number = 0; j < 3; ++j) matrix[3 * i + j]! += by * solution[4 * k + 1 + j]!;
    }
  }
  const reduced = prepareContact(b, matrix, 0, other.contact);
  if (reduced.normal <= 0) return null;
  const residual = { max: 0 };
  const slide = solveTouch(reduced, incoming, other.aim, other.fixed, residual);
  if (residual.max > STILL) return null;
  const pushes = new Float64Array(size);
  pushes.set(slide, b);
  for (let i: number = 0; i < 3; ++i) {
    pushes[a + i] = solution[4 * i]!;
    for (let j: number = 0; j < 3; ++j) pushes[a + i]! += solution[4 * i + 1 + j]! * slide[j]!;
  }
  return pushes;
}
