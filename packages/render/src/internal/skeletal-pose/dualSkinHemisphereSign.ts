/**
 * -1 when the rotation at `o` lies in the other hemisphere from the pivot's at
 * `p`, else 1.
 */
export function dualSkinHemisphereSign(
  t: Float64Array,
  o: number,
  p: number,
): number {
  return t[o + 16]! * t[p + 16]! +
    t[o + 17]! * t[p + 17]! +
    t[o + 18]! * t[p + 18]! +
    t[o + 19]! * t[p + 19]! <
    0
    ? -1
    : 1;
}
