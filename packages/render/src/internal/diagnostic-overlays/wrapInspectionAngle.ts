/**
 * An angle in (-π, π].
 */
export function wrapInspectionAngle(angle: number): number {
  const wrapped: number = angle % (2 * Math.PI);
  return wrapped > Math.PI
    ? wrapped - 2 * Math.PI
    : wrapped <= -Math.PI
      ? wrapped + 2 * Math.PI
      : wrapped;
}
