import { refuseCapturePlanValue } from "./refuseCapturePlanValue";

/**
 * A subject name, or null when the key is absent.
 */
export function parseCapturePlanRequestSubject(
  text: string | null,
): string | null {
  if (text === null) return null;
  if (text.trim() === "")
    refuseCapturePlanValue("subject", text, "a subject name");
  return text;
}
