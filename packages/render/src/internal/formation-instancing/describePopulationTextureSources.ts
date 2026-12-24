import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieRenderTextureResidency,
  IAutoMovieRenderTextureSource,
} from "@automovie/interface";

import { readSceneTextureSource } from "../material-textures/readSceneTextureSource";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";

/**
 * Describe the tables of the motions that the drawn prototypes repeat, also those
 * not uploaded yet, because a later second can show them. The owner of each is
 * written as a list, so no name of a population or a motion can collide.
 */
export function describePopulationTextureSources(
  population: string,
  representations: ReadonlyMap<
    string,
    ReadonlyMap<
      IAutoMovieCompiledFormationLod["tier"],
      IFormationTierRepresentation
    >
  >,
  drawn: ReadonlySet<string>,
): NonNullable<IAutoMovieRenderTextureResidency["runtimeTextures"]> {
  return [...representations].flatMap(([prototype, tiers]) =>
    drawn.has(prototype)
      ? [...tiers].flatMap(([tier, { cycle }]) =>
          [...(cycle?.takes.values() ?? [])].map((take) => {
            const owner: string = `population-cycle:${JSON.stringify([population, prototype, tier, take.gait])}`;
            const {
              asset: _asset,
              ...texture
            }: IAutoMovieRenderTextureSource = readSceneTextureSource(
              owner,
              take.texture,
            );
            return { owner, texture };
          }),
        )
      : [],
  );
}
