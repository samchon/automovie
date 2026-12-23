import type { AutoMovieInspectionDepth } from "@automovie/interface";

import type { IInspectionText } from "./IInspectionText";
import { parseInspectionDepth } from "./parseInspectionDepth";

/** The text form of a depth: a preset's name, or a law with its two metres. */
export const DEPTH_TEXT: IInspectionText<AutoMovieInspectionDepth> = {
  read: (text: string | null | undefined): AutoMovieInspectionDepth =>
    parseInspectionDepth(text ?? "linear"),
  write: (depth: AutoMovieInspectionDepth): string =>
    typeof depth === "string"
      ? depth
      : `${depth.law}:${depth.near},${depth.far}`,
};
