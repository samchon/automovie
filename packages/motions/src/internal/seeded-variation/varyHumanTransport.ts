import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";

import { requireNonnegativeHumanVariationValue as nonNegative } from "./requireNonnegativeHumanVariationValue";
import type { IHumanVariationFitts as IFitts } from "./IHumanVariationFitts";
import { prepareHumanVariationLaw as prepareLaw } from "./prepareHumanVariationLaw";
import { readHumanVariationMechanisms as mechanisms } from "./readHumanVariationMechanisms";
import { HUMAN_VARIATION_FREE as FREE } from "./HUMAN_VARIATION_FREE";

/** Read the movement time implied by distance and accuracy. */
export function varyHumanTransport(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IAccuracy,
): IAutoMovieMotionHumanVariation.IAccurate {
  nonNegative("distance", props.distance, "m");
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const fitts: IFitts = prepareLaw(
    mechanisms(context, props.discipline),
    skill,
  );
  return {
    duration: fitts.prepareDuration(FREE)(props.distance),
    scatter: 0,
    uses: fitts.uses,
  };
}
