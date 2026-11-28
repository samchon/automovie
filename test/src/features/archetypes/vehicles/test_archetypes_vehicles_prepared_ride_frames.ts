import {
  AutoMovieArchetypeBicycle,
  AutoMovieArchetypeCar,
  AutoMovieArchetypeCourse,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeRide,
  AutoMovieArchetypeWheelchair,
} from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Narrow vehicle reads equal the same displayed material frames.
 *
 * Scenarios:
 *
 * 1. Fixed seats and rotating rims, pedals and wheels on shuffled seeks.
 * 2. A model-only callback is retained, while a narrow callback can avoid it.
 * 3. The Human prop adapter retains the projected selected travel.
 * 4. Independent timed car seats avoid the wheel material quadrature.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names selected seat and rotating material frames, shuffled reads, callback ownership and the independent timed-seat route.
 * @evidence contracts/development/testing.md#behavioral-verification Uses public vehicle ride and motion prop adapters. Compares selected frames with full posed geometry, checks projected travel and counts the use of model-only and narrow callbacks.
 * @evidence contracts/development/testing.md#independent-expectations Composing the measured local material frame with the sampled placement gives the world frame. The authored callbacks provide explicit invocation counts and the timed seat fixture supplies its independent rigid reference.
 */
export function test_archetypes_vehicles_prepared_ride_frames(): void {
  const course = {
    start: { x: 0, z: 0, heading: 12 },
    cruise: 2,
    startSpeed: 2,
    endSpeed: 2,
    legs: [{ kind: "turn", angle: 32, radius: 14 }],
  } as const;
  const car: ReturnType<typeof AutoMovieArchetypeCar.create> =
    AutoMovieArchetypeCar.create({
      kind: "hatchback",
    });
  const bike: ReturnType<typeof AutoMovieArchetypeBicycle.create> =
    AutoMovieArchetypeBicycle.create();
  const chair: ReturnType<typeof AutoMovieArchetypeWheelchair.create> =
    AutoMovieArchetypeWheelchair.create({
      kind: "selfPropelled",
    });
  const drive: ReturnType<typeof AutoMovieArchetypeCar.drive> =
    AutoMovieArchetypeCar.drive(car, course);
  compare(drive, ["wheel", "frontRightSpin"]);
  const bicycle: ReturnType<typeof AutoMovieArchetypeBicycle.ride> =
    AutoMovieArchetypeBicycle.ride(bike, course);
  compare(bicycle, ["saddle", "leftGrip", "leftPedal"]);
  compare(AutoMovieArchetypeWheelchair.ride(chair, course), [
    "seat",
    "leftRim",
    "rightRim",
  ]);
  let full: number = 0;
  const supplied: ReturnType<
    typeof AutoMovieArchetypeRide.along<
      AutoMovieArchetypeCar.Affordance,
      AutoMovieArchetypeCar.Dimension
    >
  > = AutoMovieArchetypeRide.along(car, course, (state) => ({
    get archetype(): typeof car {
      ++full;
      return car.articulate({ wheel: 45 });
    },
    placement: state.placement,
    frame: (
      id: AutoMovieArchetypeCar.Affordance,
    ): IAutoMovieTransform | undefined =>
      id === "wheel" ? car.affordance("wheel").frame : undefined,
  }));
  supplied.frame("wheel", 1);
  TestValidator.equals("selected foreign frame avoids full pose", full, 0);
  supplied.frame("frontLeftSpin", 1);
  TestValidator.equals(
    "a model-only frame uses the full foreign pose",
    full,
    1,
  );

  let fault: unknown;
  try {
    drive.frame("unknown" as AutoMovieArchetypeCar.Affordance, 1);
  } catch (error) {
    fault = error;
  }
  TestValidator.predicate(
    "an unknown frame is still refused",
    fault instanceof AutoMovieArchetypeRefusal,
  );

  const prop: ReturnType<typeof AutoMovieMotionHumanObject.prop> =
    AutoMovieMotionHumanObject.prop("car", car, {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    });
  TestValidator.equals(
    "a model projection adds no independent provider to the record",
    Object.hasOwn(prop, "articulateSite"),
    false,
  );
  const site: IAutoMovieAffordance | undefined =
    AutoMovieMotionHumanObject.articulateSite({
      ...prop,
    })?.("wheel", { wheel: 45 });
  TestValidator.predicate(
    "the prop narrow adapter reads the displaced wheel",
    site !== undefined &&
      qclose(
        site.frame.rotation,
        car.articulate({ wheel: 45 }).affordance("wheel").frame.rotation,
        1e-12,
      ),
  );
  const external: NonNullable<typeof prop.articulateSite> = () => undefined;
  TestValidator.equals(
    "an explicit callback supersedes the model projection",
    AutoMovieMotionHumanObject.articulateSite({
      ...prop,
      articulateSite: external,
    }),
    external,
  );
  TestValidator.equals(
    "replacing the full provider drops the old projection",
    AutoMovieMotionHumanObject.articulateSite({
      ...prop,
      articulate: (state) => prop.articulate!(state),
    }),
    undefined,
  );

  const timed: AutoMovieArchetypeCourse.IPlan = AutoMovieArchetypeCourse.timed(
    "car",
    [
      { seconds: 0, x: 0, z: 0 },
      { seconds: 1, x: 0.03, z: 3 },
      { seconds: 2, x: 0.12, z: 6 },
      { seconds: 3, x: 0.27, z: 9 },
    ],
  );
  let states: number = 0;
  const tracked: typeof timed = {
    ...timed,
    at: (seconds: number): AutoMovieArchetypeCourse.IState => {
      ++states;
      return timed.at(seconds);
    },
  };
  const timedRide: ReturnType<typeof AutoMovieArchetypeCar.drive> =
    AutoMovieArchetypeCar.drive(car, tracked);
  const preparation: number = states;
  const offsets: readonly number[] = [2.87, 0.15, 1.64, 2.72];
  for (const seconds of offsets) timedRide.frame("driverSeat", seconds);
  TestValidator.equals(
    "each unseen fixed seat needs only the current course state",
    states - preparation,
    offsets.length,
  );
  const read: number = states;
  for (const seconds of offsets) timedRide.frame("frontLeftSpin", seconds);
  TestValidator.predicate(
    "the wheel reads its bounded current interval after a separate preparation",
    preparation > offsets.length && states - read === offsets.length * 6,
  );

  // Parallel wheel axes give the fixed fork one longitudinal component even
  // though the displayed axle centres sweep distinct arcs.
  const second: number = 0.72;
  const step: number = 1 / 1024;
  const forward: ReturnType<typeof AutoMovieArchetypeFrame.axis> =
    AutoMovieArchetypeFrame.axis(bicycle.at(second).placement, "z");
  function centreVelocity(id: "frontSpin" | "rearSpin"): typeof forward {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        bicycle.frame(id, second + step).translation,
        bicycle.frame(id, second - step).translation,
      ),
      1 / (2 * step),
    );
  }
  const front: typeof forward = centreVelocity("frontSpin");
  const rear: typeof forward = centreVelocity("rearSpin");
  TestValidator.predicate(
    "a fixed bicycle fork shares longitudinal wheel travel through distinct centre arcs",
    Math.abs(
      AutoMovieEngineVector3.length(front) -
        AutoMovieEngineVector3.length(rear),
    ) > 1e-6 &&
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(front, rear),
          forward,
        ),
      ) < 1e-9,
  );
}

/** Compare a narrow world read with the frame composed from the full model. */
function compare<I extends string, D extends string>(
  ride: AutoMovieArchetypeRide.IRide<I, D>,
  ids: readonly I[],
): void {
  for (const seconds of [1.7, 0.12, 2.61, -1, 0.12, ride.duration + 1]) {
    const full: AutoMovieArchetypeRide.ISample<I, D> = ride.at(seconds);
    for (const id of ids) {
      const selected: IAutoMovieTransform = ride.frame(id, seconds);
      const expected: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
        full.placement,
        full.archetype.affordance(id).frame,
      );
      TestValidator.predicate(
        `narrow ${id} at ${seconds}`,
        vclose(selected.translation, expected.translation, 1e-12) &&
          qclose(selected.rotation, expected.rotation, 1e-12),
      );
    }
  }
}
