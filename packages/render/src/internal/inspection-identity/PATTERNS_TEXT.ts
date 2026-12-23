import type { IInspectionText } from "./IInspectionText";
import { escapeInspectionText } from "./escapeInspectionText";
import { patterns } from "./patterns";

/** The text form of a list of patterns, joined by commas. */
export const PATTERNS_TEXT: IInspectionText<string[]> = {
  read: patterns,
  write: (values: string[]): string =>
    values
      .map((pattern: string): string => escapeInspectionText(pattern, ","))
      .join(","),
};
