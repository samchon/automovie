import { AutoMovieEngineMotionCycle } from "@automovie/engine";
import type { IAutoMovieMotionCycle } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A metachronal wave times each foot's touchdown from the hind pair forward:
 * pair `i` of `n` lands `(n - 1 - i) lag` into the stride and its right foot
 * `opposition` after its left.
 *
 * Scenarios:
 *
 * 1. Two pairs with a lag and an opposition of 0.5 give Cheetah-Software's trot,
 *    offsets FR 0, FL 0.5, HR 0.5, HL 0 (`ConvexMPCLocomotion.cpp`).
 * 2. Two pairs with a lag of 0.5 and an opposition of 0.7 give its walk, offsets
 *    (0, 3, 5, 8) / 10 for FR, FL, HR, HL, shifted by its hind left's 0.8.
 * 3. Three pairs with a lag and an opposition of 0.5 and a duty of 0.5 form the
 *    tripod: exactly three feet stand at every sampled share of the stride,
 *    front left, middle right and hind left together.
 * 4. A pair with no foot is skipped in the output only when the other side is
 *    given; a bare pair, no pairs, a duty of 0 or 1 and a lag or opposition of
 *    1 are refused on their axes.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Builds footfalls through the public owner and compares them to published quadruped tables and to the planted count of a tripod; a wrong wave direction, side offset or duty is caught.
 * @evidence contracts/development/testing.md#independent-expectations The quadruped offsets are Cheetah-Software's integer tables over ten segments, and the tripod's three planted feet follow from Wilson 1966.
 * @evidence contracts/development/common.md#meaningful-documentation Names the gaits, the tables and the refusals checked.
 */
export function test_engine_motion_cycle_metachronal(): void {
  const findings: string[] = [];
  function footfalls(
    props: AutoMovieEngineMotionCycle.IMetachronal,
  ): IAutoMovieMotionCycle.IFootfall[] {
    const result: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
      AutoMovieEngineMotionCycle.metachronal(props);
    if (result.success === false) {
      findings.push(`refused ${result.type} on ${result.axis}`);
      return [];
    }
    return result.value;
  }
  function expect(
    got: IAutoMovieMotionCycle.IFootfall[],
    want: Record<string, number>,
    what: string,
  ): void {
    for (const [effector, touchdown] of Object.entries(want)) {
      const foot: IAutoMovieMotionCycle.IFootfall | undefined = got.find(
        (f: IAutoMovieMotionCycle.IFootfall): boolean => f.effector === effector,
      );
      if (foot === undefined || !nclose(foot.touchdown, touchdown, 1e-12))
        findings.push(`${what} ${effector}: ${foot?.touchdown}, not ${touchdown}`);
    }
  }

  // 1. Cheetah's trot.
  const quadruped: AutoMovieEngineMotionCycle.IMetachronalPair[] = [
    { left: "FL", right: "FR" },
    { left: "HL", right: "HR" },
  ];
  expect(
    footfalls({ pairs: quadruped, duty: 0.5, lag: 0.5 }),
    { FR: 0, FL: 0.5, HR: 0.5, HL: 0 },
    "trot",
  );

  // 2. Cheetah's walk, (0, 3, 5, 8) / 10 less 0.8 modulo 1.
  expect(
    footfalls({ pairs: quadruped, duty: 0.5, lag: 0.5, opposition: 0.7 }),
    { FR: 0.2, FL: 0.5, HR: 0.7, HL: 0 },
    "walk",
  );

  // 3. The hexapod tripod.
  const tripod: IAutoMovieMotionCycle.IFootfall[] = footfalls({
    pairs: [
      { left: "L1", right: "R1" },
      { left: "L2", right: "R2" },
      { left: "L3", right: "R3" },
    ],
    duty: 0.5,
    lag: 0.5,
  });
  expect(tripod, { L1: 0, R2: 0, L3: 0, R1: 0.5, L2: 0.5, R3: 0.5 }, "tripod");
  for (let k: number = 0; k < 100; ++k) {
    const share: number = (k + 0.5) / 100;
    const planted: number = tripod.filter(
      (f: IAutoMovieMotionCycle.IFootfall): boolean =>
        (share - f.touchdown + 1) % 1 < f.duty,
    ).length;
    if (planted !== 3) findings.push(`tripod at ${share}: ${planted} planted`);
  }

  // 4. One-sided pairs and refusals.
  TestValidator.equals(
    "a one-sided pair gives one foot",
    footfalls({ pairs: [{ left: "L" }, { right: "R" }], duty: 0.6, lag: 0.25 })
      .map((f: IAutoMovieMotionCycle.IFootfall): string => f.effector),
    ["L", "R"],
  );
  function refused(
    props: AutoMovieEngineMotionCycle.IMetachronal,
    axis: string,
  ): void {
    const result: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
      AutoMovieEngineMotionCycle.metachronal(props);
    if (result.success === true || result.axis !== axis)
      findings.push(`not refused on ${axis}`);
  }
  refused({ pairs: [], duty: 0.5, lag: 0.5 }, "pairs");
  refused({ pairs: [{ left: "L" }, {}], duty: 0.5, lag: 0.5 }, "pairs[1]");
  refused({ pairs: quadruped, duty: 0, lag: 0.5 }, "duty");
  refused({ pairs: quadruped, duty: 1, lag: 0.5 }, "duty");
  refused({ pairs: quadruped, duty: 0.5, lag: 1 }, "lag");
  refused({ pairs: quadruped, duty: 0.5, lag: 0.5, opposition: 1 }, "opposition");

  TestValidator.equals("metachronal findings", findings, []);
}
