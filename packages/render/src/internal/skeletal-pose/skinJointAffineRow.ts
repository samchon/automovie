/**
 * Row `row` of the joint at `o` applied to the point, `(K_j p)[row]`.
 */
export function skinJointAffineRow(
  t: Float64Array,
  o: number,
  row: number,
  px: number,
  py: number,
  pz: number,
): number {
  return (
    t[o + row]! * px +
    t[o + 4 + row]! * py +
    t[o + 8 + row]! * pz +
    t[o + 12 + row]!
  );
}
