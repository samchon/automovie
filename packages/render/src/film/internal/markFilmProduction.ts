import {
  AutoMovieEngineCompositionContact,
  AutoMovieEnginePhysicalSkeleton,
} from "@automovie/engine";
import type { IAutoMovieMark } from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../IAutoMovieRenderFilmProduction";

/**
 * Every mark a mounted film supplies at an exact second: its own `marks`, then,
 * when it supplies a physical performance, the skeleton of its displayed bodies
 * (`joint`, `bone`), the contact forces of that second (`contact`) and, when
 * the performance supplies its support wrenches, the allocated support force
 * and any shortfall (`support/allocated`, `support/shortfall`), as the engine's
 * producers draw them.
 *
 * The Viewer page and the draw-only page both hand these to the inspection, so
 * `marks=joint` or `marks=contact` draws the same thing in every host. Call it
 * after the film's `seek` to the same second.
 */
export function markFilmProduction(
  production: Pick<IAutoMovieRenderFilmProduction, "marks" | "performance">,
  seconds: number,
): IAutoMovieMark[] {
  const performance: IAutoMovieRenderFilmProduction["performance"] =
    production.performance;
  if (performance === undefined)
    return [...(production.marks?.(seconds) ?? [])];
  const supports:
    | ReturnType<NonNullable<typeof performance.supports>>
    | undefined = performance.supports?.();
  return [
    ...(production.marks?.(seconds) ?? []),
    ...AutoMovieEnginePhysicalSkeleton.mark({
      bodies: performance.bodies,
      frame: performance.frame(),
    }),
    ...AutoMovieEngineCompositionContact.markContacts({
      receipts: performance.contacts(),
      seconds,
      metresPerNewton: performance.metresPerNewton,
      ...(performance.maximumArrowLength === undefined
        ? {}
        : { maximumLength: performance.maximumArrowLength }),
      ...(performance.ownership === undefined
        ? {}
        : { ownership: performance.ownership() }),
    }),
    ...(supports === undefined
      ? []
      : AutoMovieEngineCompositionContact.markSupportWrenches({
          wrenches: supports.wrenches,
          interval: supports.interval,
          seconds,
          metresPerNewton: performance.metresPerNewton,
        })),
  ];
}
