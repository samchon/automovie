import type {
  IAutoMovieMotionFixture,
  IAutoMovieMotionProfileMinimumJerk,
} from "@automovie/interface";
import { AutoMovieMotionFixture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";

/**
 * Read the linked playground fixtures at cues, between cues and after motion.
 *
 * Scenarios:
 *
 * 1. A seesaw drops to its positive limit, then alternates end positions on each
 *    push-off. Exact handover times and shuffled samples replay.
 * 2. A turntable releases halfway through a 0 to 32 degree minimum-jerk push over
 *    2 seconds. It coasts from 16 degrees at 30 degrees per second.
 * 3. Overlapping pushes, a release outside the push and a spindle with stops are
 *    refused at their inputs.
 */
export function test_motions_entity_fixture_rock_and_coast(): void {
  const seesawProps: IAutoMovieMotionFixture.ISeesawProps<"frame" | "hanger"> =
    {
      entity: fixtureEntities.swing(),
      placement: fixtureEntities.ORIGIN,
      beam: "hanger",
      limit: 20,
      settle: 2,
      rock: 1,
      pushes: [3, 5, 6],
    };
  const seesaw:
    | IAutoMovieMotionFixture.ISuccess<"frame" | "hanger">
    | IAutoMovieMotionFixture.IFailure =
    AutoMovieMotionFixture.seesaw(seesawProps);
  if (!seesaw.success) throw new Error(seesaw.reason);
  for (const [seconds, degrees] of [
    [7, -20],
    [3, 20],
    [1, 0],
    [5.5, 0],
    [2.5, 10],
    [4.5, -20],
    [6, 20],
    [3.5, 0],
  ] as const)
    TestValidator.predicate(
      `beam angle at ${seconds} s`,
      nclose(seesaw.plan.pose(seconds).travels.hanger!, degrees, 1e-12),
    );
  TestValidator.equals("release and push-off instants", seesaw.plan.instants, [
    { name: "release", seconds: 2 },
    { name: "landed", seconds: 3 },
    { name: "push1", seconds: 3 },
    { name: "land1", seconds: 4 },
    { name: "push2", seconds: 5 },
    { name: "land2", seconds: 6 },
    { name: "push3", seconds: 6 },
    { name: "land3", seconds: 7 },
  ]);

  const push: IAutoMovieMotionProfileMinimumJerk = {
    type: "minimum-jerk",
    from: 0,
    to: 32,
    start: 2,
    end: 4,
  };
  const turntableProps: IAutoMovieMotionFixture.ITurntableProps<
    "frame" | "spindle"
  > = {
    entity: fixtureEntities.turntable(),
    placement: fixtureEntities.ORIGIN,
    spindle: "spindle",
    push,
    release: 3,
  };
  const turntable:
    | IAutoMovieMotionFixture.ISuccess<"frame" | "spindle">
    | IAutoMovieMotionFixture.IFailure =
    AutoMovieMotionFixture.turntable(turntableProps);
  if (!turntable.success) throw new Error(turntable.reason);
  for (const [seconds, degrees] of [
    [23, 616],
    [1, 0],
    [3, 16],
    [4, 46],
  ] as const)
    TestValidator.predicate(
      `spindle angle at ${seconds} s`,
      nclose(turntable.plan.pose(seconds).travels.spindle!, degrees, 1e-12),
    );
  TestValidator.equals("push and release instants", turntable.plan.instants, [
    { name: "push", seconds: 2 },
    { name: "release", seconds: 3 },
  ]);

  const tooSoon:
    | IAutoMovieMotionFixture.ISuccess<"frame" | "hanger">
    | IAutoMovieMotionFixture.IFailure = AutoMovieMotionFixture.seesaw({
    ...seesawProps,
    pushes: [3, 3.5],
  });
  TestValidator.predicate(
    "overlapping push-off",
    !tooSoon.success && tooSoon.axis === "pushes[1]",
  );
  const tooLate:
    | IAutoMovieMotionFixture.ISuccess<"frame" | "spindle">
    | IAutoMovieMotionFixture.IFailure = AutoMovieMotionFixture.turntable({
    ...turntableProps,
    release: 4.1,
  });
  TestValidator.predicate(
    "release outside the push",
    !tooLate.success && tooLate.axis === "release",
  );
  const stopped:
    | IAutoMovieMotionFixture.ISuccess<"frame" | "leaf">
    | IAutoMovieMotionFixture.IFailure = AutoMovieMotionFixture.turntable({
    ...turntableProps,
    entity: fixtureEntities.door(),
    spindle: "leaf",
  });
  TestValidator.predicate(
    "finite hinge cannot coast",
    !stopped.success && stopped.axis === "spindle",
  );
}
