import type { IAutoMovieMotionJointTiming } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { agreeMotionJointTiming } from "../../../../../packages/motions/src/compose/internal/agreeMotionJointTiming";
import type { IAgreeMotionJointTimingRole } from "../../../../../packages/motions/src/compose/internal/IAgreeMotionJointTimingRole";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { nclose } from "../../internal/nclose";

/**
 * `agreeMotionJointTiming` agrees a mutual act's phases from each role's needs:
 * the first phase ends at the latest role's own set-out second plus its need,
 * and every later phase lasts the longest need of it, so a role that sets out
 * earlier spends its first phase waiting.
 *
 * Stored inputs: the helped person sets out at 2.0 s needing 0.55, 0.55 and 0.5
 * s for `clasped`, `standing` and `seated`; the helper sets out at 2.2 s
 * needing 0.9, 0.4 and 0.6 s.
 *
 * Scenarios:
 *
 * 1. `clasped` runs from 2.0 to max(2.0 + 0.55, 2.2 + 0.9) = 3.1 s, so the helped
 *    person's first phase is 1.1 s, 0.55 s of it waiting; `standing` ends at
 *    3.1 + 0.55 = 3.65 s and `seated` at 3.65 + 0.6 = 4.25 s; each role's
 *    set-out second is kept.
 * 2. A phase only one role names follows its predecessor in that role's list and
 *    lasts that role's need: `turned` 0.3 s between `clasped` and `standing`.
 * 3. Two roles that list shared phases in different orders, and a negative need,
 *    are refused as `parameter` on `needs`.
 */
export function test_motions_compose_joint_timing_agreement(): void {
  const helped: IAgreeMotionJointTimingRole = {
    subject: "helped",
    start: 2.0,
    needs: [
      { name: "clasped", least: 0.55 },
      { name: "standing", least: 0.55 },
      { name: "seated", least: 0.5 },
    ],
  };
  const helper: IAgreeMotionJointTimingRole = {
    subject: "helper",
    start: 2.2,
    needs: [
      { name: "clasped", least: 0.9 },
      { name: "standing", least: 0.4 },
      { name: "seated", least: 0.6 },
    ],
  };

  // 1. Phase by phase, the slowest role.
  const agreed: IAutoMovieMotionJointTiming = agreeMotionJointTiming([
    helped,
    helper,
  ]);
  const expected: IAutoMovieMotionJointTiming.IPhase[] = [
    { name: "clasped", start: 2.0, end: 3.1 },
    { name: "standing", start: 3.1, end: 3.65 },
    { name: "seated", start: 3.65, end: 4.25 },
  ];
  TestValidator.predicate(
    "each phase lasts its slowest role's need",
    agreed.phases.length === expected.length &&
      agreed.phases.every(
        (p: IAutoMovieMotionJointTiming.IPhase, i: number): boolean =>
          p.name === expected[i]!.name &&
          nclose(p.start, expected[i]!.start, 1e-12) &&
          nclose(p.end, expected[i]!.end, 1e-12),
      ),
  );
  TestValidator.equals("set-out seconds", agreed.starts, {
    helped: 2.0,
    helper: 2.2,
  });

  // 2. A phase one role names alone.
  const turned: IAutoMovieMotionJointTiming = agreeMotionJointTiming([
    helped,
    {
      ...helper,
      needs: [
        { name: "clasped", least: 0.9 },
        { name: "turned", least: 0.3 },
        { name: "standing", least: 0.4 },
      ],
    },
  ]);
  TestValidator.equals(
    "a lone phase follows its predecessor",
    turned.phases.map(
      (p: IAutoMovieMotionJointTiming.IPhase): string => p.name,
    ),
    ["clasped", "turned", "standing", "seated"],
  );
  TestValidator.predicate(
    "a lone phase lasts its one need",
    nclose(turned.phases[1]!.end - turned.phases[1]!.start, 0.3, 1e-12),
  );

  // 3. Refusals.
  function refusedOnNeeds(roles: IAgreeMotionJointTimingRole[]): boolean {
    try {
      agreeMotionJointTiming(roles);
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "needs"
      );
    }
  }
  TestValidator.predicate(
    "phases in different orders are refused",
    refusedOnNeeds([
      helped,
      {
        ...helper,
        needs: [
          { name: "standing", least: 0.4 },
          { name: "clasped", least: 0.9 },
        ],
      },
    ]),
  );
  TestValidator.predicate(
    "a negative need is refused",
    refusedOnNeeds([
      helped,
      { ...helper, needs: [{ name: "clasped", least: -0.1 }] },
    ]),
  );
}
