import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
} from "@automovie/interface";
import { AutoMovieMotionFixture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieMotionFixture.swing` swings a pumped seat between its turning
 * points, and `AutoMovieMotionFixture.elevator` rides a car between landings on
 * the rated S-curve with its doors shut while it moves.
 *
 * Scenarios:
 *
 * 1. Each turning point `turn<k>` falls `k` half periods `π sqrt(L / g)` after the
 *    epoch, where the hanger reads the turning angle and stands still (its
 *    central difference vanishes to `O(h²)`); a pumped half swing ends one
 *    increment wider, an unpumped one keeps its amplitude.
 * 2. The elevator's car stands at its landing before the first trip, arrives at
 *    each trip's landing at `arrive<k>`, never exceeds its rated speed or
 *    acceleration, and its doors are shut from `depart<k>` to `arrive<k>` and
 *    fully open at `open<k>`.
 * 3. A trip that starts before the previous trip's doors are open is refused at
 *    its `start`, with the earliest start as the feasible minimum.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the swing's turning points and pumping, the elevator's trips, doors and rated bounds, and the overlapping-trip refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans a real swing and elevator through `AutoMovieMotionFixture` and reads only their poses, instants and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The half period `π sqrt(L / g)`, the rated speed and acceleration and the landing heights come from the pendulum and the rated profile; a moving turning point, an overshoot or a door open in motion fails them.
 */
export function test_motions_entity_fixture_swing_elevator(): void {
  // 1. The swing.
  const length: number = 2;
  const swing: IAutoMovieMotionFixture.ISuccess<"frame" | "hanger"> = success(
    AutoMovieMotionFixture.swing({
      entity: fixtureEntities.swing(),
      placement: fixtureEntities.ORIGIN,
      hanger: "hanger",
      length,
      start: 20,
      epoch: 1,
      halves: 6,
      pumps: 4,
      increment: 3,
    }),
  );
  const half: number =
    Math.PI * Math.sqrt(length / AutoMovieEngineGravity.STANDARD);
  const expected: number[] = [-23, 26, -29, 32, -32, 32];
  const turns: IAutoMovieMotionEntityPlan.IInstant[] = swing.plan.instants;
  TestValidator.equals("six turning points", turns.length, 6);
  turns.forEach(
    (instant: IAutoMovieMotionEntityPlan.IInstant, i: number): void => {
      TestValidator.predicate(
        `turn ${i + 1} time`,
        nclose(instant.time, 1 + (i + 1) * half, 1e-12),
      );
      TestValidator.predicate(
        `turn ${i + 1} angle`,
        nclose(
          swing.plan.pose(instant.time).travels.hanger!,
          expected[i]!,
          1e-9,
        ),
      );
      if (i + 1 < turns.length) {
        const h: number = 1e-4;
        const rate: number =
          (swing.plan.pose(instant.time + h).travels.hanger! -
            swing.plan.pose(instant.time - h).travels.hanger!) /
          (2 * h);
        TestValidator.predicate(
          `still at turn ${i + 1}`,
          Math.abs(rate) < 1e-3,
        );
      }
    },
  );

  // 2. The elevator.
  const landings: number[] = [0, 3.5, 7, 10.5];
  const rated: IAutoMovieMotionFixture.IRated = {
    speed: 1.6,
    acceleration: 1,
    jerk: 1.2,
  };
  const props: IAutoMovieMotionFixture.IElevatorProps<
    "shaft" | "car" | "left" | "right"
  > = {
    entity: fixtureEntities.elevator(),
    placement: fixtureEntities.ORIGIN,
    car: "car",
    landings,
    landing: 0,
    rated,
    doors: [
      { link: "left", open: 0.5 },
      { link: "right", open: 0.5 },
    ],
    doorDuration: 2,
    trips: [
      { to: 3, start: 1 },
      { to: 1, start: 30 },
    ],
  };
  const lift: IAutoMovieMotionFixture.ISuccess<
    "shaft" | "car" | "left" | "right"
  > = success(AutoMovieMotionFixture.elevator(props));
  function at(name: string): number {
    return lift.plan.instants.find(
      (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
        instant.name === name,
    )!.time;
  }
  TestValidator.equals(
    "stands at its landing",
    lift.plan.pose(0).travels.car,
    0,
  );
  TestValidator.predicate(
    "arrives at each landing",
    nclose(lift.plan.pose(at("arrive1")).travels.car!, 10.5, 1e-9) &&
      nclose(lift.plan.pose(at("arrive2")).travels.car!, 3.5, 1e-9),
  );
  const h: number = 1e-3;
  let speed: number = 0;
  let acceleration: number = 0;
  for (let t: number = at("depart1"); t <= at("arrive1"); t += 0.01) {
    const minus: number = lift.plan.pose(t - h).travels.car!;
    const here: number = lift.plan.pose(t).travels.car!;
    const plus: number = lift.plan.pose(t + h).travels.car!;
    speed = Math.max(speed, Math.abs(plus - minus) / (2 * h));
    acceleration = Math.max(
      acceleration,
      Math.abs(plus - 2 * here + minus) / (h * h),
    );
    if (t > at("depart1") && t < at("arrive1"))
      TestValidator.equals(
        `doors shut while riding at ${t}`,
        lift.plan.pose(t).travels.left,
        0,
      );
  }
  TestValidator.predicate(
    "within the rated speed",
    speed <= rated.speed * (1 + 1e-6),
  );
  TestValidator.predicate(
    "within the rated acceleration",
    acceleration <= rated.acceleration * (1 + 1e-3),
  );
  TestValidator.predicate(
    "doors open on arrival",
    nclose(lift.plan.pose(at("open1")).travels.right!, 0.5, 1e-12),
  );

  // 3. A trip before the doors open.
  const early:
    | IAutoMovieMotionFixture.ISuccess
    | IAutoMovieMotionFixture.IFailure = AutoMovieMotionFixture.elevator({
      ...props,
      trips: [
        { to: 3, start: 1 },
        { to: 1, start: at("open1") - 0.5 },
      ],
    });
  TestValidator.predicate(
    "a trip before the doors open is refused",
    !early.success &&
      early.axis === "trips[1].start" &&
      early.feasible !== null &&
      nclose(early.feasible.minimum!, at("open1"), 1e-12),
  );
}

/* The success of a fixture law, failing the case on a refusal. */
function success<Link extends string>(
  result:
    | IAutoMovieMotionFixture.ISuccess<Link>
    | IAutoMovieMotionFixture.IFailure,
): IAutoMovieMotionFixture.ISuccess<Link> {
  if (!result.success)
    throw new Error(`the fixture is refused: ${result.axis}: ${result.reason}`);
  return result;
}
