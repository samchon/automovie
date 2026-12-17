import { AutoMovieCorePlanting } from "@automovie/core";
import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMoviePlantingDetail,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBuildPlantingObjectProps } from "../../scene/geometry/IAutoMovieRenderBuildPlantingObjectProps";
import type { IDrawnPlantingLevel } from "./IDrawnPlantingLevel";
import type { IOwnedResource } from "./IOwnedResource";
import { buildGeometry } from "./buildGeometry";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { samePlainValue } from "./samePlainValue";

/** What was drawn before an edit. */
export interface IPlantingDrawing {
  props: IAutoMovieRenderBuildPlantingObjectProps;
  levels: readonly IDrawnPlantingLevel[];
}

/**
 * Upload every level's wood and leaves, keeping each geometry of `previous`
 * whose inputs stay the same.
 *
 * Only changed parts are built again, as `generator` of ProcThreeTree does with
 * its own parts (68fe2ed, `editor/generate.js`). New geometries are released
 * when a level is refused.
 */
export function drawPlantingLevels(
  props: IAutoMovieRenderBuildPlantingObjectProps,
  previous: IPlantingDrawing | null,
): IAutoMovieResult<IDrawnPlantingLevel[], IAutoMovieGeometryError, null> {
  const { plant, leaf } = props;
  const sameBranches: boolean =
    previous !== null &&
    samePlainValue(plant.branches, previous.props.plant.branches);
  const sameLeaves: boolean =
    previous !== null &&
    samePlainValue(plant.leaves, previous.props.plant.leaves) &&
    samePlainValue(leaf, previous.props.leaf);
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
    ): IAutoMovieResult<IDrawnPlantingLevel[], IAutoMovieGeometryError, null> => {
      function upload(
        mesh: IAutoMovieMesh,
      ): IAutoMovieResult<THREE.BufferGeometry, IAutoMovieGeometryError, null> {
        const built = buildGeometry({ type: "mesh", mesh });
        return built.success
          ? { success: true, value: own(built.value) }
          : { ...built, value: null };
      }
      const drawn: IDrawnPlantingLevel[] = [];
      for (const level of props.levels) {
        const { detail } = level;
        const old: IDrawnPlantingLevel | undefined = previous?.levels.find(
          ({ tier }): boolean => tier === level.tier,
        );
        const keptWood: THREE.BufferGeometry | undefined =
          sameBranches && old !== undefined && sameWood(detail, old.detail)
            ? old.wood
            : undefined;
        const keptLeaves: THREE.BufferGeometry | undefined =
          sameLeaves && old !== undefined && sameFoliage(detail, old.detail)
            ? old.leaves
            : undefined;
        if (keptWood !== undefined && keptLeaves !== undefined) {
          drawn.push({ ...old!, ...level });
          continue;
        }
        const prepared = AutoMovieCorePlanting.prepareMeshPlanting({
          plant,
          detail,
          ...(leaf === undefined ? {} : { leaf }),
        });
        if (!prepared.success) return prepared;
        const { plan, buildWood, buildLeaves } = prepared.value;
        let wood: THREE.BufferGeometry | undefined = keptWood;
        if (wood === undefined) {
          const mesh = buildWood();
          if (!mesh.success) return mesh;
          const uploaded = upload(mesh.value);
          if (!uploaded.success) return uploaded;
          wood = uploaded.value;
        }
        let leaves: THREE.BufferGeometry | undefined = keptLeaves;
        if (leaves === undefined) {
          const uploaded = upload(buildLeaves());
          if (!uploaded.success) return uploaded;
          leaves = uploaded.value;
        }
        drawn.push({ ...level, plan, wood, leaves });
      }
      return { success: true, value: drawn };
    },
    (result): boolean => result.success,
  );
}

/** Whether two levels draw the same wood of one plant. */
function sameWood(
  a: IAutoMoviePlantingDetail,
  b: IAutoMoviePlantingDetail,
): boolean {
  return (
    a.tolerance === b.tolerance &&
    a.ringSpacing === b.ringSpacing &&
    a.minRadius === b.minRadius &&
    a.joinDeg === b.joinDeg
  );
}

/** Whether two levels draw the same leaves of one plant. */
function sameFoliage(
  a: IAutoMoviePlantingDetail,
  b: IAutoMoviePlantingDetail,
): boolean {
  return a.leafShare === b.leafShare && a.maxLeafGrowth === b.maxLeafGrowth;
}
