import type {
  AutoMovieInspectionDepth,
  IAutoMovieDepthRange,
} from "@automovie/interface";

import { readDepthGrey } from "../render-modes/readDepthGrey";
import { DEPTH_PRESETS } from "./DEPTH_PRESETS";
import { isDepthPreset } from "./isDepthPreset";

/**
 * Read the `depth` text of an inspection request: a preset's name, or
 * `linear:near,far` or `inverse:near,far` in metres.
 */
export function parseInspectionDepth(text: string): AutoMovieInspectionDepth {
  if (isDepthPreset(text)) return text;
  const match: RegExpMatchArray | null = /^(linear|inverse):([^,]+),([^,]+)$/u.exec(text);
  if (match === null)
    throw new Error(
      `Inspection depth "${text}" is neither one of ${Object.keys(DEPTH_PRESETS).join(", ")} nor a range such as linear:0.2,5 or inverse:0.2,5`,
    );
  const range: IAutoMovieDepthRange = {
    law: match[1] === "inverse" ? "inverse" : "linear",
    near: Number(match[2]),
    far: Number(match[3]),
  };
  // A range no picture can be drawn with is refused as it is read.
  readDepthGrey(range);
  return range;
}
