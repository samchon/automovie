import { AutoMovieEngineMath } from "@automovie/engine";

/** Locate the first observed departure from a held span. */
export function slideRelease(
  start: number,
  end: number,
  h: number,
  force: (t: number) => number,
  held: number,
): number {
  let below: number = start;
  if (force(start) > held) return start;
  while (below < end) {
    const step: number = below + h;
    const next: number = step > below ? Math.min(end, step) : end;
    const middle: number = below + (next - below) / 2;
    for (const above of [middle, next]) {
      if (force(above) > held) {
        // Equality includes a plateau. Bisect its strict positive exit,
        // since any earlier zero within the plateau still holds the prop.
        return AutoMovieEngineMath.bracketedBisection(
          (t: number): boolean => force(t) <= held,
          below,
          above,
          h * 2 ** -40,
        );
      }
      below = above;
    }
  }
  return end;
}
