import type { IInfluenceGap } from "./IInfluenceGap";
import type { ISplitGap } from "./ISplitGap";

/**
 * Give one bound for every part of what an influence does.
 *
 * @param size 0 where it does the same in both states, and Infinity where nothing tells how far it differs.
 */
export function levelGap(size: number): IInfluenceGap {
  const all: ISplitGap = { placed: size, sped: size, driven: size };
  return { force: all, moment: all };
}
