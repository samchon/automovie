/** Whether two plain data values hold the same fields, elements and numbers. */
export function samePlainValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys: string[] = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key: string): boolean =>
        Object.hasOwn(b, key) &&
        samePlainValue(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
}
