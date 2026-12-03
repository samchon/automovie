import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionFixture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionFixture } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";

/**
 * `AutoMovieMotionFixture.conveyor` runs an escalator's step band at its rated
 * speed with its handrails coupled to the treads, under EN 115-1's bounds.
 *
 * Scenarios:
 *
 * 1. A tread on the straight incline moves `speed` metres along the incline in one
 *    second, level, and the band link's value is `speed (t − epoch)`.
 * 2. Each handrail point moves exactly with the tread under it (EN 115-1's
 *    coupling), `offset` across and `height` above it.
 * 3. Running down reverses the travel; the `tread` cycle's period is `pitch /
 *    speed`.
 * 4. An escalator inclined past 30 degrees runs at most 0.5 m/s, none past 35
 *    degrees, and a walkway at most 0.75 m/s: faster or steeper is refused at
 *    `speed` or `incline` with the bound as the feasible maximum.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the escalator, its tread and handrail coupling and the four behaviours: the tread's travel, the handrail under it, the reversed band and its cycle, and EN 115-1's refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Runs real conveyors through `AutoMovieMotionFixture.conveyor` and reads only the tread and rail placements, the band link, the cycle and the refusals.
 * @evidence contracts/development/testing.md#independent-expectations The travel `speed · t` along the incline, the period `pitch / speed` and the 0.5 and 0.75 m/s bounds come from the geometry and EN 115-1; a sliding rail, a wrong period or a missed bound fails them.
 */
export function test_motions_entity_fixture_conveyor(): void {
  const { entity, path } = fixtureEntities.escalator();
  const props: IAutoMovieMotionFixture.IConveyorProps<"frame" | "flight"> = {
    entity,
    placement: fixtureEntities.ORIGIN,
    kind: "escalator",
    path,
    band: "flight",
    incline: fixtureEntities.INCLINE,
    pitch: 0.4,
    speed: 0.5,
    direction: 1,
    epoch: 2,
    rails: [
      { name: "left", offset: 0.6, height: 0.9 },
      { name: "right", offset: -0.6, height: 0.9 },
    ],
  };
  const up: IAutoMovieMotionFixture.IConveyor<"frame" | "flight"> = run(props);

  // 1. A tread on the incline.
  const station: number = fixtureEntities.FLAT + 2;
  const readTread = up.tread(station);
  const a: IAutoMovieRigidTransform = readTread(3);
  const b: IAutoMovieRigidTransform = readTread(4);
  TestValidator.predicate(
    "a tread moves at the rated speed",
    nclose(distance(a.position, b.position), 0.5, 1e-12),
  );
  TestValidator.predicate(
    "a tread climbs the incline",
    nclose(
      Math.atan2(b.position.y - a.position.y, b.position.z - a.position.z),
      (fixtureEntities.INCLINE / 180) * Math.PI,
      1e-12,
    ),
  );
  TestValidator.predicate(
    "a tread stays level",
    qclose(b.rotation, { x: 0, y: 0, z: 0, w: 1 }),
  );
  TestValidator.equals(
    "the band link's travel",
    up.plan.pose(5).travels.flight,
    1.5,
  );

  // 2. The handrails.
  for (const rail of props.rails!) {
    const readRail = up.rail(rail.name)(station);
    for (const seconds of [2, 3.3, 7])
      TestValidator.predicate(
        `${rail.name} rail rides its tread at ${seconds}`,
        ((): boolean => {
          const tread: IAutoMovieVector3 = readTread(seconds).position;
          const point: IAutoMovieVector3 = readRail(seconds).position;
          return (
            nclose(point.x - tread.x, rail.offset, 1e-12) &&
            nclose(point.y - tread.y, rail.height, 1e-12) &&
            nclose(point.z - tread.z, 0, 1e-12)
          );
        })(),
      );
  }

  // 3. Running down.
  const down: IAutoMovieMotionFixture.IConveyor<"frame" | "flight"> = run({
    ...props,
    direction: -1,
  });
  TestValidator.equals(
    "running down reverses",
    down.plan.pose(5).travels.flight,
    -1.5,
  );
  const tread: IAutoMovieMotionCycle = up.plan.cycles.find(
    (cycle: IAutoMovieMotionCycle): boolean => cycle.name === "tread",
  )!;
  TestValidator.predicate(
    "tread period",
    nclose(tread.period(4), 0.4 / 0.5, 1e-12),
  );

  // 4. EN 115-1.
  for (const [kind, incline, speed, axis, bound] of [
    ["escalator", 32, 0.6, "speed", 0.5],
    ["escalator", 36, 0.4, "incline", 35],
    ["walkway", 10, 0.8, "speed", 0.75],
    ["walkway", 13, 0.5, "incline", 12],
  ] as const) {
    const refused:
      | IAutoMovieMotionFixture.IConveyor<"frame" | "flight">
      | IAutoMovieMotionFixture.IFailure = AutoMovieMotionFixture.conveyor({
        ...props,
        kind,
        incline,
        speed,
      });
    TestValidator.predicate(
      `${kind} at ${incline} degrees and ${speed} m/s is refused`,
      !refused.success &&
        refused.axis === axis &&
        refused.feasible !== null &&
        refused.feasible.maximum === bound,
    );
  }
}

/* Run a conveyor, failing the case on a refusal. */
function run(
  props: IAutoMovieMotionFixture.IConveyorProps<"frame" | "flight">,
): IAutoMovieMotionFixture.IConveyor<"frame" | "flight"> {
  const result:
    | IAutoMovieMotionFixture.IConveyor<"frame" | "flight">
    | IAutoMovieMotionFixture.IFailure = AutoMovieMotionFixture.conveyor(props);
  if (!result.success)
    throw new Error(
      `the conveyor is refused: ${result.axis}: ${result.reason}`,
    );
  return result;
}

/* The distance between two points. */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
