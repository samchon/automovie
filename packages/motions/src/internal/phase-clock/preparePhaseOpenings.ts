import type { IPhaseTimingLayout } from "./IPhaseTimingLayout";
import { prepareMotionMannerSpanFactor } from "./prepareMotionMannerSpanFactor";

/**
 * Each phase's opening second on the clock a layout's durations build, laid
 * out in one pass without building the clock.
 *
 * The pass carries the raw and the stretched prefix through the spans in
 * order, with the same additions the sequence, phrase and stretch clocks make,
 * so every opening equals the built clock's `time` of that phase exactly. Each
 * span's manner factor is read once, in span order, as the manner transform
 * reads it. Where the built clock would refuse the durations (no length at all,
 * or a factor that is not positive) or a provisional sum could overflow, the
 * reader returns undefined and the caller builds the clock to decide.
 *
 * Follows OpenTimelineIO's `Track::range_of_all_children` (`363d71e`,
 * `src/opentimelineio/track.cpp` L222), which carries the preceding end
 * through ordered children in one pass.
 *
 * @param layout The layout of the clock the caller builds.
 * @param count The number of phases.
 * @returns The reader of each phase's opening second, by the phase's index,
 *   from the phases' durations; undefined where the built clock decides.
 */
export function preparePhaseOpenings(
  layout: IPhaseTimingLayout,
  count: number,
): (durations: readonly number[]) => readonly number[] | undefined {
  const stretched: boolean =
    layout.modifiers.tempo !== 1 || layout.modifiers.hold !== 1;
  const factor: ((opening: string) => number) | undefined = stretched
    ? prepareMotionMannerSpanFactor(layout.modifiers, layout.manner)
    : undefined;
  const weights: readonly number[] = layout.spans.map(
    ({ opening }: IPhaseTimingLayout["spans"][number]): number =>
      factor === undefined ? 1 : factor(opening),
  );
  const largest: number = Math.max(1, ...weights);
  const positive: boolean = weights.every(
    (weight: number): boolean => weight > 0,
  );
  return (durations: readonly number[]): readonly number[] | undefined => {
    if (positive === false) return undefined;
    const openings: number[] = new Array<number>(count).fill(0);
    let raw: number = 0;
    let shown: number = 0;
    layout.spans.forEach(
      (span: IPhaseTimingLayout["spans"][number], k: number): void => {
        const duration: number =
          "index" in span ? durations[span.index]! : span.duration;
        if ("index" in span) openings[span.index] = stretched ? shown : raw;
        const end: number = raw + duration;
        if (stretched) shown += weights[k]! * (end - raw);
        raw = end;
      },
    );
    return (stretched ? shown : raw) > 0 && 2 * raw * largest !== Infinity
      ? openings
      : undefined;
  };
}
