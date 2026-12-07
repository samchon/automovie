import { CAPTURE_PLAN_DECIMAL_PATTERN } from "./CAPTURE_PLAN_DECIMAL_PATTERN";
import { capturePlanItems } from "./capturePlanItems";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";
import { spelledCapturePlanNumber } from "./spelledCapturePlanNumber";

/**
 * Seconds separated by commas, each zero or more; at least one when `required`.
 */
export function parseCapturePlanRequestSeconds(
  key: string,
  text: string,
  required: boolean,
): number[] {
  const values: number[] = capturePlanItems(text).map(
    (item: string): number => {
      const value: number | null = spelledCapturePlanNumber(
        item,
        CAPTURE_PLAN_DECIMAL_PATTERN,
      );
      if (value === null || value < 0)
        refuseCapturePlanValue(
          key,
          text,
          "seconds of zero or more separated by commas",
        );
      return value;
    },
  );
  if (required && values.length === 0)
    refuseCapturePlanValue(
      key,
      text,
      "one or more seconds separated by commas",
    );
  return values;
}
