import { CAPTURE_PLAN_ROUND_PATTERN } from "./CAPTURE_PLAN_ROUND_PATTERN";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";

/**
 * A round name, or null when the key is absent.
 */
export function capturePlanRoundName(
  key: string,
  text: string | null,
): string | null {
  if (text === null) return null;
  if (!CAPTURE_PLAN_ROUND_PATTERN.test(text))
    refuseCapturePlanValue(
      key,
      text,
      "a name of letters, digits, dots, underscores and hyphens",
    );
  return text;
}
