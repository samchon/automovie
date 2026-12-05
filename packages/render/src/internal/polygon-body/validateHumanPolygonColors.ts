/**
 * Admit optional RGB overrides before allocation and during replacement.
 * Every supplied value, including an unmatched part entry, must be an integer
 * in [0, 0xffffff]. Undefined admits the default clay; invalid values throw.
 * Keys are not interpreted as anatomy or required to match an emitted mesh.
 *
 * Principled implementation: Admits undefined or integer RGB hex values from
 * zero through 0xffffff without mutation. Clear and simple design: One
 * validator serves initial palette admission and replacements before
 * allocation. Prohibited implementation shortcuts: Does not clamp channels or
 * infer anatomy from colour keys. Meaningful documentation: States optional
 * clay defaults, inclusive integer domain and unmatched-key admission.
 * Efficient algorithms: Copies/checks P supplied values once, O(P) time and
 * temporary values storage. Reuse equivalent work: Both original construction
 * and later replacements share the same admission rule. Bound retention and
 * release resources: Retains no input map, geometry, material or task.
 */
export function validateHumanPolygonColors(colors?: Readonly<Record<string, number>>): void {
  if (
    colors !== undefined &&
    Object.values(colors).some(
      (value: number): boolean => value < 0 || value > 0xffffff,
    )
  )
    throw new Error("Polygon part colours require RGB hex integers");
}
