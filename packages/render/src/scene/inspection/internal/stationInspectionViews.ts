import {
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineFilm,
  AutoMovieEngineMatrix4,
  AutoMovieEngineStaging,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieEnvironment,
  IAutoMovieInspectionView,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieSpaceObservationStation,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawView } from "../../../draw/IAutoMovieRenderDrawView";
import { readInspectionView } from "./readInspectionView";

/*
 * The named inspection views of every observation station a composed
 * environment's buildings owe.
 *
 * Every built environment, every space that states a volume and every station
 * with a pose gives one view keyed `station/<space id>/<station id>`, placing
 * the camera at the station's eye and aiming it at the station's target at
 * every second. The stations are placed clear of the environment's staged
 * pieces, each measured as its model's rest extent through its staged
 * transform; the pieces lowered from a building itself (nodes
 * `<building id>/<element id>`) are its walls and slabs rather than furniture,
 * so they are not obstacles, and a piece whose model has no rest extent is
 * none either. Keys are in code-unit order.
 *
 * It throws an `Error` naming the space and station for a key that is not a
 * legal inspection view name, which `readInspectionView` decides, and for a
 * key two buildings both produce because they share a space id.
 */
export function stationInspectionViews(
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
      AutoMovieEngineFilm.computeModelRestExtent(model);
    if (rest !== null) obstacles.push(stagedBox(piece, rest));
  }

  const views: Map<string, IStationView> = new Map();
  for (const building of environment.builtEnvironments)
    for (const space of building.spaces) {
      const stations: IAutoMovieSpaceObservationStation[] =
        AutoMovieEngineBuiltEnvironment.spaceObservationStations(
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
      .sort((left: string, right: string): number =>
        left < right ? -1 : left > right ? 1 : 0,
      )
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

/*
 * One station's view and the building that owes it.
 */
interface IStationView {
  /*
   * The building whose space owes the station.
   */
  building: string;

  /*
   * The station's eye and target.
   */
  view: IAutoMovieRenderDrawView;
}

/*
 * The world box of one staged piece: its model's rest extent with all eight
 * corners carried through its staged transform.
 */
function stagedBox(
  piece: IAutoMovieStageSetPiece,
  rest: IAutoMovieSubjectBox,
): IAutoMovieSubjectBox {
  const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(piece);
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const x of [rest.min.x, rest.max.x])
    for (const y of [rest.min.y, rest.max.y])
      for (const z of [rest.min.z, rest.max.z]) {
        const corner: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformPoint(
          matrix,
          { x, y, z },
        );
        min.x = Math.min(min.x, corner.x);
        min.y = Math.min(min.y, corner.y);
        min.z = Math.min(min.z, corner.z);
        max.x = Math.max(max.x, corner.x);
        max.y = Math.max(max.y, corner.y);
        max.z = Math.max(max.z, corner.z);
      }
  return { min, max };
}

/*
 * Whether a key reads back as the bare named view it spells, so a capture
 * request can name it. The inspection view grammar owns what a name may hold.
 */
function isViewName(key: string): boolean {
  const view: IAutoMovieResult<IAutoMovieInspectionView> =
    readInspectionView(key);
  return view.success && view.value.type === "named" && view.value.name === key;
}
