import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import type { IInspectionText } from "./IInspectionText";
import { INSPECTION_REACH } from "./INSPECTION_REACH";
import { PATTERNS_TEXT } from "./PATTERNS_TEXT";
import { STROKE } from "./STROKE";
import { TICKS } from "./TICKS";
import { colors } from "./colors";
import { flag } from "./flag";
import { parseInspectionRequestGrid } from "./parseInspectionRequestGrid";
import { parseInspectionRequestSection } from "./parseInspectionRequestSection";
import { parseInspectionRequestUnderlay } from "./parseInspectionRequestUnderlay";
import { picks } from "./picks";
import { readCollisionChoice } from "./readCollisionChoice";
import { readPositiveInspectionNumber } from "./readPositiveInspectionNumber";
import { readShade } from "./readShade";
import { writeInspectionColors } from "./writeInspectionColors";
import { writeInspectionFlag } from "./writeInspectionFlag";
import { writeInspectionUnderlay } from "./writeInspectionUnderlay";

/**
 * The text form of every member of an inspection request, by its key and in
 * the order a written request holds them, without the settings of the passes,
 * whose keys are the passes' ids. The reader, the writer and the list of keys
 * all come from this table and the table of passes.
 */
export const INSPECTION_TEXTS: {
  readonly [Key in Exclude<
    keyof IAutoMovieInspectionRequest,
    "settings"
  >]: IInspectionText<IAutoMovieInspectionRequest[Key]>;
} = {
  parts: PATTERNS_TEXT,
  hide: PATTERNS_TEXT,
  shade: { read: readShade, write: (shade) => shade },
  surface: {
    read: (text) => flag("surface", text, true),
    write: writeInspectionFlag,
  },
  marks: PATTERNS_TEXT,
  sliver: {
    read: (text) => readPositiveInspectionNumber("sliver", text),
    write: (aspect) => (aspect === null ? null : String(aspect)),
  },
  section: {
    read: parseInspectionRequestSection,
    write: (cut) =>
      cut === null
        ? null
        : `${cut.point.x},${cut.point.y},${cut.point.z}:${cut.normal.x},${cut.normal.y},${cut.normal.z}`,
  },
  layers: PATTERNS_TEXT,
  xray: {
    read: (text) => flag("xray", text, false),
    write: writeInspectionFlag,
  },
  stroke: {
    read: (text) => readPositiveInspectionNumber("stroke", text) ?? STROKE,
    write: String,
  },
  label: PATTERNS_TEXT,
  color: { read: colors, write: writeInspectionColors },
  trail: PATTERNS_TEXT,
  reach: {
    read: (text) =>
      readPositiveInspectionNumber("reach", text) ?? INSPECTION_REACH,
    write: String,
  },
  ticks: {
    read: (text) => readPositiveInspectionNumber("ticks", text) ?? TICKS,
    write: String,
  },
  grid: {
    read: parseInspectionRequestGrid,
    write: (grid) =>
      grid === null
        ? null
        : `${grid.min.x},${grid.min.z},${grid.max.x},${grid.max.z}@step=${grid.step}@y=${grid.y}`,
  },
  underlay: {
    read: parseInspectionRequestUnderlay,
    write: writeInspectionUnderlay,
  },
  pick: {
    read: picks,
    write: (points) => points.map(({ u, v }) => `${u}:${v}`).join(","),
  },
  collisions: {
    read: readCollisionChoice,
    write: (choice) => choice ?? null,
  },
};
