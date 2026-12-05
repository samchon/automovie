import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The body's own up and ahead.
 */
export const HUMAN_POLO_FORM_AXES: Readonly<Record<AXESEntryItem, IAutoMovieVector3>> = {
  up: { x: 0, y: 1, z: 0 },
  ahead: { x: 0, y: 0, z: 1 },
};

/**
 * The alternatives of `AXESEntryItem`'s site.
 */
type AXESEntryItem = "up" | "ahead";
