import {
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeHorseRide,
  type AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeRefusal,
} from "@automovie/archetypes";
import { TestValidator } from "@nestia/e2e";

/**
 * A horse's ride refuses its backward gait, the rein-back, as a forward gait.
 *
 * Scenarios:
 *
 * 1. A ride whose fixed gait is the rein-back is refused on `gait`.
 * 2. A ride whose first leg names the rein-back is refused on `legs[0].gait`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two places a ride names a gait and the field each refusal reports.
 * @evidence contracts/development/testing.md#behavioral-verification Rides a real horse through the public ride and reads the structured refusal it throws.
 * @evidence contracts/development/testing.md#independent-expectations The FEI Dressage Judging Manual (2024) defines the rein-back as a rearward movement, so it is never a forward leg's gait.
 */
export function test_archetypes_animals_ride_backward_gait(): void {
  const trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    cruise: 0.6,
    startSpeed: 0,
    endSpeed: 0,
    acceleration: 0.5,
    deceleration: 0.5,
    startFromStanding: true,
    legs: [{ kind: "straight", length: 4 }],
  };
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const axis: (request: () => unknown) => string | null = (
    request: () => unknown,
  ): string | null => {
    try {
      request();
      return null;
    } catch (error) {
      return error instanceof AutoMovieArchetypeRefusal ? error.axis : null;
    }
  };
  TestValidator.equals(
    "a fixed rein-back is refused on the ride's gait",
    axis((): unknown =>
      AutoMovieArchetypeHorseRide.ride(horse, trajectory, "reinBack"),
    ),
    "gait",
  );
  TestValidator.equals(
    "a leg's rein-back is refused on that leg's gait",
    axis((): unknown =>
      AutoMovieArchetypeHorseRide.ride(horse, {
        ...trajectory,
        legs: [{ kind: "straight", length: 4, gait: "reinBack" }],
      }),
    ),
    "legs[0].gait",
  );
}
