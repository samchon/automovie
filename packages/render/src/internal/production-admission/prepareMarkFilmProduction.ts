import {
  AutoMovieEngineCompositionContact,
  AutoMovieEnginePhysicalSkeleton,
} from "@automovie/engine";
import type {
  IAutoMovieContactReceipt,
  IAutoMovieMark,
  IAutoMoviePhysicalOwnershipEvent,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/**
 * Bind the film's mark readers to the kinds a consumer needs. The custom
 * reader can discover any kind. The engine's physical readers draw selected
 * families in their usual order after the film's seek to the same second.
 *
 * Mount-lifetime histories are prepared the first time their family is bound.
 * Callback histories belong to the placement and can reuse mutable storage,
 * so the corresponding reader prepares them when it samples that placement.
 */
export function prepareMarkFilmProduction(
  production: Pick<IAutoMovieRenderFilmProduction, "marks" | "performance">,
): NonNullable<IAutoMovieRenderDrawScene["prepareMarks"]> {
  function custom(t: number): readonly IAutoMovieMark[] {
    return production.marks?.(t) ?? [];
  }
  const performance: IAutoMovieRenderFilmProduction["performance"] =
    production.performance;
  if (performance === undefined) return () => (t) => [...custom(t)];
  const { bodies, metresPerNewton, maximumArrowLength } = performance;
  type Reader = NonNullable<IAutoMovieRenderDrawScene["marks"]>;
  let skeleton:
    | ReturnType<typeof AutoMovieEnginePhysicalSkeleton.prepareMark>
    | undefined;
  let stableContacts: Reader | undefined;
  let stableSupports: Reader | undefined;

  const prepareContacts = (): Reader => {
    const receipts: readonly IAutoMovieContactReceipt[] =
      typeof performance.contacts === "function"
        ? performance.contacts()
        : performance.contacts;
    const ownership: readonly IAutoMoviePhysicalOwnershipEvent[] | undefined =
      typeof performance.ownership === "function"
        ? performance.ownership()
        : performance.ownership;
    return AutoMovieEngineCompositionContact.prepareMarkContacts({
      receipts,
      metresPerNewton,
      ...(maximumArrowLength === undefined
        ? {}
        : { maximumLength: maximumArrowLength }),
      ...(ownership === undefined ? {} : { ownership }),
    });
  };
  function prepareSupports(
    supports: IAutoMovieRenderFilmProduction.ISupportHistory,
  ): Reader {
    return AutoMovieEngineCompositionContact.prepareMarkSupportWrenches({
      wrenches: supports.wrenches,
      interval: supports.interval,
      metresPerNewton,
    });
  }
  return (asks): Reader => {
    const markSkeleton: typeof skeleton =
      asks("joint") || asks("bone")
        ? (skeleton ??= AutoMovieEnginePhysicalSkeleton.prepareMark(bodies))
        : undefined;
    const markContacts: Reader | undefined =
      asks("contact") ||
      (maximumArrowLength !== undefined && asks("contact/clamped"))
        ? typeof performance.contacts === "function" ||
          typeof performance.ownership === "function"
          ? (t: number): readonly IAutoMovieMark[] => prepareContacts()(t)
          : (stableContacts ??= prepareContacts())
        : undefined;
    const supportHistory: typeof performance.supports = performance.supports;
    const supportsRequested: boolean =
      asks("support/allocated") || asks("support/shortfall");
    const markSupports: Reader | undefined =
      supportsRequested &&
      supportHistory !== undefined &&
      typeof supportHistory !== "function"
        ? (stableSupports ??= prepareSupports(supportHistory))
        : undefined;
    return (t: number): IAutoMovieMark[] => {
      const liveSupports:
        | IAutoMovieRenderFilmProduction.ISupportHistory
        | undefined =
        supportsRequested && typeof performance.supports === "function"
          ? performance.supports()
          : undefined;
      return [
        ...custom(t),
        ...(markSkeleton === undefined ? [] : markSkeleton(performance.frame())),
        ...(markContacts?.(t) ?? []),
        ...(liveSupports === undefined
          ? (markSupports?.(t) ?? [])
          : prepareSupports(liveSupports)(t)),
      ];
    };
  };
}
