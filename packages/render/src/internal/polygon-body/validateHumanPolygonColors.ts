/**
 * Admit optional RGB overrides before allocation and during replacement.
 * Every supplied value, including an unmatched part entry, must be an integer
 * in [0, 0xffffff]. Undefined admits the default clay; invalid values throw.
 * Keys are not interpreted as anatomy or required to match an emitted mesh.
 */
export function validateHumanPolygonColors(
  colors?: Readonly<Record<string, number>>,
): void {
  if (
    colors !== undefined &&
    Object.values(colors).some(
      (value: number): boolean => value < 0 || value > 0xffffff,
    )
  )
    throw new Error("Polygon part colours require RGB hex integers");
}
