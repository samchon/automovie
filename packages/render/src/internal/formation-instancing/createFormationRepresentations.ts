import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieConstraintError,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderBuildInstancedFormationProps } from "../../scene/formation/IAutoMovieRenderBuildInstancedFormationProps";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import type { IInstancedModelRepresentation } from "./IInstancedModelRepresentation";
import { createFormationCycleShadowMaterials } from "./createFormationCycleShadowMaterials";
import { disposeFormationRepresentations } from "./disposeFormationRepresentations";
import { fillMissingTiers } from "./fillMissingTiers";
import { flattenInstancedModel } from "./flattenInstancedModel";
import { readFormationCycleDeformation } from "./readFormationCycleDeformation";

/**
 * Construct the tier resources and bind their declared repertoire once.
 *
 * A tier whose model is missing or cannot be drawn takes the nearest tier that can
 * be, the finer of two. Where a tier lacks the motion that a cue names, it plays
 * its first one, and it stands at rest where it has none. Each is named by an
 * error beside the value, which is null only where no tier has a model to draw. A
 * formation without a tier has nothing to draw its members with and gets an empty
 * map, because its heroes stand without one.
 */
export function createFormationRepresentations(
  input: IAutoMovieRenderBuildInstancedFormationProps,
): IAutoMovieResult<Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>, IAutoMovieConstraintError, Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation> | null> {
  const representations: Map<
    IAutoMovieCompiledFormationLod["tier"],
    IFormationTierRepresentation
  > = new Map<
    IAutoMovieCompiledFormationLod["tier"],
    IFormationTierRepresentation
  >();
  const errors: IAutoMovieConstraintError[] = [];
  const bare: boolean = input.formation.lod.length === 0;
  if (bare)
    errors.push({
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      path: "$input.formation.lod",
      value: input.formation.lod,
      expected: "At least one level of detail",
      reason: `Formation "${input.formation.id}" has no level of detail, so its members are not drawn.`,
      fix: "Give the model of the formation a level of detail.",
    });
  // Tiers naming the same supplied model share one flattened, baked and bound
  // representation; identity, not the model ID, proves the same source.
  const prepared: Map<IAutoMovieModel, IFormationTierRepresentation> = new Map();
  try {
    for (const [index, lod] of input.formation.lod.entries()) {
      const model: IAutoMovieModel | undefined = input.models.get(
        lod.runtimeModel,
      );
      if (model === undefined) {
        errors.push({
          domain: "constraint",
          kind: "type",
          severity: "error",
          path: `$input.formation.lod[${index}].runtimeModel`,
          value: lod.runtimeModel,
          expected: "A declared runtime model for the formation tier",
          reason: `Formation "${input.formation.id}" LOD "${lod.tier}" references missing runtime model "${lod.runtimeModel}".`,
          fix: "Supply a runtime model for this tier or name a different supplied model.",
        });
        continue;
      }
      const reused: IFormationTierRepresentation | undefined = prepared.get(
        model,
      );
      if (reused !== undefined) {
        representations.set(lod.tier, reused);
        continue;
      }
      const flattened: ReturnType<typeof flattenInstancedModel> =
        flattenInstancedModel(
          model,
          `Formation "${input.formation.id}" LOD "${lod.tier}"`,
          { motions: input.cycles?.get(lod.runtimeModel) },
          `$input.formation.lod[${index}].runtimeModel.parts`,
        );
      if (!flattened.success) errors.push(...flattened.errors);
      if (flattened.value === null) continue;
      const representation: IInstancedModelRepresentation<IAutoMovieRenderFormationCycle | null> = flattened.value;
      const cycle: IAutoMovieRenderFormationCycle | null = representation.cycle;
      const tier: IFormationTierRepresentation = {
        ...representation,
        shadows: null,
      };
      representations.set(lod.tier, tier);
      if (flattened.success) prepared.set(model, tier);
      if (cycle !== null)
        tier.shadows =
          createFormationCycleShadowMaterials(
            cycle,
            representation.materials,
          );
      if (cycle !== null)
        for (const material of new Set(tier.materials))
          readFormationCycleDeformation(cycle).install(material);
    }
    for (const [index, cue] of (input.motions ?? []).entries()) {
      const gait: string | undefined = cue.gait;
      if (cue.formation !== input.formation.id || gait === undefined) continue;
      // Every tier is drawn at some distance, so each must carry the motion.
      const lacking: string[] = [...representations]
        .filter(
          ([, { cycle }]: [string, IFormationTierRepresentation]): boolean =>
            cycle === null || !cycle.takes.has(gait),
        )
        .map(([tier]: [string, IFormationTierRepresentation]): string => tier);
      if (lacking.length !== 0)
        errors.push({
          domain: "constraint", kind: "coverage", severity: "error",
          path: `$input.motions[${index}].gait`, value: gait,
          expected: "The name of a motion that every tier of the formation repeats",
          reason: `Formation "${input.formation.id}" cue "${cue.id}" calls for the motion "${gait}", which the runtime model of tier ${lacking.join(", ")} does not repeat.`,
          fix: "Give one period of this motion to the model of each named tier in `cycles`, or name a motion that they have.",
        });
    }
    fillMissingTiers(input.formation.lod, representations);
  } catch (error) {
    reportSceneRetirement(
      [(): void => disposeFormationRepresentations(representations.values())],
      { error },
    );
    throw error;
  }
  if (errors.length === 0) return { success: true, value: representations };
  return {
    success: false,
    value: representations.size === 0 && !bare ? null : representations,
    errors,
  };
}
