import type {
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionHumanRangeLevelSource,
} from "@automovie/interface";

import { HUMAN_RANGE_LEVELS } from "../../internal/seeded-variation/HUMAN_RANGE_LEVELS";
import { HUMAN_RANGE_LEVEL_NAMES } from "../../internal/seeded-variation/HUMAN_RANGE_LEVEL_NAMES";

export function humanRangeShareOf(amount: IAutoMovieMotionHumanRangeLevelSource): number {
  if (amount.type === "level") return HUMAN_RANGE_LEVELS[amount.level];
  if (amount.scale < 0.5 || amount.scale > 1.5) {
    const next: AutoMovieMotionHumanRangeLevel | undefined =
      HUMAN_RANGE_LEVEL_NAMES[
        HUMAN_RANGE_LEVEL_NAMES.indexOf(amount.level) + (amount.scale > 1 ? 1 : -1)
      ];
    throw new Error(
      `A scale of ${amount.scale} on ${amount.level} lies outside [0.5, 1.5]; ${
        next === undefined ? "state explicit degrees" : `use the level ${next}`
      }`,
    );
  }
  const scaled: number = HUMAN_RANGE_LEVELS[amount.level] * amount.scale;
  if (scaled > 1)
    throw new Error(
      `${amount.level} scaled by ${amount.scale} exceeds the whole range`,
    );
  return scaled;
}
