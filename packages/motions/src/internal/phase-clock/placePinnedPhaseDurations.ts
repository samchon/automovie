import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import { prepareMotionMannerSpanFactor } from "./prepareMotionMannerSpanFactor";

/** Lay fixed pins in order while retaining both clocks' arithmetic. */
export function placePinnedPhaseDurations(
  layout: IPhaseTimingLayout,
  durations: readonly number[],
  pins: ReadonlyMap<number, number>,
): readonly number[] | undefined {
  if (
    !durations.every(Number.isFinite) ||
    ![...pins.values()].every(Number.isFinite)
  )
    return undefined;

  const stretched: boolean =
    layout.modifiers.tempo !== 1 || layout.modifiers.hold !== 1;
  const factor: (opening: string) => number = stretched
    ? prepareMotionMannerSpanFactor(layout.modifiers, layout.manner)
    : () => 1;
  const placed: number[] = durations.slice();
  let raw: number = 0;
  let shown: number = 0;
  let rawInitial: number = 0;
  let shownInitial: number = 0;
  let largestFactor: number = 1;
  for (const span of layout.spans) {
    const weight: number = factor(span.opening);
    if (weight <= 0 || !Number.isFinite(weight)) return undefined;
    largestFactor = Math.max(largestFactor, weight);
    const original: number = "index" in span ? durations[span.index]! : span.duration;
    const rawInitialEnd: number = rawInitial + original;
    if (stretched) shownInitial += weight * (rawInitialEnd - rawInitial);
    rawInitial = rawInitialEnd;
    let duration: number = original;
    if ("index" in span) {
      const pin: number | undefined = pins.get(span.index);
      if (pin !== undefined) {
        duration = Math.max(0, pin - (stretched ? shown : raw));
        placed[span.index] = duration;
      }
    }
    const rawEnd: number = raw + duration;
    if (stretched) shown += weight * (rawEnd - raw);
    raw = rawEnd;
  }
  // If the original first clock would fail or a provisional span could
  // overflow, let the original admission order decide the result.
  const initialEnd: number = stretched ? shownInitial : rawInitial;
  return initialEnd > 0 && Number.isFinite(2 * rawInitial * largestFactor)
    ? placed
    : undefined;
}
