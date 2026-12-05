import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";

import { requireNonnegativeHumanVariationValue as nonNegative } from "./requireNonnegativeHumanVariationValue";
import { readHumanVariationMechanisms as mechanisms } from "./readHumanVariationMechanisms";
import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { readHumanVariationRange as read } from "./readHumanVariationRange";
import type { IHumanVariationFitts as IFitts } from "./IHumanVariationFitts";
import { prepareHumanVariationLaw as prepareLaw } from "./prepareHumanVariationLaw";

/** Read the admitted error bound for a movement. */
export function varyHumanAccuracy(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IAccuracy,
): IAutoMovieMotionHumanVariation.IAccurate {
  nonNegative("distance", props.distance, "m");
  nonNegative("target", props.target, "m");
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    mechanisms(context, props.discipline);
  const impulse: IAutoMovieMotionHumanVariation.IRange =
    own?.submovements ?? MECHANISMS.submovements;
  const k: number = read(skill, impulse);
  const fitts: IFitts = prepareLaw(own, skill);
  const duration: number = fitts.prepareDuration(props.target)(
    props.distance,
  );
  return {
    duration,
    scatter: (k * props.distance) / duration,
    uses: [
      { key: impulse.key, value: k, source: impulse.source },
      ...fitts.uses,
    ],
  };
}
