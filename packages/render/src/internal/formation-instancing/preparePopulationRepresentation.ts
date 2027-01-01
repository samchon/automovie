import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieConstraintError,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import type { IAutoMovieRenderFormationMotion } from "../../scene/formation/IAutoMovieRenderFormationMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { materialTextureBindings } from "../material-textures/materialTextureBindings";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import type { IRigidPrototype } from "./IRigidPrototype";
import type { TierSource } from "./TierSource";
import { animateFormationTier } from "./animateFormationTier";
import { boundFormationCycle } from "./boundFormationCycle";
import { exactPaletteMaterial } from "./exactPaletteMaterial";
import { fillMissingTiers } from "./fillMissingTiers";
import { flattenInstancedModel } from "./flattenInstancedModel";
import { flattenInstancedObject } from "./flattenInstancedObject";
import { readRigidPrototype } from "./readRigidPrototype";

/**
 * Prepare one prototype's complete LOD table.
 *
 * A tier reuses a representation with the same source and animation.
 * Adjacent generated records can also share geometry
 * when the complete rigid input agrees and materials can be cloned safely.
 *
 * A tier whose model is missing or cannot be drawn takes the nearest tier that can
 * be, the finer of two, and textures that nobody resolves are left out. Each is
 * named by an error beside the table, which is null only where no tier has a model
 * to draw.
 */
export function preparePopulationRepresentation(
  input: IAutoMovieRenderBuildPopulationProps,
  prototype: IAutoMovieCompiledInstancePrototype,
  index: number,
  prepared: Map<TierSource, IFormationTierRepresentation>,
  adjacent?: { current?: IRigidPrototype },
): IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>, IAutoMovieConstraintError, Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> | null> {
  return constructOwnedSceneResources(
    (own: <Resource extends IOwnedResource>(resource: Resource) => Resource):
      IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>, IAutoMovieConstraintError, Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> | null> => {
      const tiers: Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> = new Map();
      const created: Map<TierSource, IFormationTierRepresentation> = new Map();
      const errors: IAutoMovieConstraintError[] = [];
      if (prototype.lod.length === 0)
        errors.push({
          domain: "constraint", kind: "coverage", severity: "error",
          path: `$input.population.prototypes[${index}].lod`, value: prototype.lod,
          expected: "At least one level of detail",
          reason: `Population "${input.population.id}" prototype "${prototype.id}" has no level of detail, so its slots are not drawn.`,
          fix: "Give the model of the prototype a level of detail.",
        });
      let previous: IRigidPrototype | undefined = adjacent?.current;
      for (const [tierIndex, lod] of prototype.lod.entries()) {
        const model: IAutoMovieModel | undefined = input.models.get(lod.runtimeModel);
        const owner: string = `Population "${input.population.id}" prototype "${prototype.id}" LOD "${lod.tier}"`;
        const path: string = `$input.population.prototypes[${index}].lod[${tierIndex}].runtimeModel`;
        if (model === undefined) {
          errors.push({
            domain: "constraint", kind: "type", severity: "error", path, value: lod.runtimeModel,
            expected: "A supplied runtime model for the prototype tier",
            reason: `${owner} references missing runtime model "${lod.runtimeModel}".`,
            fix: "Supply that runtime model or refer to a model in `models`.",
          });
          continue;
        }
        const loaded: IAutoMovieRenderModelObject | undefined = input.prototypeObjects?.get(lod.runtimeModel);
        if (
          loaded === undefined &&
          input.resolveTexture === undefined &&
          model.materials.some(
            (material: IAutoMovieMaterial): boolean =>
              // A missing view image changes cartoon shading only. Its
              // material carries the asset fault, with no missing cutout.
              materialTextureBindings(material).length >
                (material.illustration?.matcap === undefined ? 0 : 1),
          )
        )
          errors.push({
            domain: "constraint", kind: "type", severity: "error", path: `${path}.materials`, value: lod.runtimeModel,
            expected: "A texture resolver for a model whose materials bind textures",
            reason: `${owner} binds textures, and without their pixels a cut-out draws its whole card.`,
            fix: "Prime an AutoMovieRenderTextureCache with the model's bindings and images and pass its resolve as resolveTexture.",
          });
        const motions: readonly IAutoMovieRenderFormationMotion[] | undefined =
          input.cycles?.get(lod.runtimeModel);
        // The resolver lends a separate wrapper for each runtime binding.
        const bound: boolean = loaded === undefined && input.resolveTexture !== undefined &&
          model.materials.some((material: IAutoMovieMaterial): boolean => materialTextureBindings(material).length > 0);
        const source: TierSource = motions?.length || bound ? lod.runtimeModel : loaded ?? model;
        const reused: IFormationTierRepresentation | undefined = prepared.get(source) ?? created.get(source);
        if (reused !== undefined) {
          tiers.set(lod.tier, reused);
          continue;
        }
        const values: readonly unknown[] | undefined = adjacent !== undefined && source === model
          ? readRigidPrototype(model) : undefined;
        if (values !== undefined && previous !== undefined &&
          values.length === previous.values.length &&
          values.every((value, i) => Object.is(value, previous!.values[i]))) {
          // Only the surrounding population owns the earlier geometry. A failure must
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
          ? flattenInstancedModel(
              model,
              owner,
              motions === undefined ? undefined : { motions },
              `${path}.parts`,
              input.resolveTexture,
            )
          : flattenInstancedObject(loaded, owner, `${path}.parts`, { motions });
        if (!shaped.success) errors.push(...shaped.errors);
        if (shaped.value === null) continue;
        const representation: NonNullable<(typeof shaped)["value"]> = shaped.value;
        own(representation.geometry);
        if (loaded === undefined)
          for (const material of representation.materials) own(material);
        for (const { texture } of representation.cycle?.takes.values() ?? [])
          own(texture);
        const paletteCopies: Map<THREE.Material, THREE.Material> = new Map();
        const tier: IFormationTierRepresentation = {
          geometry: representation.geometry,
          ...(representation.parts === undefined ? {} : { parts: representation.parts }),
          materials: representation.materials.map(
            (material: THREE.Material): THREE.Material => {
              let adapted: THREE.Material | undefined = paletteCopies.get(material);
              if (adapted === undefined) {
                adapted = own(exactPaletteMaterial(
                  material, loaded !== undefined, input.population.variation.tint === true));
                paletteCopies.set(material, adapted);
              }
              return adapted;
            },
          ),
          cycle: representation.cycle,
          shadows: null,
        };
        if (tier.cycle !== null) boundFormationCycle(tier.geometry, tier.cycle);
        animateFormationTier(tier);
        if (tier.shadows) own(tier.shadows);
        tiers.set(lod.tier, tier);
        // A partial draw's diagnostics belong to this occurrence and path.
        if (!shaped.success) continue;
        created.set(source, tier);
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
