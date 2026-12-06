/**
 * Name the sign of the order.
 */
export function captureFindingChangeOf(
  order: number,
): "worse" | "better" | "same" {
  return order > 0 ? "worse" : order < 0 ? "better" : "same";
}
