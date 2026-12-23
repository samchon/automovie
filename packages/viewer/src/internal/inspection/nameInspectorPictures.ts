import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { listInspectorPictures } from "./listInspectorPictures";

/**
 * The views and passes of a request as one text, equal for two requests of the
 * same pictures.
 */
export function nameInspectorPictures(
  request: IAutoMovieCapturePlanRequest,
): string {
  const { views, passes }: ReturnType<typeof listInspectorPictures> =
    listInspectorPictures(request, true);
  return JSON.stringify([views, passes]);
}
