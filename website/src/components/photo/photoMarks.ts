import { FRONT, LEVELS, SIDE } from "@automovie/recovery/photo";
import type { IEdges, IMarks, IPhotoFace, IPhotoSilhouette, Orientation, Site, Span } from "@automovie/recovery/photo";

export { FRONT, LEVELS, SIDE };
export type { IEdges, IMarks, Orientation, Site };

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
