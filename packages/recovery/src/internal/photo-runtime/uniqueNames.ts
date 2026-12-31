/** A repeated name would leave one of its columns unread. */
export function uniqueNames(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every((name: unknown): boolean => typeof name === "string") &&
    new Set(value).size === value.length;
}
