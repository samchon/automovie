import type { IAutoMovieMotionManner } from "@automovie/interface";

/** Bind the manner factors for openings read in clock order. */
export function prepareMotionMannerSpanFactor(
  modifiers: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold">,
  spans: IAutoMovieMotionManner.ISpans,
): (opening: string) => number {
  const { tempo, hold }: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold"> =
    modifiers;
  const factors: Map<string, number> = new Map();
  for (const name of spans.holds ?? ["ready", "strokeEnd"])
    factors.set(name, hold);
  for (const name of spans.fixed ?? []) factors.set(name, 1);
  return (opening): number => {
    const factor: number | undefined = factors.get(opening);
    if (factor === undefined) return tempo;
    factors.delete(opening);
    return factor;
  };
}
