import { readRasterSheetScale } from "./readRasterSheetScale";

/**
 * Height in pixels of the caption strip a sheet writes under a cell of the
 * given height, holding `lines` lines: the label stamp's 3 × 5 font at a scale
 * of one font pixel per 90 cell pixels, at least one, one font pixel between
 * lines and two of margin above and below.
 */
export function measureRasterSheetCaption(
  cellHeight: number,
  lines: number,
): number {
  return (6 * lines + 3) * readRasterSheetScale(cellHeight);
}
