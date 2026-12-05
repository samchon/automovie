import { TestValidator } from "@nestia/e2e";

import { readStrikingDefenceTelegraph } from "../../../../../packages/motions/src/internal/striking-defence/readStrikingDefenceTelegraph";

/**
 * The `defend` law's telegraph (`defend.telegraph`): how much of an attack's
 * preparation shows: a round kick's chamber all of it, a push kick or knee 0.8,
 * a rear-hand or curved punch 0.6, a lead jab 0.4.
 *
 * Scenario: a round kick 1, a push kick 0.8, a lead straight 0.4, a lead hook
 * 0.6, a rear straight 0.6, a knee 0.8.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines telegraph visibility by the animation's authored movement variants.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the telegraph fraction for six fixed clip categories, including front and rear and curved and straight variants.
 * @evidence contracts/development/testing.md#independent-expectations Declared fractions 1, 0.8, 0.6 and 0.4 distinguish categories and catch treating every variant as the same preparation.
 */
export function test_motions_striking_defend(): void {
  TestValidator.equals(
    "the telegraph",
    [
      readStrikingDefenceTelegraph({ family: "kick", params: { technique: "round" } }),
      readStrikingDefenceTelegraph({ family: "kick", params: { technique: "push" } }),
      readStrikingDefenceTelegraph({ family: "punch", params: { technique: "straight" } }),
      readStrikingDefenceTelegraph({ family: "punch", params: { technique: "hook" } }),
      readStrikingDefenceTelegraph({
        family: "punch",
        params: { technique: "straight", hand: "rear" },
      }),
      readStrikingDefenceTelegraph({ family: "knee", params: {} }),
    ],
    [1, 0.8, 0.4, 0.6, 0.6, 0.8],
  );
}
