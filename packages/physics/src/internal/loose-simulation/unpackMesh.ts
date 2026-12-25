import type { ILooseMesh } from "./ILooseMesh";

/**
 * Take the mesh of a part off the head of its memory, as `packMesh` wrote it.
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
  let at: number = 1 + COUNTS;
  function take(length: number): Float64Array {
    at += length;
    return memory.subarray(at - length, at);
  }
  return {
    memory: rest,
    mesh: {
      count,
      cells: Uint32Array.from(take(corners)),
      parents: Uint32Array.from(take(cells)),
      points: Uint32Array.from(take(3 * count)),
      weights: take(3 * count).slice(),
      sides: Array.from({ length: sides }, () => {
        const [a, b, c, second, statement] = take(5);
        return { a, b, ...(c < 0 ? {} : { c }), second, statement };
      }),
      laid: [...take(laid)],
      parted: [...take(parted)],
    },
  };
}

/** Counts with which a mesh begins. */
const COUNTS: number = 6;
