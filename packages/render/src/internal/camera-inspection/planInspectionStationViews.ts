import { AutoMovieCoreBuiltEnvironment, AutoMovieCoreFraming } from "@automovie/core";
import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieEnvironment,
  IAutoMovieModel,
  IAutoMovieSpaceObservationStation,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import type { IStationView } from "./IStationView";
import { isViewName } from "./isViewName";
import { stagedBox } from "./stagedBox";

/**
 * Plan fixed views for observation stations with a pose.
 *
 * Order keys by code unit. Refuse duplicate or illegal station names. Keep
 * staged-obstacle clearance when selecting station eyes.
 */
export function planInspectionStationViews(
  environment: IAutoMovieEnvironment,
): Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> {
  const lowered: Set<string> = new Set(
    environment.builtEnvironments.flatMap(
      (building: IAutoMovieBuiltEnvironment): string[] =>
        building.elements
          .filter(
            (element: IAutoMovieBuiltElement): boolean =>
              element.model !== null,
          )
          .map(
            (element: IAutoMovieBuiltElement): string =>
              `${building.id}/${element.id}`,
          ),
    ),
  );
  const models: Map<string, IAutoMovieModel> = new Map(
    environment.runtime.models.map(
      (model: IAutoMovieModel): [string, IAutoMovieModel] => [model.id, model],
    ),
  );
  const obstacles: IAutoMovieSubjectBox[] = [];
  for (const piece of environment.stage.set) {
    if (lowered.has(piece.node)) continue;
    const model: IAutoMovieModel | undefined = models.get(piece.model);
    if (model === undefined) continue;
    const rest: IAutoMovieComputeModelRestExtent.IResult =
      AutoMovieCoreFraming.computeModelRestExtent(model);
    if (rest !== null) obstacles.push(stagedBox(piece, rest));
  }

  const views: Map<string, IStationView> = new Map();
  for (const building of environment.builtEnvironments)
    for (const space of building.spaces) {
      const stations: IAutoMovieSpaceObservationStation[] =
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(
          building,
          space.id,
          { obstacles },
        );
      for (const station of stations) {
        if (station.pose === null) continue;
        const key: string = `station/${space.id}/${station.id}`;
        if (!isViewName(key))
          throw new Error(
            `Station view "${key}" of space "${space.id}" station "${station.id}" is not an inspection view name, which holds no @, :, ;, , or space`,
          );
        const prior: IStationView | undefined = views.get(key);
        if (prior !== undefined)
          throw new Error(
            `Station view "${key}" of space "${space.id}" station "${station.id}" is owed by both building "${prior.building}" and building "${building.id}"`,
          );
        views.set(key, {
          building: building.id,
          view: {
            position: station.pose.position,
            target: station.pose.target,
          },
        });
      }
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
