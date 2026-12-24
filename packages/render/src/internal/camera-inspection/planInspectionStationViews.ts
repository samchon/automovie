import { AutoMovieGeometryText } from "@automovie/geometry";

import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IStationView } from "./IStationView";
import { isViewName } from "./isViewName";

/**
 * Plan fixed views for observation stations with a pose.
 *
 * Order keys by code unit. Refuse duplicate or illegal station names. Keep
 * staged-obstacle clearance when selecting station eyes.
 */
export function planInspectionStationViews(
  groups: readonly AutoMovieRenderInspectionCamera.IStationGroup[],
): Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> {
  const views: Map<string, IStationView> = new Map();
  for (const { building, space, stations } of groups)
    for (const station of stations) {
      if (station.pose === null) continue;
      const key: string = `station/${space}/${station.id}`;
      if (!isViewName(key))
        throw new Error(
          `Station view "${key}" of space "${space}" station "${station.id}" is not an inspection view name, which holds no @, :, ;, , or space`,
        );
      const prior: IStationView | undefined = views.get(key);
      if (prior !== undefined)
        throw new Error(
          `Station view "${key}" of space "${space}" station "${station.id}" is owed by both building "${prior.building}" and building "${building}"`,
        );
      views.set(key, {
        building,
        view: {
          position: station.pose.position,
          target: station.pose.target,
        },
      });
    }
  return Object.fromEntries(
    [...views.keys()]
      .sort(AutoMovieGeometryText.compareCodeUnits)
      .map(
        (
          key: string,
        ): [string, (seconds: number) => IAutoMovieRenderDrawView] => {
          const view: IAutoMovieRenderDrawView = views.get(key)!.view;
          return [key, (): IAutoMovieRenderDrawView => view];
        },
      ),
  );
}
