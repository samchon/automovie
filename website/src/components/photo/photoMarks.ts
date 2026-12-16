import type {
  AutoMovieRecoveryHumanPhotoBreadthField,
  AutoMovieRecoveryHumanPhotoDepthField,
  AutoMovieRecoveryHumanPhotoHeightField,
  IAutoMovieRecoveryHumanPhotoHeight,
  IAutoMovieRecoveryHumanPhotoLevel,
  IAutoMovieRecoveryHumanPhotoView,
  IAutoMovieRecoveryHumanPhotoWidth,
} from "@automovie/interface";

import type { IPhotoSilhouette } from "../../recovery/structures/IPhotoSilhouette";
import type { IPhotoFace } from "../../recovery/structures/IPhotoFace";

export type Orientation = IAutoMovieRecoveryHumanPhotoView["type"];
export type Level = "floor" | "crotch" | "malleolus" | AutoMovieRecoveryHumanPhotoHeightField;
export type Span = AutoMovieRecoveryHumanPhotoBreadthField | AutoMovieRecoveryHumanPhotoDepthField;
export type Site = Level | Span;

export const LEVELS: readonly Level[] = [
  "stature", "floor", "waistHeight", "acromialHeight", "cervicaleHeight",
  "sideNeckPointHeight", "suprasternaleHeight", "axillaHeight", "glutealFurrowHeight",
  "midpatellaHeight", "calfHeight", "crotch", "malleolus",
];
export const FRONT: readonly AutoMovieRecoveryHumanPhotoBreadthField[] = [
  "bideltoidBreadth", "chestBreadth", "waistBreadth", "hipBreadth",
];
export const SIDE: readonly AutoMovieRecoveryHumanPhotoDepthField[] = [
  "chestDepth", "waistDepth", "buttockDepth",
];

export const LABELS: Record<Site | "inseam", string> = {
  stature: "Top of head",
  floor: "Standing surface",
  waistHeight: "Natural waist",
  acromialHeight: "Shoulder tip",
  cervicaleHeight: "Back neck point",
  sideNeckPointHeight: "Side neck point",
  suprasternaleHeight: "Base of throat",
  axillaHeight: "Armpit",
  glutealFurrowHeight: "Gluteal fold",
  midpatellaHeight: "Centre of kneecap",
  calfHeight: "Widest calf",
  crotch: "Crotch",
  malleolus: "Outer ankle bone",
  inseam: "Inside leg",
  bideltoidBreadth: "Outer shoulders",
  chestBreadth: "Chest width",
  waistBreadth: "Natural waist width",
  hipBreadth: "Widest hip width",
  chestDepth: "Chest depth",
  waistDepth: "Natural waist depth",
  buttockDepth: "Buttock depth",
};

export interface IEdges {
  y?: number;
  left?: number;
  right?: number;
}

export interface IMarks {
  levels: Partial<Record<Level, number>>;
  spans: Partial<Record<Span, IEdges>>;
  length?: number;
  pixels?: number;
}

export interface IPhotoSheet {
  id: number;
  file: File;
  type: Orientation;
  marks: IMarks;
  /** A guide aligned to the displayed photo, independent of confirmed marks. */
  silhouette?: IPhotoSilhouette | null;
  face?: IPhotoFace | null;
}

export function isSpan(site: Site): site is Span {
  return [...FRONT, ...SIDE].some((field: Span): boolean => site === field);
}

export function sites(type: Orientation): Site[] {
  return [...LEVELS.slice(0, 2), ...(type === "front" ? FRONT : SIDE), ...LEVELS.slice(2)];
}

/** Clamp to the photograph's pixel centres, including both outermost pixels. */
export function column(fraction: number, size: number): number {
  return Math.min(size - 1, Math.max(0, fraction * size - 0.5));
}

/** Place the left edge and its level first, then the right edge on that row. */
export function place(marks: IMarks, site: Site, x: number, y: number): IMarks {
  if (!isSpan(site)) return { ...marks, levels: { ...marks.levels, [site]: y } };
  const edges: IEdges | undefined = marks.spans[site];
  const next: IEdges = edges?.left !== undefined && edges.right === undefined
    ? { ...edges, right: x }
    : { left: x, y };
  return { ...marks, spans: { ...marks.spans, [site]: next } };
}

/** Never carry a partial or occluded span to the measurement API. */
function widths<T extends Span>(marks: IMarks, fields: readonly T[]): IAutoMovieRecoveryHumanPhotoWidth<T>[] {
  const result: IAutoMovieRecoveryHumanPhotoWidth<T>[] = [];
  for (const field of fields) {
    const edges: IEdges | undefined = marks.spans[field];
    if (edges?.left !== undefined && edges.right !== undefined && edges.y !== undefined)
      result.push({ field, left: edges.left, right: edges.right, source: "corrected" });
  }
  return result;
}

function level(y: number): IAutoMovieRecoveryHumanPhotoLevel {
  return { y, source: "corrected" };
}

/** Only confirmed points are observations. Detector guides never enter the fit on their own. */
export function photoView({ type, marks }: Pick<IPhotoSheet, "type" | "marks">): IAutoMovieRecoveryHumanPhotoView {
  const { levels, length, pixels } = marks;
  const heights: IAutoMovieRecoveryHumanPhotoHeight[] = [];
  for (const field of LEVELS) {
    if (field === "floor" || field === "crotch" || field === "malleolus") continue;
    const y: number | undefined = levels[field];
    if (y !== undefined) heights.push({ field, ...level(y) });
  }
  const common = {
    heights,
    ...(levels.floor === undefined ? {} : { floor: level(levels.floor) }),
    ...(levels.crotch === undefined || levels.malleolus === undefined ? {} : {
      inseam: { crotch: level(levels.crotch), malleolus: level(levels.malleolus) },
    }),
    ...(length === undefined || pixels === undefined ? {} : { reference: { length, pixels } }),
  };
  return type === "front"
    ? { ...common, type, widths: widths(marks, FRONT) }
    : { ...common, type, widths: widths(marks, SIDE) };
}
