import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/** Whether the padded bounds of two proxies meet. */
export function areProxyBoxesOverlapping(
  a: IPersistentBodyProxy,
  b: IPersistentBodyProxy,
): boolean {
  return (
    a.padMinX <= b.padMaxX &&
    b.padMinX <= a.padMaxX &&
    a.padMinY <= b.padMaxY &&
    b.padMinY <= a.padMaxY &&
    a.padMinZ <= b.padMaxZ &&
    b.padMinZ <= a.padMaxZ
  );
}
