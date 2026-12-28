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
  const counts: Map<string, number> = new Map();
  const stride: number = fit.levels.length;
  for (const [i, view] of fit.views.entries()) {
    let count: number = 0;
    const end: number = Math.min(profile.length, (i + 1) * stride);
    for (let j: number = i * stride; j < end; ++j)
      if (profile[j] !== null) ++count;
    counts.set(view, count);
  }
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
