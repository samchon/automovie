import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The joints a duck bows, lumbar to the head: people getting into a car
 * flex the trunk and the neck and drop the head under the roof's edge. A duck
 * flexes each by one share of the flexion its range leaves
 * (`humanRangeLimit`), so the deepest duck takes them all
 * to the end of their range.
 */
export const HUMAN_TRAVEL_CAR_BOW: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
];
