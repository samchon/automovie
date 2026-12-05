import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requirePositiveHumanVariationValue as positive } from "./requirePositiveHumanVariationValue";
import { readHumanVariationMechanisms as mechanisms } from "./readHumanVariationMechanisms";
import { HUMAN_VARIATION_MECHANISMS as MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { readHumanVariationRange as read } from "./readHumanVariationRange";

/** Derive coordination parameters from the selected mechanism range. */
export function varyHumanCoordination(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.ICoordination,
): IAutoMovieMotionHumanVariation.ICoordinated {
  if (!(props.segments >= 1 && Number.isInteger(props.segments)))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "segments",
      value: props.segments,
      feasible: {
        kind: "range",
        minimum: 1,
        maximum: null,
        unit: "",
        whole: true,
      },
      reason: `a chain of ${props.segments} segments`,
      fix: "give the chain one or more whole segments",
    });
  positive("duration", props.duration);
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const own: IAutoMovieMotionHumanVariation.IMechanisms | undefined =
    mechanisms(context, props.discipline);
  const freezing: IAutoMovieMotionHumanVariation.IRange =
    own?.freezing ?? MECHANISMS.freezing;
  const lagging: IAutoMovieMotionHumanVariation.IRange =
    own?.lag ?? MECHANISMS.lag;
  const frozen: number = read(skill, freezing);
  const lag: number = read(skill, lagging);
  const coupled: IAutoMovieMotionHumanVariation.IRange =
    own?.coupling ?? MECHANISMS.coupling;
  const coupling: number = read(skill, coupled);
  const last: number = Math.max(1, props.segments - 1);
  return {
    gains: Array.from(
      { length: props.segments },
      (_: unknown, i: number): number => 1 - (frozen * i) / last,
    ),
    delays: Array.from(
      { length: props.segments },
      (_: unknown, i: number): number => i * lag * props.duration,
    ),
    coupling,
    uses: [
      { key: freezing.key, value: frozen, source: freezing.source },
      { key: lagging.key, value: lag, source: lagging.source },
      { key: coupled.key, value: coupling, source: coupled.source },
    ],
  };
}
