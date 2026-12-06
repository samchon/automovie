import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanObject } from "@automovie/interface";

/** The stock swaddled infant, with its seat, nape and back sites. */
export function stockInfant(): IAutoMovieMotionHumanObject.IModel {
  return AutoMovieArchetypeInfant.create();
}
