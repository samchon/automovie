/** Give the part of each freedom's motion along a direction, from three numbers for each freedom. */
export function leanAlong(
  leans: Float64Array,
  direction: Float64Array,
): Float64Array {
  const parts: Float64Array = new Float64Array(leans.length / 3);
  return parts.map(
    (_, k) => direction[0]! * leans[3 * k]! + direction[1]! * leans[3 * k + 1]! + direction[2]! * leans[3 * k + 2]!,
  );
}
