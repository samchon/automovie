/** Whether two plain values have equal members at every depth. */
export function equalsInspectorValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const left: Readonly<Record<string, unknown>> = { ...a };
  const right: Readonly<Record<string, unknown>> = { ...b };
  const keys: string[] = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every(
      (key: string): boolean =>
        key in right && equalsInspectorValue(left[key], right[key]),
    )
  );
}
