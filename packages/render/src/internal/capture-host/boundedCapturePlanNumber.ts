import { CAPTURE_PLAN_DECIMAL_PATTERN } from "./CAPTURE_PLAN_DECIMAL_PATTERN";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";
import { spelledCapturePlanNumber } from "./spelledCapturePlanNumber";

/**
 * A number in `[minimum, maximum]`, or null when the key is absent.
 */
export function boundedCapturePlanNumber(
  key: string,
  text: string | null,
  minimum: number,
  maximum: number,
): number | null {
  if (text === null) return null;
  const value: number | null = spelledCapturePlanNumber(
    text,
    CAPTURE_PLAN_DECIMAL_PATTERN,
  );
  if (value === null || value < minimum || value > maximum)
    refuseCapturePlanValue(
      key,
      text,
      maximum === Infinity
        ? `a number of at least ${minimum}`
        : `a number from ${minimum} to ${maximum}`,
    );
  return value;
}
