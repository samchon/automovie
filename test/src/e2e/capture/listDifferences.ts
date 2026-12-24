/**
 * The paths at which two plain values are not the same to the last bit, with both values.
 *
 * It asks for no field by its name, and a field that only one of both has is a difference.
 */
export function listDifferences(left: unknown, right: unknown, path: string = ""): readonly string[] {
  if (typeof left !== "object" || typeof right !== "object" || left === null || right === null)
    return Object.is(left, right) ? [] : [`${path}: ${String(left)} and ${String(right)}`];
  const [a, b] = [left, right] as [Readonly<Record<string, unknown>>, Readonly<Record<string, unknown>>];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((key): readonly string[] => {
    const at: string = `${path}/${key}`;
    if (Object.hasOwn(a, key) !== Object.hasOwn(b, key)) return [`${at}: only on one side`];
    return listDifferences(a[key], b[key], at);
  });
}
