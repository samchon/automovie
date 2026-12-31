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
  fit: Pick<IPhotoFit, "controls" | "errors">,
  counts: ReadonlyMap<string, number>,
): IPhotoControlErrors | null {
  let best: IPhotoControlErrors | null = null;
  for (const row of fit.errors) {
    let total: number = 0;
    for (const view of row.views) {
      const count: number = counts.get(view) ?? 0;
      if (count === 0) {
        total = 0;
        break;
      }
      total += count;
    }
    if (total === 0) continue;
    if (total < fit.controls.length) return null;
    if (best === null || row.views.length > best.views.length) best = row;
  }
  return best;
}
