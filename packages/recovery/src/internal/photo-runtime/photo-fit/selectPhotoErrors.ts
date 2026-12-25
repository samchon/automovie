import type { IPhotoControlErrors } from "./IPhotoControlErrors";
import type { IPhotoFit } from "./IPhotoFit";

/**
 * Find the test that speaks for a profile: the largest tested set of views the
 * profile has readings in.
 *
 * Each tested set the profile touches completely must hold at least as many
 * readings as there are controls. That is a coverage floor, which cannot
 * guarantee uniqueness. A view set without a test of its own, such as a side
 * view alone, supports no estimate.
 */
export function selectPhotoErrors(
  fit: Pick<IPhotoFit, "controls" | "views" | "levels" | "errors">,
  profile: readonly (number | null)[],
): IPhotoControlErrors | null {
  const counts: Map<string, number> = new Map(
    fit.views.map((view: string, i: number): [string, number] => [
      view,
      profile.slice(i * fit.levels.length, (i + 1) * fit.levels.length)
        .filter((x: number | null): boolean => x !== null).length,
    ]),
  );
  let best: IPhotoControlErrors | null = null;
  for (const row of fit.errors) {
    const read: number[] = row.views.map(
      (view: string): number => counts.get(view)!,
    );
    if (read.includes(0)) continue;
    if (
      read.reduce((a: number, b: number): number => a + b) <
      fit.controls.length
    )
      return null;
    if (best === null || row.views.length > best.views.length) best = row;
  }
  return best;
}
