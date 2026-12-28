import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/** Whether the padded bounds of two proxies meet. */
export function areProxyBoxesOverlapping(
  { bounds: a }: IPersistentBodyProxy,
  { bounds: b }: IPersistentBodyProxy,
): boolean {
  return (
    a[0]! <= b[3]! &&
    b[0]! <= a[3]! &&
    a[1]! <= b[4]! &&
    b[1]! <= a[4]! &&
    a[2]! <= b[5]! &&
    b[2]! <= a[5]!
  );
}
