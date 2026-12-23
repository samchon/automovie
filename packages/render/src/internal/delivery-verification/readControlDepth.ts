import type { IAutoMovieControlRecordDepthRange } from "@automovie/interface";

import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { writePassSettings } from "../render-passes/writePassSettings";
import type { IControlDepth } from "./IControlDepth";

/**
 * The depth pass's settings of one output frame in the text of a request: the
 * range that holds there, or `relative`. Null leaves the pass its defaults.
 */
export function readControlDepth(
  depth: "relative" | IControlDepth,
  frame: number,
): string | null {
  if (depth === "relative")
    return writePassSettings(DEPTH_PASS, { range: depth });
  const range: IAutoMovieControlRecordDepthRange | undefined = depth.ranges
    .filter(
      (entry: IAutoMovieControlRecordDepthRange): boolean =>
        entry.frame <= frame,
    )
    .at(-1);
  // Without a range no frame shows a surface, so every law draws black.
  return range === undefined
    ? null
    : writePassSettings(DEPTH_PASS, {
        range: depth.law,
        near: range.nearMetres,
        far: range.farMetres,
      });
}
