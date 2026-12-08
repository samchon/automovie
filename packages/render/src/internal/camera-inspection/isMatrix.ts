/** Whether a decoded value is a column-major 4x4 matrix of sixteen numbers. */
export function isMatrix(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.length === 16 &&
    value.every((entry: unknown): boolean => typeof entry === "number")
  );
}
