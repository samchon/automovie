/**
 * The highest layer bit that is not in use, for the film response stage to draw
 * the display overlays alone. Throws when all 32 bits are in use.
 *
 * @param used The layers of the camera and of every object that is no overlay.
 */
export function freeFilmOverlayLayer(used: number): number {
  for (let bit: number = 31; bit >= 0; --bit)
    if ((used & (1 << bit)) === 0) return 1 << bit;
  throw new Error(
    "The film response stage needs one renderer layer that no object uses to draw display overlays",
  );
}
