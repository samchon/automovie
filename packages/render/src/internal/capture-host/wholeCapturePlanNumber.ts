import { CAPTURE_PLAN_WHOLE_PATTERN } from "./CAPTURE_PLAN_WHOLE_PATTERN";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";
import { spelledCapturePlanNumber } from "./spelledCapturePlanNumber";

/**
 * A whole number of at least `minimum`, or null when the key is absent.
 */
export function wholeCapturePlanNumber(
  key: string,
  text: string | null,
  minimum: number,
): number | null {
  if (text === null) return null;
  const value: number | null = spelledCapturePlanNumber(
    text,
    CAPTURE_PLAN_WHOLE_PATTERN,
  );
  if (value === null || value < minimum)
    refuseCapturePlanValue(key, text, `a whole number of at least ${minimum}`);
  return value;
}
