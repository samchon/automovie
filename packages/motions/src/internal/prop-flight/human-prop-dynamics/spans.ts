/**
 * A drive's stretches between the seconds its input jumps at, those strictly
 * inside it, ascending and distinct.
 */
export function spans(
  start: number,
  end: number,
  breaks: readonly number[] = [],
): [number, number][] {
  const cuts: number[] = [
    start,
    ...[...breaks]
      .filter((t: number): boolean => t > start && t < end)
      .sort((a: number, b: number): number => a - b)
      .filter(
        (t: number, i: number, all: number[]): boolean =>
          i === 0 || t > all[i - 1]!,
      ),
    end,
  ];
  return cuts
    .slice(1)
    .map((to: number, i: number): [number, number] => [cuts[i]!, to]);
}
