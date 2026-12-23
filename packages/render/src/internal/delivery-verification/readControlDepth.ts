import type {
  AutoMovieInspectionDepth,
  IAutoMovieControlRecordDepthRange,
} from "@automovie/interface";

import type { IControlDepth } from "./IControlDepth";

/**
 * The depth normalization of one output frame: the range that holds there, or
 * the preset the channel is drawn with.
 */
export function readControlDepth(
  depth: "relative" | IControlDepth,
  frame: number,
): AutoMovieInspectionDepth {
  if (depth === "relative") return depth;
  const range: IAutoMovieControlRecordDepthRange | undefined = depth.ranges
    .filter(
      (entry: IAutoMovieControlRecordDepthRange): boolean =>
        entry.frame <= frame,
    )
    .at(-1);
  // Without a range no frame shows a surface, so every law draws black.
  return range === undefined
    ? "linear"
    : { law: depth.law, near: range.nearMetres, far: range.farMetres };
}
