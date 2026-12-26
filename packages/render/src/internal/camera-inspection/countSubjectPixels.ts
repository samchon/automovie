/**
 * Count what a subject has alone and what is left of it in the whole scene, from
 * two pictures of the same window whose second of four numbers is a body.
 *
 * A sample is hidden where the whole scene shows a body that is none of the
 * subject's, and `hiders` counts those by their number.
 *
 * @param own Whether a number is a body of the subject.
 */
export function countSubjectPixels(
  isolated: Float32Array,
  whole: Float32Array,
  own: (body: number) => boolean,
  region?: {
    readonly offsetX: number;
    readonly offsetY: number;
    readonly width: number;
    readonly height: number;
    readonly wholeStride: number;
  },
): { readonly isolated: number; readonly visible: number; readonly hiders: ReadonlyMap<number, number> } {
  let alone: number = 0;
  let visible: number = 0;
  const hiders: Map<number, number> = new Map();
  if (region === undefined) {
    for (let at: number = 1; at < isolated.length; at += 4) {
      if (isolated[at] === 0) continue;
      ++alone;
      const body: number = whole[at]!;
      if (own(body)) ++visible;
      else hiders.set(body, (hiders.get(body) ?? 0) + 1);
    }
    return { isolated: alone, visible, hiders };
  }
  const { offsetX, offsetY, width, height, wholeStride } = region;
  for (let row: number = 0; row < height; ++row) {
    const isoRow: number = row * width * 4;
    const wholeRow: number = ((offsetY + row) * wholeStride + offsetX) * 4;
    for (let col: number = 0; col < width; ++col) {
      const col4: number = col * 4;
      if (isolated[isoRow + col4 + 1] === 0) continue;
      ++alone;
      const body: number = whole[wholeRow + col4 + 1]!;
      if (own(body)) ++visible;
      else hiders.set(body, (hiders.get(body) ?? 0) + 1);
    }
  }
  return { isolated: alone, visible, hiders };
}
