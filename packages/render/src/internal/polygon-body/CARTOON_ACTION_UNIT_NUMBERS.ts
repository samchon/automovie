import type { AutoMovieRenderHumanCartoon } from "../../scene/AutoMovieRenderHumanCartoon";

/** FACS action numbers of the cartoon face's supported drawing channels. */
export const CARTOON_ACTION_UNIT_NUMBERS = {
  innerBrowRaiser: 1,
  outerBrowRaiser: 2,
  browLowerer: 4,
  upperLidRaiser: 5,
  cheekRaiser: 6,
  lidTightener: 7,
  lipCornerPuller: 12,
  lipCornerDepressor: 15,
  lipStretcher: 20,
  lipTightener: 23,
  lipPressor: 24,
  lipsPart: 25,
  jawDrop: 26,
  mouthStretch: 27,
  lidDroop: 41,
  eyesClosed: 43,
} satisfies Record<AutoMovieRenderHumanCartoon.ActionUnit, number>;
