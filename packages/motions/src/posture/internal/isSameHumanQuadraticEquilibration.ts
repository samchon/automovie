/*
 * Whether a buffer equals an admitted one entry by entry, so retention may
 * keep the admitted one.
 * Parameter values: The buffer.
 * Parameter previous: An admitted buffer to compare it with exactly.
 * Returns: Whether the buffer equals `previous` entry by entry.
 */
export function isSameHumanQuadraticEquilibration(values: Float64Array, previous?: Float64Array): boolean {
  if (previous === undefined || previous.length !== values.length)
    return false;
  for (let i: number = 0; i < values.length; ++i)
    if (!Object.is(values[i], previous[i])) return false;
  return true;
}
