/**
 * The failure `type` of a success-discriminated result, or null when it
 * succeeded.
 */
export function failureType(
  result:
    | { readonly success: true }
    | { readonly success: false; readonly type: string },
): string | null {
  return result.success ? null : result.type;
}
