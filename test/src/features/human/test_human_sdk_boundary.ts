import * as Human from "@automovie/human";
import { TestValidator } from "@nestia/e2e";

/**
 * The Human barrel publishes its generation and standing operations and keeps
 * frame and capture helpers workspace-only. Scenarios:
 *
 * 1. F1 generation, canonical preparation and the physical standing fit are
 *    reachable through their namespace owners.
 * 2. Chain topology admission, hip-support placement and capture probes are
 *    absent from the barrel.
 */
export function test_human_sdk_boundary(): void {
  TestValidator.equals(
    "Human exports its generation and standing operation owners",
    [
      typeof Human.AutoMovieHumanF1.create,
      typeof Human.AutoMovieHumanCanonicalBody.prepare,
      typeof Human.AutoMovieHumanPhysicalStandingPose.fit,
    ],
    ["function", "function", "function"],
  );
  TestValidator.equals(
    "construction and capture helpers are workspace-only",
    [
      Object.hasOwn(Human, "AutoMovieHumanChainTopology"),
      Object.hasOwn(Human, "AutoMovieHumanHipSupportPlacement"),
      Object.hasOwn(Human, "AutoMovieHumanCaptureProbes"),
    ],
    [false, false, false],
  );
}
