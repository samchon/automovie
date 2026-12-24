import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HORSE_INPUTS } from "../motions/horseInputs";
import type { IPlacedModel } from "./IPlacedModel";
import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { placeModel } from "./placeModel";

/**
 * A horse that stands on its four hooves and faces +Z.
 *
 * @param props.horse Which of the two bare adults.
 * @param props.at The ground below the origin of its model.
 */
export function placeHorse(props: { readonly id: string; readonly horse: "horse" | "cob"; readonly at: IAutoMovieVector3 }): IPlacedModel {
  const { id, horse, at } = props;
  return placeModel({ declaration: AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS[horse], location: STAGE_LOCATION, id }, 3), at });
}
