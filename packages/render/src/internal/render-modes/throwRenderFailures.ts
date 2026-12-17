/** Preserve a sole cause by identity and keep multiple failures in operation order. */
export function throwRenderFailures(failures: readonly unknown[]): void {
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(
      failures,
      "Render-mode setup or restoration failed.",
    );
}
