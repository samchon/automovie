import type { CSSProperties } from "react";

/**
 * The values of an element that the style sheet's rules calculate with, such as
 * its share of the time, as custom properties.
 */
export function styleInspectorValues(
  values: Readonly<Record<`--am-${string}`, number>>,
): CSSProperties {
  return values as CSSProperties;
}
