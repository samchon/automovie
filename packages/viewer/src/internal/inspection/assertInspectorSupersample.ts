/** The number of samples along an edge must support one-step integer changes. */
export function assertInspectorSupersample(side: number): void {
  if (!Number.isSafeInteger(side) || side < 1)
    throw new RangeError(
      `A pixel has a whole number of samples a side, 1 or more, but got ${side}`,
    );
}
