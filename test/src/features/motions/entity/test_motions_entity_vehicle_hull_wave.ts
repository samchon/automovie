import { AutoMovieEngineWaterSurface } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vehicleEntities } from "../../internal/vehicleEntities";

/**
 * Float the four hull supports on a travelling beam sea.
 *
 * Scenarios:
 * 1. Both rails at x = ±0.6 sample half amplitude on a 3.6 m wave.
 * 2. Half a period later they drop equally, and a replay recovers the crest.
 * 3. Preparation copies the hull points once. Each fit reads one height per point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the crest, trough, replay and fixed contact reads.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public drive with an authored water surface and observable fixed contacts.
 * @evidence contracts/development/testing.md#independent-expectations The wave equation gives the contrasting heights. Four supports give four coordinate reads during preparation and four height reads per placement.
 */
export function test_motions_entity_vehicle_hull_wave(): void {
  const water = AutoMovieEngineWaterSurface.prepare({
    type: "gerstner",
    level: 2,
    waves: [
      {
        amplitude: 0.4,
        length: 3.6,
        steepness: 0,
        direction: { x: 1, y: 0, z: 0 },
      },
    ],
  });
  if (!water.success) throw new Error(water.fix);
  const { entity, vehicle } = vehicleEntities.boat();
  let contactReads: number = 0;
  let heightReads: number = 0;
  const samples: IAutoMovieVector3[] = vehicle.samples.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      get x(): number {
        ++contactReads;
        return point.x;
      },
      y: point.y,
      z: point.z,
    }),
  );
  const ride = AutoMovieMotionVehicle.drive({
    entity,
    vehicle: { ...vehicle, samples },
    trajectory: vehicleEntities.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 31 }],
      cruise: 2,
      acceleration: 1,
      deceleration: 1,
    }),
    surface: (time: number): IAutoMovieMotionGround => {
      const ground: IAutoMovieMotionGround = water.value.ground(time);
      return {
        height: (x: number, z: number): number => {
          ++heightReads;
          return ground.height(x, z);
        },
      };
    },
  });
  if (!ride.success) throw new Error(ride.reason);
  TestValidator.equals(
    "one height read per hull support at admission",
    heightReads,
    4,
  );
  const halfPeriod: number = Math.PI / Math.sqrt((9.80665 * 2 * Math.PI) / 3.6);
  for (const [second, height] of [
    [0, 2.2],
    [halfPeriod, 1.8],
    [0, 2.2],
  ] as const) {
    const before: number = heightReads;
    TestValidator.predicate(
      "hull follows both rails",
      nclose(ride.plan.pose(second).root.position.y, height, 1e-9),
    );
    TestValidator.equals(
      "one height read per hull support at a pose",
      heightReads - before,
      4,
    );
  }
  TestValidator.equals("each hull point is prepared once", contactReads, 4);
}
