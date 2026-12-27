// The benchmark format tags numbers JSON would otherwise collapse to null.
const MARKS = new Map([
  [Infinity, { $number: "Infinity" }],
  [-Infinity, { $number: "-Infinity" }],
  [NaN, { $number: "NaN" }],
]);

/** Keep the answer encoding identical in a digest and its recorded witness. */
export function stringifyObservation(value: unknown, tracing = false): string {
  return JSON.stringify(value, (_key: string, item: unknown): unknown => {
    if (item === undefined) return { $undefined: true };
    if (typeof item === "number")
      return Object.is(item, -0) ? { $number: "-0" } : (MARKS.get(item) ?? item);
    if (tracing && item instanceof Map) return { $map: [...item] };
    if (tracing && item instanceof Set) return { $set: [...item] };
    if (tracing && ArrayBuffer.isView(item))
      return { $view: item.constructor.name, data: { ...item } };
    return item;
  });
}
