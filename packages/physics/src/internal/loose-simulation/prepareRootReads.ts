import type { ILooseCase } from "./ILooseCase";
import { readRootFrame } from "./readRootFrame";

/**
 * Read the roots of bodies at one second, each once for all the parts that it carries.
 *
 * What is read is shared, so a caller only reads it. It is good for these states alone.
 *
 * @param states Thirteen numbers for each rigid body, in which a free root is found.
 * @returns The frame of the root of the body at a place in the list, or `null` when nobody tells where
 *   it is.
 */
export function prepareRootReads(
  one: ILooseCase,
  states: Float64Array,
  second: number,
  side: "left" | "right",
): (index: number) => Float64Array | null {
  const read: Map<number, Float64Array | null> = new Map();
  return (index) => {
    let root: Float64Array | null | undefined = read.get(index);
    if (root === undefined) {
      root = readRootFrame(one, index, states, second, side);
      read.set(index, root);
    }
    return root;
  };
}
