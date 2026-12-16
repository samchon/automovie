import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieConstraintError,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBuildInstancedInstanceSetProps } from "../../scene/formation/IAutoMovieRenderBuildInstancedInstanceSetProps";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import type { IInstanceRepresentation } from "./IInstanceRepresentation";
import { exactPaletteMaterial } from "./exactPaletteMaterial";
import { flattenInstancedModel } from "./flattenInstancedModel";
import { flattenInstancedObject } from "./flattenInstancedObject";

/**
 * Prepare one prototype's complete LOD table and release it if a tier refuses.
 *
 * A tier whose supplied model or loaded object is already in `prepared` reuses
 * that representation; identity, not the model ID, proves the same source.
 * Representations made here enter `prepared` only when the whole table
 * succeeds, so a refusal releases nothing another prototype draws.
 */
export function prepareInstanceSetPrototypeRepresentation(
  input: IAutoMovieRenderBuildInstancedInstanceSetProps,
  prototype: IAutoMovieCompiledInstancePrototype,
  index: number,
  prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IInstanceRepresentation>,
): IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IInstanceRepresentation>, IAutoMovieConstraintError, null> {
  return constructOwnedSceneResources(
    (own: <Resource extends IOwnedResource>(resource: Resource) => Resource):
      IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IInstanceRepresentation>, IAutoMovieConstraintError, null> => {
      const tiers: Map<IAutoMovieCompiledFormationLod["tier"], IInstanceRepresentation> = new Map();
      const created: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IInstanceRepresentation> = new Map();
      const errors: IAutoMovieConstraintError[] = [];
      for (const [tierIndex, lod] of prototype.lod.entries()) {
        const model: IAutoMovieModel | undefined = input.models.get(lod.runtimeModel);
        const owner: string = `Instance set "${input.instanceSet.id}" prototype "${prototype.id}" LOD "${lod.tier}"`;
        const path: string = `$input.instanceSet.prototypes[${index}].lod[${tierIndex}].runtimeModel`;
        if (model === undefined) {
          errors.push({
            domain: "constraint", kind: "type", severity: "error", path, value: lod.runtimeModel,
            expected: "A supplied runtime model for the prototype tier",
            reason: `${owner} references missing runtime model "${lod.runtimeModel}".`,
            fix: "Supply that runtime model or refer to a model in the set's registry.",
          });
          continue;
        }
        const loaded: IAutoMovieRenderModelObject | undefined = input.prototypeObjects?.get(lod.runtimeModel);
        const source: IAutoMovieModel | IAutoMovieRenderModelObject = loaded ?? model;
        const reused: IInstanceRepresentation | undefined = prepared.get(source) ?? created.get(source);
        if (reused !== undefined) {
          tiers.set(lod.tier, reused);
          continue;
        }
        const shaped: ReturnType<typeof flattenInstancedModel> = loaded === undefined
          ? flattenInstancedModel(model, owner, undefined, `${path}.parts`)
          : flattenInstancedObject(loaded, owner, `${path}.parts`);
        if (!shaped.success) errors.push(...shaped.errors);
        if (shaped.value === null) continue;
        const representation: NonNullable<(typeof shaped)["value"]> = shaped.value;
        own(representation.geometry);
        if (loaded === undefined)
          for (const material of representation.materials) own(material);
        const tier: IInstanceRepresentation = {
          geometry: representation.geometry,
          ...(representation.parts === undefined ? {} : { parts: representation.parts }),
          materials: representation.materials.map(
            (material: THREE.Material): THREE.Material => own(exactPaletteMaterial(material, loaded !== undefined)),
          ),
        };
        created.set(source, tier);
        tiers.set(lod.tier, tier);
      }
      if (errors.length !== 0) return { success: false, value: null, errors };
      for (const [source, tier] of created) prepared.set(source, tier);
      return { success: true, value: tiers };
    },
    (result): boolean => result.success,
  );
}
