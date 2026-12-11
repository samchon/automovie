import type { IAutoMovieMotionHumanVariationProfile } from "@automovie/interface";

import { HUMAN_VARIATION_ABOVE_KNEE } from "./HUMAN_VARIATION_ABOVE_KNEE";
import { HUMAN_VARIATION_BELOW_KNEE } from "./HUMAN_VARIATION_BELOW_KNEE";
import { HUMAN_VARIATION_CHILD } from "./HUMAN_VARIATION_CHILD";
import { HUMAN_VARIATION_ELDERLY } from "./HUMAN_VARIATION_ELDERLY";
import { HUMAN_VARIATION_OBESE } from "./HUMAN_VARIATION_OBESE";
import { HUMAN_VARIATION_PREGNANCY } from "./HUMAN_VARIATION_PREGNANCY";
import { HUMAN_VARIATION_TODDLER } from "./HUMAN_VARIATION_TODDLER";
import type { IHumanVariationProfileRow } from "./IHumanVariationProfileRow";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Read the declared age, gestational week, or BMI class without fitting between cohorts. */
export function humanVariationProfileRow(props: IAutoMovieMotionHumanVariationProfile): IHumanVariationProfileRow {
  const bound: typeof HumanMotionBound.within =
    HumanMotionBound.within;
  switch (props.kind) {
    case "toddler":
      bound("age", props.age ?? 2.5, 2, 3, "years", "maximum");
      return HUMAN_VARIATION_TODDLER;
    case "child": {
      const age: number = bound(
        "age",
        props.age ?? 8,
        3,
        13,
        "years",
        "maximum",
      );
      return HUMAN_VARIATION_CHILD[Math.floor(age) - 3]!;
    }
    case "elderly": {
      const age: number = bound(
        "age",
        props.age ?? 75,
        60,
        90,
        "years",
        "maximum",
      );
      return HUMAN_VARIATION_ELDERLY[Math.floor(age / 10) - 6]!;
    }
    case "prosthetic":
      return props.level === "aboveKnee"
        ? HUMAN_VARIATION_ABOVE_KNEE
        : HUMAN_VARIATION_BELOW_KNEE;
    case "pregnant": {
      const week: number = props.week ?? 36;
      if (week === 12) return HUMAN_VARIATION_PREGNANCY[0]!;
      if (week >= 25 && week <= 29.1) return HUMAN_VARIATION_PREGNANCY[1]!;
      if (week >= 34.6 && week <= 38.4) return HUMAN_VARIATION_PREGNANCY[2]!;
      throw createHumanMotionAbort({
        kind: "parameter",
        axis: "week",
        value: week,
        feasible: {
          kind: "alternatives",
          values: ["12", "25–29.1", "34.6–38.4"],
        },
        reason: "no measured pregnancy cohort covers the requested week",
        fix: "give week 12 or a week in one of the two measured ranges",
      });
    }
    case "obese": {
      const bmi: number = bound("bmi", props.bmi ?? 35, 30, Infinity, "kg/m²");
      return HUMAN_VARIATION_OBESE[bmi < 35 ? 0 : bmi < 40 ? 1 : 2]!;
    }
  }
}
