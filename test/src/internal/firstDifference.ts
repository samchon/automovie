/**
 * Find where two plain values differ first.
 *
 * Every field of both values is walked, so a field added later is compared
 * without an edit. A field that is absent, null or an empty list says the same
 * thing in all three forms.
 *
 * @param tolerance How far two numbers may lie apart. At zero they must be
 *   the same number, and `-0` differs from `0`. Above zero two opposite
 *   quaternions also agree, because they are one rotation.
 * @returns The path with both values, or undefined when nothing differs.
 */
export function firstDifference(
  expected: unknown,
  actual: unknown,
  tolerance: number,
  path: string = "$",
): string | undefined {
  const a: unknown = stated(expected);
  const b: unknown = stated(actual);
  if (Object.is(a, b)) return undefined;
  if (
    typeof a === "number" &&
    typeof b === "number" &&
    tolerance > 0 &&
    Math.abs(a - b) <= tolerance
  )
    return undefined;
  if (typeof a !== "object" || typeof b !== "object")
    return `${path}: ${show(a)} against ${show(b)}`;
  const left: IFields = a as IFields;
  const right: IFields = tolerance > 0
    ? sameSide(left, b as IFields)
    : b as IFields;
  for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
    const found: string | undefined = firstDifference(
      left[key],
      right[key],
      tolerance,
      `${path}.${key}`,
    );
    if (found !== undefined) return found;
  }
  return undefined;
}

type IFields = Readonly<Record<string, unknown>>;

/** Read null and an empty list as an absent field. */
function stated(value: unknown): unknown {
  return value === null || (Array.isArray(value) && value.length === 0)
    ? undefined
    : value;
}

/** Give a rotation the sign that lies nearer to another; leave the rest. */
function sameSide(reference: IFields, value: IFields): IFields {
  const a: readonly number[] | null = quaternion(reference);
  const b: readonly number[] | null = quaternion(value);
  if (a === null || b === null) return value;
  if (
    a.reduce((sum: number, x: number, i: number): number => sum + x * b[i]!, 0) >=
    0
  )
    return value;
  return { x: -b[0]!, y: -b[1]!, z: -b[2]!, w: -b[3]! };
}

function quaternion(value: IFields): readonly number[] | null {
  if (Object.keys(value).length !== 4) return null;
  const parts: readonly unknown[] = [value.x, value.y, value.z, value.w];
  return parts.every(
    (part: unknown): part is number => typeof part === "number",
  )
    ? parts
    : null;
}

function show(value: unknown): string {
  return Object.is(value, -0) ? "-0" : String(JSON.stringify(value));
}
