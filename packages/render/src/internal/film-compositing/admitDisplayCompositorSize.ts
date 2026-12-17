/**
 * Refuse a drawing-buffer extent that is not positive in both dimensions.
 */
export function admitDisplayCompositorSize(
  width: number,
  height: number,
): void {
  if (width <= 0 || height <= 0)
    throw new Error(
      "Display composition requires positive integer drawing-buffer dimensions.",
    );
}
