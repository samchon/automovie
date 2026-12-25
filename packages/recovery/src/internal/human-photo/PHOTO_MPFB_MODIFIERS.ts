import type { MpfbModifier } from "../../photo/fit/MpfbModifier";

/**
 * MPFB2 d9648f3, HumanService._parse_mhm_modifier_line and test/testdata/testchar.mhm.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2): the names and the
 * form of its modifiers
 */
export const PHOTO_MPFB_MODIFIERS: readonly MpfbModifier[] = [
  "macrodetails/Gender",
  "macrodetails/Age",
  "macrodetails-universal/Muscle",
  "macrodetails-universal/Weight",
  "macrodetails-proportions/BodyProportions",
  "macrodetails-height/Height",
];
