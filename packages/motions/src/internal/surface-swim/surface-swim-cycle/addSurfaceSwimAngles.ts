/** A joint's angles, at rest when absent, turned by more. */
export function addSurfaceSwimAngles(
  at: readonly [number, number, number] | undefined,
  by: readonly [number, number, number],
): [number, number, number] {
  const base: readonly [number, number, number] =
    at === undefined ? [0, 0, 0] : at;
  return [base[0] + by[0], base[1] + by[1], base[2] + by[2]];
}
