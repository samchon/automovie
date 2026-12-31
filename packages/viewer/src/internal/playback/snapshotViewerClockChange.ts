import type { ViewerClockChange } from "./ViewerClockChange";

/** Copy a declaration once before checking its bounds or advancing a clock. */
export function snapshotViewerClockChange(
  change: ViewerClockChange,
): ViewerClockChange {
  const { clock, interval, grid, rate, mode }: ViewerClockChange = change;
  return {
    ...(clock !== undefined ? { clock } : {}),
    ...(interval !== undefined
      ? { interval: [interval[0], interval[1]] }
      : {}),
    ...(grid !== undefined
      ? { grid: grid === null ? null : snapshotGrid(grid) }
      : {}),
    ...(rate !== undefined ? { rate } : {}),
    ...(mode !== undefined ? { mode } : {}),
  };
}

/** Use the numerator and denominator from the same declared rate. */
function snapshotGrid({
  origin,
  rate,
}: NonNullable<ViewerClockChange["grid"]>): NonNullable<ViewerClockChange["grid"]> {
  return { origin, rate: { numerator: rate.numerator, denominator: rate.denominator } };
}
