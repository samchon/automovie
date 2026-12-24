import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import { listInspectorPictures } from "./listInspectorPictures";
import { refuseInspectorPass } from "./refuseInspectorPass";

/**
 * The pass a request's inspection is judged in: its first one the subject can be
 * drawn in, so a pass it lacks does not take the others with it, or the first of
 * all when it lacks every one.
 */
export function chooseInspectorPass(
  instance: Pick<IAutoMovieRenderDrawScene, "passes">,
  request: IAutoMovieCapturePlanRequest,
): string {
  const { passes }: { passes: readonly string[] } = listInspectorPictures(
    request,
    true,
  );
  return (
    passes.find(
      (id: string): boolean =>
        refuseInspectorPass(instance, request.inspection, id) === null,
    ) ?? request.inspection.shade
  );
}
