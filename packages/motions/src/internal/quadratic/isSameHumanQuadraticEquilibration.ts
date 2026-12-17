/**
 * Whether a buffer equals an admitted one entry by entry (`Object.is`).
 *
 * Retention may then keep the admitted buffer.
 */
export function isSameHumanQuadraticEquilibration(
  values: Float64Array,
  previous?: Float64Array,
): boolean {
  if (previous === undefined || previous.length !== values.length) return false;
  for (let i: number = 0; i < values.length; ++i)
    if (!Object.is(values[i], previous[i])) return false;
  return true;
}
