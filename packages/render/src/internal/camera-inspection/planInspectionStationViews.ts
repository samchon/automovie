import {
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineFraming,
  AutoMovieEngineMatrix4,
  AutoMovieEngineStaging,
  AutoMovieEngineText,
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
import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import { readInspectionView } from "../inspection-identity/readInspectionView";

/**
 * Name a view for every observation station a composed environment's
 * buildings owe, so a capture or the inspector can check each interior from
 * where it must be read.
 *
 * Every built environment, every space that states a volume and every station
 * `AutoMovieEngineBuiltEnvironment.spaceObservationStations` places gives one
 * view keyed `station/<space id>/<station id>`, such as
 * `station/hall/corner-x-minus-z-minus`. Each places the camera at the
 * station's eye looking at its target, at every second. A station with a null
 * pose has no view. The eyes are kept clear of the environment's staged
 * pieces, each measured as its model's rest extent through its staged
 * transform; the pieces lowered from a building itself, its walls, slabs and
 * doors, are not obstacles. Keys are in code-unit order.
 *
 * Merge the result into the production's `views`, letting the production's
 * own names win a clash:
 *
 * ```ts
 * const views = {
 *   ...AutoMovieRenderInspectionCamera.stationViews(environment),
 *   ...production.views,
 * };
 * ```
 *
 * @param environment The composed environment whose buildings and staged set
 *   are inspected.
 * @returns The station views by key, for {@link IResolveViewProps.views}.
 * @throws {Error} Naming the space and station, when a key is not a legal
 *   inspection view name because the space id holds `@`, `:`, `;`, `,` or
 *   whitespace, or when two buildings owe one key because they share a space
 *   id.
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
      AutoMovieEngineFraming.computeModelRestExtent(model);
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
      .sort(AutoMovieEngineText.compareCodeUnits)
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
