import { peak } from "../trace-timing/human-trace-keyed/peak";

/**
 * An obstruction tests a finite set of shoulders, flank keys and offsets.
 * Different trials can leave the same normalized polynomial on an entire
 * segment. Keep only exact peaks within this repair, never an acceptance
 * threshold, a caller-owned curve or a partially resolved bound.
 */
export function preparePickUpPeak(): typeof peak {
  const known: Map<string, number> = new Map();
  return (coefficients: readonly number[]): number => {
    // Number strings round-trip each finite binary64 value except -0.
    let key: string = "";
    for (const value of coefficients)
      key += (Object.is(value, -0) ? "-0" : String(value)) + ",";
    const previous: number | undefined = known.get(key);
    if (previous !== undefined) return previous;
    const result: number = peak(coefficients);
    known.set(key, result);
    return result;
  };
}
