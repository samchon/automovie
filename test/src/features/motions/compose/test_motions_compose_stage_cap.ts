import type { IAutoMovieMotionModifier } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { motionHumanStageCap } from "../../../../../packages/motions/src/compose/internal/motionHumanStageCap";

/**
 * The stage cap a modifier's read of another performer runs under (A3
 * §2.16d): the read sees that performer's stages strictly before the reading
 * modifier's own, and nested reads see strictly fewer, so mutual reads end.
 *
 * Scenarios, over the fixed stage order (warp, balance, aim, reach, clear,
 * layer, contact):
 *
 * 1. With no modifier writing, a read of another performer runs uncapped:
 *    every stage is admitted.
 * 2. A read beneath an `aim` modifier admits `warp` and `balance`, the stages
 *    just below the cap, and refuses `aim`, the cap itself, and every later
 *    stage.
 * 3. Nested: inside that read, a `reach` modifier (a later stage) reading
 *    again keeps the tighter cap, and a `balance` modifier reading again
 *    tightens it to admit `warp` alone. A plain read inside a read, with no
 *    modifier writing, keeps the cap it is under.
 * 4. Each scope restores what it found: after the reads, no cap is in force,
 *    even when a read throws.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the uncapped read, the boundary at the cap, the nested caps and the restoration.
 * @evidence contracts/development/testing.md#behavioral-verification Runs reads through the cap's own writing and beneath scopes and asks it which stages it admits.
 * @evidence contracts/development/testing.md#independent-expectations The expected admitted stages are the prefix of the authoring layer's published stage order before the reading stage.
 */
export function test_motions_compose_stage_cap(): void {
  const stages: readonly IAutoMovieMotionModifier.Stage[] =
    AutoMovieMotionHumanAuthoring.STAGES;
  const admitted = (): IAutoMovieMotionModifier.Stage[] =>
    stages.filter((stage) => motionHumanStageCap.admits(stage));
  const before = (stage: IAutoMovieMotionModifier.Stage) =>
    stages.slice(0, stages.indexOf(stage));

  // 1. Uncapped.
  const free: IAutoMovieMotionModifier.Stage[] = motionHumanStageCap.beneath(
    admitted,
  );
  TestValidator.equals("a read with no modifier writing is uncapped", free, [
    ...stages,
  ]);
  TestValidator.predicate("no cap is in force at rest", !motionHumanStageCap.capped());

  // 2. The boundary at the cap.
  const underAim: IAutoMovieMotionModifier.Stage[] = motionHumanStageCap.writing(
    "aim",
    () => motionHumanStageCap.beneath(admitted),
  );
  TestValidator.equals(
    "beneath aim, the stages before aim and none from aim on",
    underAim,
    before("aim"),
  );
  TestValidator.equals("aim sits just after balance", before("aim"), [
    "warp",
    "balance",
  ]);

  // 3. Nested reads.
  const nested = motionHumanStageCap.writing("aim", () =>
    motionHumanStageCap.beneath(() => ({
      later: motionHumanStageCap.writing("reach", () =>
        motionHumanStageCap.beneath(admitted),
      ),
      earlier: motionHumanStageCap.writing("balance", () =>
        motionHumanStageCap.beneath(admitted),
      ),
      plain: motionHumanStageCap.beneath(admitted),
    })),
  );
  TestValidator.equals("a later stage keeps the tighter cap", nested.later, before("aim"));
  TestValidator.equals("an earlier stage tightens it", nested.earlier, ["warp"]);
  TestValidator.equals("a plain nested read keeps its cap", nested.plain, before("aim"));

  // 4. Restoration, also through a throw.
  let thrown: boolean = false;
  try {
    motionHumanStageCap.writing("aim", () =>
      motionHumanStageCap.beneath(() => {
        throw new Error("a read failed");
      }),
    );
  } catch {
    thrown = true;
  }
  TestValidator.predicate(
    "every scope restores the cap it found",
    thrown &&
      !motionHumanStageCap.capped() &&
      motionHumanStageCap.beneath(admitted).length === stages.length,
  );
}
