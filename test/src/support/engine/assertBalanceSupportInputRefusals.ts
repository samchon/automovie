import { AutoMovieEngineSupportValidation } from "@automovie/engine";
import type {
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieValidation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { hasViolation } from "../archetypes/hasViolation";
import { violationCount } from "../archetypes/violationCount";

/**
 * Existing balance annotation refusal cases, preserving their original input
 * and assertion order. The calling scenario supplies its unchanged neutral rig
 * and motion constructor.
 */
export function assertBalanceSupportInputRefusals(
  defaultCenter: IAutoMovieSkeleton,
  motion: (target: IAutoMovieSkeleton) => IAutoMovieMotion,
): void {
  const invalid: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: [
        {
          centerBone: "rightHand",
          supportBones: [],
          start: 1,
          end: 0,
          margin: -1,
        },
        {
          centerBone: "spine",
          supportBones: ["leftFoot", "leftFoot", "rightHand"],
          start: 0,
          end: 1,
          margin: 0,
        },
        {
          centerBone: "spine",
          supportBones: ["rightHand"],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 0,
      path: "$balancePlan",
    });
  TestValidator.predicate(
    "invalid center bone",
    hasViolation(invalid, "type", "$balancePlan.supports[0].centerBone"),
  );
  TestValidator.predicate(
    "invalid empty supports",
    hasViolation(invalid, "type", "$balancePlan.supports[0].supportBones"),
  );
  TestValidator.predicate(
    "invalid support missing bone",
    hasViolation(invalid, "type", "$balancePlan.supports[1].supportBones"),
  );
  TestValidator.predicate(
    "invalid first support bone missing",
    hasViolation(invalid, "type", "$balancePlan.supports[2].supportBones"),
  );
  TestValidator.predicate(
    "invalid window",
    hasViolation(invalid, "temporal", "$balancePlan.supports[0]"),
  );

  TestValidator.predicate(
    "invalid negative margin",
    hasViolation(invalid, "range", "$balancePlan.supports[0].margin"),
  );

  TestValidator.predicate(
    "invalid sample rate",
    hasViolation(invalid, "range", "$balancePlan.sampleRate"),
  );
  TestValidator.equals("invalid balance count", violationCount(invalid), 7);

  const invalidCenterOnly: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: [
        {
          centerBone: "rightHand",
          supportBones: ["leftFoot"],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 1,
      path: "$centerOnly",
    });
  TestValidator.predicate(
    "invalid center-only bone",
    hasViolation(
      invalidCenterOnly,
      "type",
      "$centerOnly.supports[0].centerBone",
    ),
  );
  TestValidator.equals(
    "invalid center-only count",
    violationCount(invalidCenterOnly),
    1,
  );

  const invalidEmptySupportOnly: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: [
        {
          centerBone: "spine",
          supportBones: [],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 1,
      path: "$emptySupportOnly",
    });
  TestValidator.predicate(
    "invalid empty-support-only window",
    hasViolation(
      invalidEmptySupportOnly,
      "type",
      "$emptySupportOnly.supports[0].supportBones",
    ),
  );
  TestValidator.equals(
    "invalid empty-support-only count",
    violationCount(invalidEmptySupportOnly),
    1,
  );

  const invalidSupportOnly: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["rightHand"],
          start: 0,
          end: 1,
          margin: 0,
        },
      ],
      sampleRate: 1,
      path: "$supportOnly",
    });
  TestValidator.predicate(
    "invalid support-only missing bone",
    hasViolation(
      invalidSupportOnly,
      "type",
      "$supportOnly.supports[0].supportBones",
    ),
  );
  TestValidator.equals(
    "invalid support-only count",
    violationCount(invalidSupportOnly),
    1,
  );

  const invalidMarginOnly: IAutoMovieValidation =
    AutoMovieEngineSupportValidation.validateBalanceSupport({
      motion: motion(defaultCenter),
      skeleton: defaultCenter,
      supports: [
        {
          centerBone: "spine",
          supportBones: ["leftFoot"],
          start: 0,
          end: 1,
          margin: -1,
        },
      ],
      sampleRate: 1,
      path: "$marginOnly",
    });
  TestValidator.predicate(
    "invalid margin-only support",
    hasViolation(invalidMarginOnly, "range", "$marginOnly.supports[0].margin"),
  );
  TestValidator.equals(
    "invalid margin-only count",
    violationCount(invalidMarginOnly),
    1,
  );

  for (const rate of [0, Infinity, -Infinity]) {
    const invalidRate: IAutoMovieValidation =
      AutoMovieEngineSupportValidation.validateBalanceSupport({
        motion: motion(defaultCenter),
        skeleton: defaultCenter,
        supports: [{ supportBones: ["leftFoot"], start: 0, end: 1 }],
        sampleRate: rate,
        path: "$rate",
      });
    TestValidator.predicate(
      "unusable sample rate",
      hasViolation(invalidRate, "range", "$rate.sampleRate"),
    );
    TestValidator.equals("one rate finding", violationCount(invalidRate), 1);
  }
}
