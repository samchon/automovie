/**
 * A sheet caption's font scale for a cell height: one font pixel per 90 cell
 * pixels, at least one.
 */
export function readRasterSheetScale(cellHeight: number): number {
  return Math.max(1, Math.round(cellHeight / 90));
}
