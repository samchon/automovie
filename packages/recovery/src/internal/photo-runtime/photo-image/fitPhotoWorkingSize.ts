import type { IPhotoSize } from "./IPhotoSize";

/**
 * Shrink an image to at most `pixels` pixels, keeping its aspect.
 *
 * An image within the budget keeps its size, since enlarging adds no detail.
 * Otherwise both sides divide by s = √(width · height / pixels) and round
 * down, so the product stays within the budget. A side that would vanish
 * keeps one pixel and the other side takes the whole budget, which keeps
 * the product within it too; both cannot vanish while `pixels` is at least 1.
 *
 * @param width Image columns.
 * @param height Image rows.
 * @param pixels Most pixels allowed, at least 1.
 * @returns The working size.
 */
export function fitPhotoWorkingSize(
  width: number,
  height: number,
  pixels: number,
): IPhotoSize {
  if (width * height <= pixels) return { width, height };
  const s: number = Math.sqrt((width * height) / pixels);
  const columns: number = Math.floor(width / s);
  const rows: number = Math.floor(height / s);
  if (rows === 0) return { width: Math.min(width, pixels), height: 1 };
  if (columns === 0) return { width: 1, height: Math.min(height, pixels) };
  return { width: columns, height: rows };
}
