import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

/**
 * The views and the passes whose pictures a page shows of a request.
 *
 * The inspection's shade is the first pass, so the list starts with it. A page
 * that shows a renderer's own canvas has room for one picture.
 *
 * @param request The request.
 * @param several Whether the page can show several pictures.
 */
export function listInspectorPictures(
  request: Pick<IAutoMovieCapturePlanRequest, "views" | "passes"> & {
    readonly inspection: Pick<
      IAutoMovieCapturePlanRequest["inspection"],
      "shade"
    >;
  },
  several: boolean,
): IInspectorPictures {
  const passes: string[] = [
    request.inspection.shade,
    ...request.passes.slice(1),
  ];
  const { views }: typeof request = request;
  return several
    ? { views, passes, missing: 0 }
    : {
        views: views.slice(0, 1),
        passes: passes.slice(0, 1),
        missing: views.length * passes.length - 1,
      };
}

/** What a page shows of a request. */
interface IInspectorPictures {
  /** The view texts, a row each. */
  readonly views: readonly string[];

  /** The pass ids, a column each. */
  readonly passes: readonly string[];

  /** How many pictures of the request the page cannot show. */
  readonly missing: number;
}
