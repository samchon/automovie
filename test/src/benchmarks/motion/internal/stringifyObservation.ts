// The benchmark format tags numbers JSON would otherwise collapse to null.
const MARKS = new Map([
  [Infinity, { $number: "Infinity" }],
  [-Infinity, { $number: "-Infinity" }],
  [NaN, { $number: "NaN" }],
]);

/**
 * Encode each object once in traversal order. Keys beginning with $ are
 * escaped, so a declaration can never impersonate a marker or a reference.
 * Only internal diagnostic records can contain executable callbacks.
 */
export function stringifyObservation(
  value: unknown,
  diagnostic = false,
  identity: "object" | "value" = "object",
): string {
  const seen = new Map<object, number>();
  // Name equal subtrees by the same row, in first completed traversal order.
  const rows = identity === "value" ? new Map<string, number>() : undefined;
  function visit(item: unknown): unknown {
    if (item === undefined) return { $undefined: true };
    if (typeof item === "number")
      return Object.is(item, -0) ? { $number: "-0" } : (MARKS.get(item) ?? item);
    if (typeof item === "bigint") return { $bigint: String(item) };
    if (typeof item === "function" && diagnostic) return { $callback: item.name };
    if (typeof item === "function" || typeof item === "symbol")
      throw new TypeError("Project readers to observable data before comparison");
    if (item === null || typeof item !== "object") return item;
    const existing = seen.get(item);
    if (existing === -1) throw new TypeError("A value that contains itself has no digest");
    if (existing !== undefined) return { $ref: existing };
    if (!rows) {
      seen.set(item, seen.size);
      return encode(item);
    }
    seen.set(item, -1);
    const row = JSON.stringify(encode(item));
    let id = rows.get(row);
    if (id === undefined) {
      id = rows.size;
      rows.set(row, id);
    }
    seen.set(item, id);
    return { $ref: id };
  }
  function encode(item: object): unknown {
    if (Object.getOwnPropertySymbols(item).length && !diagnostic)
      throw new TypeError("Unsupported symbol keys");
    if (Array.isArray(item)) {
      const elements = Array.from({ length: item.length }, (_, index) => {
        if (!Object.hasOwn(item, index)) return { $hole: true };
        if (!diagnostic && !Object.prototype.propertyIsEnumerable.call(item, index))
          throw new TypeError("Unsupported non-enumerable array slot");
        return visit(item[index]);
      });
      const extra = Object.getOwnPropertyNames(item).filter((key) =>
        key !== "length" && (!/^(0|[1-9]\d*)$/u.test(key) || Number(key) >= item.length));
      if (extra.length) throw new TypeError("Unexpected array properties");
      return elements;
    }
    if (!diagnostic && (item instanceof Map || item instanceof Set ||
        item instanceof ArrayBuffer || item instanceof SharedArrayBuffer || item instanceof DataView) &&
        Object.getOwnPropertyNames(item).length)
      throw new TypeError("Unsupported collection properties");
    if (item instanceof Map)
      return { $map: Array.from(item, ([key, part]) => [visit(key), visit(part)]) };
    if (item instanceof Set) return { $set: Array.from(item, visit) };
    if (item instanceof ArrayBuffer || item instanceof SharedArrayBuffer)
      return { $buffer: item.constructor.name, bytes: Buffer.from(item).toString("base64") };
    if (ArrayBuffer.isView(item)) {
      const entries = Object.entries(item);
      if (!diagnostic && !(item instanceof DataView) &&
          (entries.length !== Reflect.get(item, "length") || Object.getOwnPropertyNames(item).length !== entries.length))
        throw new TypeError("Unsupported view properties");
      return {
        $view: item.constructor.name,
        byteOffset: item.byteOffset,
        byteLength: item.byteLength,
        data: Object.fromEntries(entries.map(([key, part]) => [key, visit(part)])),
        buffer: visit(item.buffer),
      };
    }
    const prototype = Object.getPrototypeOf(item);
    if (!diagnostic && prototype !== null && prototype !== Object.prototype)
      throw new TypeError("Unsupported observation prototype");
    const entries = Object.entries(item);
    if (!diagnostic && Object.getOwnPropertyNames(item).length !== entries.length)
      throw new TypeError("Unsupported non-enumerable properties");
    const fields = Object.fromEntries(entries.map(([key, part]) =>
      [key.startsWith("$") ? "$" + key : key, visit(part)]));
    return prototype === null ? { $dictionary: fields } : fields;
  }
  const root = visit(value);
  return JSON.stringify(rows ? [root, ...rows.keys()] : root);
}
