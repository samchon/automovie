import { AutoMovieArchetypeHorse, AutoMovieArchetypePart } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HORSE_INPUTS } from "./HORSE_INPUTS";
import type { IPlacedModel } from "./IPlacedModel";
import { placeModel } from "./placeModel";

/**
 * A horse that stands on its four hooves and faces +Z.
 *
 * @param props.horse Which of the two bare adults.
 * @param props.at The ground below the origin of its model.
 * @param props.compiler Owned compiler session to reuse. Absent, uses the active scoped session or opens a standalone one.
 */
export function placeHorse(props: { readonly id: string; readonly horse: "horse" | "cob"; readonly at: IAutoMovieVector3; readonly compiler?: AutoMovieCompiler }): IPlacedModel {
  const { id, horse, at, compiler } = props;
  return placeModel({ declaration: AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(AutoMovieArchetypeHorse.part(HORSE_INPUTS[horse]), { seed: 3 })), heightAt: "aimShoulder", at, ...(compiler === undefined ? {} : { compiler }) });
}
