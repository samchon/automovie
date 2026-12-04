import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareFirstHumanBinding,
} from "../../authoring/internal/prepareFirstHumanBinding";
import {
  HUMAN_PERFORMANCE_PROP_MATERIAL,
} from "../../perform/internal/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type {
  IHumanPerformancePropMaterial,
} from "../../perform/internal/IHumanPerformancePropMaterial";
import type {
  IHumanPerformancePropMaterialReader,
} from "../../perform/internal/IHumanPerformancePropMaterialReader";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type {
  IHumanMaterialContactSnapshot,
} from "./IHumanMaterialContactSnapshot";
import type {
  IHumanPreparedMaterialContactSite,
} from "./IHumanPreparedMaterialContactSite";
import { humanMaterialContactPerimeter } from "./humanMaterialContactPerimeter";
import {
  readHumanMaterialContactSnapshot,
} from "./readHumanMaterialContactSnapshot";

/*
 * Snapshot a named face's perimeter at the plan's chosen key. Later site
 * reads follow the displayed articulation with that same perimeter.
 */
export function prepareHumanMaterialContact(
  reader: IHumanPerformancePropMaterialReader,
  id: string,
): (
  t: number,
  snapshot?: IHumanMaterialContactSnapshot,
) => IHumanPreparedMaterialContactSite | undefined {
  const performance: IHumanPerformancePropMaterial | undefined =
    reader[HUMAN_PERFORMANCE_PROP_MATERIAL];
  const readSite = prepareFirstHumanBinding(
    () => performance?.prepareSite(id) ?? reader.prepareSite?.(id),
  );
  function selected(
    declarations: readonly IAutoMovieAffordance[],
  ): IAutoMovieAffordance | undefined {
    return declarations.find((item: IAutoMovieAffordance) => item.id === id);
  }
  function prepareSite(
    named: IAutoMovieAffordance | undefined,
  ): MaterialSite | null {
    if (named === undefined) return null;
    const perimeter: readonly IAutoMovieVector3[] | undefined =
      humanMaterialContactPerimeter(named);
    if (perimeter === undefined) return null;
    const outline: readonly IAutoMovieVector3[] = perimeter;
    const local: IAutoMovieRigidTransform = {
      position: named.frame.translation,
      rotation: named.frame.rotation,
    };
    function at(
      t: number,
      snap?: IHumanMaterialContactSnapshot,
    ): IHumanMaterialContactFace {
      return {
        frame:
          readSite()?.(t, snap?.placed, named) ??
          AutoMovieEngineRigidTransform.prepareCompose(
            snap?.frame ?? reader.frame(t),
          )(local),
        outline,
      };
    }
    return (opening, sampled): IHumanPreparedMaterialContactSite => ({
      support: { kind: "prop", subject: reader.prop.subject, point: id },
      prepareContact: () =>
        AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
          {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
          outline,
        ),
      opening: (): IHumanMaterialContactFace => at(opening, sampled),
      at: (t: number): IHumanMaterialContactFace => at(t),
    });
  }
  const fixed =
    reader.snapshot === undefined || performance?.fixed === true
      ? prepareFirstHumanBinding(() =>
          prepareSite(selected(reader.prop.affordances ?? [])),
        )
      : undefined;
  return (t, snapshot): IHumanPreparedMaterialContactSite | undefined => {
    if (fixed !== undefined) return fixed()?.(t, snapshot);
    const sampled: IHumanMaterialContactSnapshot =
      snapshot ?? readHumanMaterialContactSnapshot(reader, t);
    return prepareSite(
      selected(sampled.posed?.affordances ?? reader.prop.affordances ?? []),
    )?.(t, sampled);
  };
}

type MaterialSite = (
  opening: number,
  sampled?: IHumanMaterialContactSnapshot,
) => IHumanPreparedMaterialContactSite;
