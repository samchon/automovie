import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/**
 * Plan fixed views for observation stations with a pose, beside the views a
 * production states itself.
 *
 * Order names by code unit. A stated view takes the place of the station view
 * of its name.
 */
export function planInspectionStationViews(
  groups: readonly AutoMovieRenderInspectionCamera.IStationGroup[],
  own: Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>>,
): Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> {
  const views: Map<string, (seconds: number) => IAutoMovieRenderDrawView> =
    new Map();
  for (const { building, space, stations } of groups)
    for (const { id, pose } of stations) {
      if (pose === null) continue;
      const view: IAutoMovieRenderDrawView = {
        position: pose.position,
        target: pose.target,
      };
      views.set(
        `station/${building}/${space}/${id}`,
        (): IAutoMovieRenderDrawView => view,
      );
    }
  for (const [name, view] of Object.entries(own)) views.set(name, view);
  return Object.fromEntries(
    [...views].sort(([left], [right]) =>
      AutoMovieGeometryText.compareCodeUnits(left, right),
    ),
  );
}
