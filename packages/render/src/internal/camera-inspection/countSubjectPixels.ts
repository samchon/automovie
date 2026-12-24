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
): { readonly isolated: number; readonly visible: number; readonly hiders: ReadonlyMap<number, number> } {
  let alone: number = 0;
  let visible: number = 0;
  const hiders: Map<number, number> = new Map();
  for (let at: number = 1; at < isolated.length; at += 4) {
    if (isolated[at] === 0) continue;
    ++alone;
    const body: number = whole[at]!;
    if (own(body)) ++visible;
    else hiders.set(body, (hiders.get(body) ?? 0) + 1);
  }
  return { isolated: alone, visible, hiders };
}
