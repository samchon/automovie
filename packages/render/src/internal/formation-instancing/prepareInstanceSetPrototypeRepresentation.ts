import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieConstraintError,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBuildInstancedInstanceSetProps } from "../../scene/formation/IAutoMovieRenderBuildInstancedInstanceSetProps";
import type { IAutoMovieRenderFormationMotion } from "../../scene/formation/IAutoMovieRenderFormationMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { materialTextureBindings } from "../material-textures/materialTextureBindings";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import type { IRigidPrototype } from "./IRigidPrototype";
import { animateFormationTier } from "./animateFormationTier";
import { exactPaletteMaterial } from "./exactPaletteMaterial";
import { fillMissingTiers } from "./fillMissingTiers";
import { flattenInstancedModel } from "./flattenInstancedModel";
import { flattenInstancedObject } from "./flattenInstancedObject";
import { readRigidPrototype } from "./readRigidPrototype";

/**
 * Prepare one prototype's complete LOD table.
 *
 * A tier whose supplied model or loaded object is already in `prepared` reuses
 * that representation. Adjacent generated records can also share geometry
 * when the complete rigid input agrees and materials can be cloned safely.
 *
 * A tier whose model is missing or cannot be drawn takes the nearest tier that can
 * be, the finer of two, and textures that nobody resolves are left out. Each is
 * named by an error beside the table, which is null only where no tier has a model
 * to draw.
 */
export function prepareInstanceSetPrototypeRepresentation(
  input: IAutoMovieRenderBuildInstancedInstanceSetProps,
  prototype: IAutoMovieCompiledInstancePrototype,
  index: number,
  prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IFormationTierRepresentation>,
  adjacent?: { current?: IRigidPrototype },
): IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>, IAutoMovieConstraintError, Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> | null> {
  return constructOwnedSceneResources(
    (own: <Resource extends IOwnedResource>(resource: Resource) => Resource):
      IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>, IAutoMovieConstraintError, Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> | null> => {
      const tiers: Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> = new Map();
      const created: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IFormationTierRepresentation> = new Map();
      const errors: IAutoMovieConstraintError[] = [];
      if (prototype.lod.length === 0)
        errors.push({
          domain: "constraint", kind: "coverage", severity: "error",
          path: `$input.instanceSet.prototypes[${index}].lod`, value: prototype.lod,
          expected: "At least one level of detail",
          reason: `Instance set "${input.instanceSet.id}" prototype "${prototype.id}" has no level of detail, so its slots are not drawn.`,
          fix: "Give the model of the prototype a level of detail.",
        });
      let previous: IRigidPrototype | undefined = adjacent?.current;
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
        if (
          loaded === undefined &&
          input.resolveTexture === undefined &&
          model.materials.some(
            (material: IAutoMovieMaterial): boolean =>
              materialTextureBindings(material).length !== 0,
          )
        )
          errors.push({
            domain: "constraint", kind: "type", severity: "error", path: `${path}.materials`, value: lod.runtimeModel,
            expected: "A texture resolver for a model whose materials bind textures",
            reason: `${owner} binds textures, and without their pixels a cut-out draws its whole card.`,
            fix: "Prime an AutoMovieRenderTextureCache with the model's bindings and images and pass its resolve as resolveTexture.",
          });
        const source: IAutoMovieModel | IAutoMovieRenderModelObject = loaded ?? model;
        const reused: IFormationTierRepresentation | undefined = prepared.get(source) ?? created.get(source);
        if (reused !== undefined) {
          tiers.set(lod.tier, reused);
          continue;
        }
        const motions: readonly IAutoMovieRenderFormationMotion[] | undefined =
          input.cycles?.get(lod.runtimeModel);
        if (loaded !== undefined && motions?.length)
          errors.push({
            domain: "constraint", kind: "coverage", severity: "error", path, value: lod.runtimeModel,
            expected: "A built model for a prototype that repeats a motion",
            reason: `${owner} repeats a motion, but its model is a loaded object, so it stands at rest.`,
            fix: "Leave the object of this model out of `prototypeObjects`, or its motions out of `cycles`.",
          });
        const values: readonly unknown[] | undefined = adjacent !== undefined && loaded === undefined && !motions?.length
          ? readRigidPrototype(model) : undefined;
        if (values !== undefined && previous !== undefined &&
          values.length === previous.values.length &&
          values.every((value, i) => Object.is(value, previous!.values[i]))) {
          // Only the surrounding set owns the earlier geometry. A failure must
          // retire just the new material variants.
          const copies: Map<THREE.Material, THREE.Material> = new Map();
          const tier: IFormationTierRepresentation = {
            ...previous.representation,
            materials: previous.representation.materials.map((material) => {
              let copy: THREE.Material | undefined = copies.get(material);
              if (copy === undefined) {
                copy = own(copyRenderMaterial(material));
                copies.set(material, copy);
              }
              return copy;
            }),
          };
          created.set(source, tier);
          tiers.set(lod.tier, tier);
          continue;
        }
        const shaped: ReturnType<typeof flattenInstancedModel> = loaded === undefined
          ? flattenInstancedModel(model, owner, { motions }, `${path}.parts`, input.resolveTexture)
          : flattenInstancedObject(loaded, owner, `${path}.parts`);
        if (!shaped.success) errors.push(...shaped.errors);
        if (shaped.value === null) continue;
        const representation: NonNullable<(typeof shaped)["value"]> = shaped.value;
        own(representation.geometry);
        if (loaded === undefined)
          for (const material of representation.materials) own(material);
        for (const { texture } of representation.cycle?.takes.values() ?? []) own(texture);
        const tier: IFormationTierRepresentation = {
          geometry: representation.geometry,
          ...(representation.parts === undefined ? {} : { parts: representation.parts }),
          materials: representation.materials.map(
            (material: THREE.Material): THREE.Material => own(exactPaletteMaterial(
              material, loaded !== undefined, input.instanceSet.variation.tint === true)),
          ),
          cycle: representation.cycle,
          shadows: null,
        };
        animateFormationTier(tier);
        if (tier.shadows) own(tier.shadows);
        created.set(source, tier);
        tiers.set(lod.tier, tier);
        // Three's material clone drops custom shader closures.
        if (values !== undefined && tier.materials.every((material) =>
          !Object.hasOwn(material, "onBeforeCompile") && !Object.hasOwn(material, "customProgramCacheKey")))
          previous = { values, representation: tier };
      }
      if (tiers.size === 0) return { success: false, value: null, errors };
      fillMissingTiers(prototype.lod, tiers);
      for (const [source, tier] of created) prepared.set(source, tier);
      if (adjacent !== undefined && previous !== undefined)
        adjacent.current = previous;
      return errors.length === 0
        ? { success: true, value: tiers }
        : { success: false, value: tiers, errors };
    },
    (result): boolean => result.value !== null,
  );
}
