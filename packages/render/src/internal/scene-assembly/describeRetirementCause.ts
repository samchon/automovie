/**
 * Describe one retirement cause for an aggregate message. A diagnostic
 * description must not replace an original unprintable cause, so a cause whose
 * string coercion throws is named generically.
 */
export function describeRetirementCause(cause: unknown): string {
  try {
    return cause instanceof Error ? cause.message : String(cause);
  } catch {
    return "Unprintable retirement cause";
  }
}
