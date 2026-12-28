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
  // The draw session needs the film's chosen law even when an inspection
  // address would omit it as the pass default.
  if (depth === "relative") return depth;
  let range: IAutoMovieControlRecordDepthRange | undefined;
  const ranges: readonly IAutoMovieControlRecordDepthRange[] = depth.ranges;
  for (let i: number = ranges.length - 1; i >= 0; --i) {
    const entry: IAutoMovieControlRecordDepthRange = ranges[i]!;
    if (entry.frame <= frame) {
      range = entry;
      break;
    }
  }
  // Without a range no frame shows a surface, so every law draws black.
  return range === undefined
    ? null
    : writePassSettings(DEPTH_PASS, {
        range: depth.law,
        near: range.nearMetres,
        far: range.farMetres,
      });
}
