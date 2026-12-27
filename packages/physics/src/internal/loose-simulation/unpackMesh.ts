import type { ILooseMesh } from "./ILooseMesh";
import { SAME } from "./SAME";

/**
 * Take the mesh of a part off the head of its memory, as `packMesh` wrote it.
 *
 * A memory comes from outside of the request, so its numbers are read as a mesh only when they are one: whole
 * counts and numbers, cells of one kind, corners among the points, and weights that make a mean.
 *
 * @returns The mesh, or `null` for that of the rig, and what stands behind it. `null` when it is none.
 */
export function unpackMesh(
  memory: Float64Array,
): { readonly mesh: ILooseMesh | null; readonly memory: Float64Array } | null {
  const size: number = memory[0];
  if (!(size >= 0) || memory.length < size + 1) return null;
  const rest: Float64Array = memory.subarray(size + 1);
  if (size === 0) return { mesh: null, memory: rest };
  const [count, corners, cells, sides, laid, parted]: ArrayLike<number> & Iterable<number> = memory.subarray(
    1,
    1 + COUNTS,
  );
  if (size !== COUNTS + corners + cells + 6 * count + 5 * sides + laid + parted)
    return null;
  if (
    ![count, corners, cells, sides, laid, parted].every((one) => isWhole(one, WHOLE)) ||
    !(cells === 0 ? corners === 0 : CORNERS.includes(corners / cells))
  )
    return null;
  let at: number = 1 + COUNTS;
  function take(length: number): Float64Array {
    at += length;
    return memory.subarray(at - length, at);
  }
  const own: readonly Float64Array[] = [corners, cells, 3 * count, 3 * count].map(
    take,
  );
  const [places, parents, points, weights] = own;
  const parts: readonly Float64Array[] = Array.from({ length: sides }, () =>
    take(5),
  );
  const [cuts, tears]: readonly Float64Array[] = [take(laid), take(parted)];
  if (
    !places.every((point) => isWhole(point, count)) ||
    ![...parents, ...points].every((one) => isWhole(one, WHOLE)) ||
    !weights.every((_, corner) => corner % 3 > 0 ||
      Math.abs(weights[corner] + weights[corner + 1] + weights[corner + 2] - 1) <= SAME) ||
    !parts.every(([a, b, c, , statement]) =>
      isWhole(a, count) && isWhole(b, count) && (c === NONE || isWhole(c, count)) && isStatement(statement)) ||
    ![...cuts, ...tears].every(isStatement)
  )
    return null;
  return {
    memory: rest,
    mesh: {
      count,
      cells: Uint32Array.from(places),
      parents: Uint32Array.from(parents),
      points: Uint32Array.from(points),
      weights: weights.slice(),
      sides: parts.map(([a, b, c, second, statement]) => ({
        a,
        b,
        ...(c === NONE ? {} : { c }),
        second,
        statement,
      })),
      laid: [...cuts],
      parted: [...tears],
    },
  };
}

/** Counts with which a mesh begins. */
const COUNTS: number = 6;

/** Points of a cell: a piece of a cord, a triangle or a tetrahedron. */
const CORNERS: readonly number[] = [2, 3, 4];

/** Stands for a third corner that a side does not have, and for the statement of a tear. */
const NONE: number = -1;

/** One more than the greatest number that a list of 32 bits holds. */
const WHOLE: number = 4_294_967_296;

/** Whether a number counts something, from 0 up to below an end. */
function isWhole(value: number, end: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < end;
}

function isStatement(value: number): boolean {
  return value === NONE || isWhole(value, WHOLE);
}
