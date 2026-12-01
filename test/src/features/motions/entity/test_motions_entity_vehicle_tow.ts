import { AutoMovieArchetypeCart } from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A towed vehicle trails its leader's site as the drawbar's tractrix.
 *
 * Scenarios, behind a point leader running a trajectory at a steady 2 m/s: 8 m
 * straight, then a 40 degree left arc of radius 8 m.
 *
 * 1. A two-wheeled cart: its coupling stays on the site; along the straight its
 *    drawbar stays on the path and both wheels roll the distance over their
 *    radius; through the arc its hitch angle is the engine's closed-form
 *    tractrix (`AutoMovieEngineMotionVehicle.tow`) at the arc's curvature and
 *    the distance into it, its drawbar the coupling's horizontal reach to the
 *    axle.
 * 2. A four-wheeled carriage behind the same leader turns its front axle by the
 *    drawbar's heading less the body's, and the outer wheels out-roll the inner
 *    through the arc. A half-circle of radius 1.2 m gives the drawbar time to
 *    turn the front axle past its lock, refused at `vehicle.front.lock`.
 * 3. Two plans from the same input read the same poses bit for bit, in shuffled
 *    order; a window that ends before it begins is refused at `to`.
 */
export function test_motions_entity_vehicle_tow(): void {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = planned(8);
  const leader: IAutoMovieMotionEntityReader = point(trajectory);
  const end: number = trajectory.knots.at(-1)!;

  // 1. The two-wheeled cart.
  const cart: ReturnType<typeof AutoMovieArchetypeCart.create> =
    AutoMovieArchetypeCart.create({ kind: "cart", model: "dennettGig" });
  const sheet: IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance> =
    AutoMovieArchetypeCart.towed(cart);
  const towed: IAutoMovieMotionEntityPlan<string> = tow(
    cart,
    sheet,
    leader,
    end,
  );
  const lever: number = Math.hypot(
    sheet.coupling.y - sheet.axle.y,
    sheet.coupling.z - sheet.axle.z,
  );
  // The site stands on the ground, so the lever reaches down to it.
  const reach: number = Math.sqrt(lever * lever - sheet.axle.y * sheet.axle.y);
  const turn: number = trajectory.at(4).distance;
  const cartReader: IAutoMovieMotionEntityReader =
    AutoMovieEngineEntity.reader(towed);
  for (const seconds of [0.5, 2, 3.9, 5.5, 6.7]) {
    TestValidator.predicate(
      `the coupling holds the site at ${seconds} s`,
      vclose(
        cartReader.site("coupling", seconds).position,
        leader.site("", seconds).position,
        1e-9,
      ),
    );
  }
  for (const seconds of [0.5, 2, 3.9]) {
    const pose: IAutoMovieMotionPose<string> = towed.pose(seconds);
    TestValidator.predicate(
      `the drawbar stays on the straight at ${seconds} s`,
      nclose(yaw(pose.root), 0, 1e-9),
    );
    const rolled: number = (trajectory.at(seconds).distance * 180) / Math.PI;
    for (const wheel of sheet.wheels)
      TestValidator.predicate(
        `${wheel.spin} rolls the distance at ${seconds} s: ${pose.travels[wheel.spin]} against ${wrap(rolled / wheel.radius)}`,
        nclose(
          wrap(pose.travels[wheel.spin]!),
          wrap(rolled / wheel.radius),
          1e-6,
        ),
      );
  }
  for (const seconds of [5, 6, 6.7]) {
    const state: IAutoMovieMotionTrajectory.IState = trajectory.at(seconds);
    const gamma: number = AutoMovieEngineMotionVehicle.tow({
      drawbar: reach,
      angle: 0,
      curvature: 1 / 8,
      distance: state.distance - turn,
    });
    const travel: number = (yaw(placement(state)) * 180) / Math.PI;
    const drawbar: number = (yaw(towed.pose(seconds).root) * 180) / Math.PI;
    TestValidator.predicate(
      `the hitch angle is the closed-form tractrix at ${seconds} s`,
      nclose(travel - drawbar, gamma, 1e-4),
    );
  }

  // 2. The four-wheeled carriage.
  const carriage: ReturnType<typeof AutoMovieArchetypeCart.create> =
    AutoMovieArchetypeCart.create({ kind: "carriage" });
  const four: IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance> =
    AutoMovieArchetypeCart.towed(carriage);
  const drawn: IAutoMovieMotionEntityPlan<string> = tow(
    carriage,
    four,
    leader,
    end,
  );
  const front: IAutoMovieVehicle.ITowedFront<AutoMovieArchetypeCart.Affordance> =
    four.front!;
  const late: IAutoMovieMotionPose<string> = drawn.pose(end);
  const left: string = front.wheels[0]!.spin;
  const right: string = front.wheels[1]!.spin;
  TestValidator.predicate(
    "the front axle turns left through the left arc",
    late.travels[front.turn]! > 0,
  );
  TestValidator.predicate(
    "the coupling holds the site behind the carriage",
    vclose(
      AutoMovieEngineEntity.reader(drawn).site("coupling", end).position,
      leader.site("", end).position,
      1e-9,
    ),
  );
  TestValidator.predicate(
    "the outer front wheel out-rolls the inner through the arc",
    rollOf(drawn, right, end) > rollOf(drawn, left, end),
  );
  const tight: IAutoMovieMotionTrajectory.IPlan = planned(1.2, 180);
  const refused: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.tow<string>({
      entity: AutoMovieEngineEntity.fromModel(carriage),
      vehicle: four,
      leader: point(tight),
      site: "",
      from: 0,
      to: tight.knots.at(-1)!,
    });
  TestValidator.predicate(
    "a turn past the front axle's lock is refused",
    !refused.success && refused.axis === "vehicle.front.lock",
  );

  // 3. Determinism and the window.
  const again: IAutoMovieMotionEntityPlan<string> = tow(
    cart,
    sheet,
    leader,
    end,
  );
  const times: number[] = [7.1, 0.3, 4.4, 7.1, 2.2];
  TestValidator.equals(
    "a tow reads the same poses bit for bit in any order",
    times.map((t: number): string => JSON.stringify(towed.pose(t))),
    [...times]
      .reverse()
      .map((t: number): string => JSON.stringify(again.pose(t)))
      .reverse(),
  );
  const backward: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.tow<string>({
      entity: AutoMovieEngineEntity.fromModel(cart),
      vehicle: sheet,
      leader,
      site: "",
      from: 2,
      to: 1,
    });
  TestValidator.predicate(
    "a window that ends before it begins is refused",
    !backward.success && backward.axis === "to",
  );
}

/* A steady 2 m/s trajectory: 8 m straight, then a left arc. */
function planned(
  radius: number,
  angle: number = 40,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "straight", length: 8 },
        { kind: "turn", radius, angle },
      ],
      cruise: 2,
      startSpeed: 2,
      endSpeed: 2,
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* A point leader on a trajectory: its root, links and every site at the trajectory point. */
function point(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionEntityReader {
  function frame(seconds: number): IAutoMovieRigidTransform {
    return placement(trajectory.at(seconds));
  }
  return {
    entity: "leader",
    root: frame,
    link: (_: string, seconds: number): IAutoMovieRigidTransform =>
      frame(seconds),
    site: (_: string, seconds: number): IAutoMovieRigidTransform =>
      frame(seconds),
    segment: (
      _: string,
      __: number,
      ___: "front" | "back" | "left" | "right" | undefined,
      seconds: number,
    ): IAutoMovieRigidTransform => frame(seconds),
    // The trajectory's own derivatives, as a planned vehicle's reader gives them.
    rate: (
      _: IAutoMovieMotionEntityReader.ITarget,
      seconds: number,
    ): IAutoMovieMotionFrameSample => {
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(seconds);
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        state.placement.rotation,
        { x: 0, y: 0, z: 1 },
      );
      const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
      const bend: number = state.speed * state.speed * state.curvature;
      return {
        transform: placement(state),
        velocity: {
          x: state.speed * forward.x,
          y: 0,
          z: state.speed * forward.z,
        },
        angularVelocity: { x: 0, y: state.speed * state.curvature, z: 0 },
        acceleration: {
          x: state.acceleration * forward.x + bend * left.x,
          y: 0,
          z: state.acceleration * forward.z + bend * left.z,
        },
      };
    },
    cycle: (): undefined => undefined,
    instant: (): undefined => undefined,
    claims: (): [] => [],
    restsThrough: (): boolean => false,
  };
}

/* A trajectory state's placement as a rigid frame. */
function placement(
  state: IAutoMovieMotionTrajectory.IState,
): IAutoMovieRigidTransform {
  return {
    position: state.placement.translation,
    rotation: state.placement.rotation,
  };
}

/* A sheet's tow behind a leader over the trajectory, or the case's failure. */
function tow(
  model: ReturnType<typeof AutoMovieArchetypeCart.create>,
  vehicle: IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance>,
  leader: IAutoMovieMotionEntityReader,
  end: number,
): IAutoMovieMotionEntityPlan<string> {
  const result: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.tow<string>({
      entity: AutoMovieEngineEntity.fromModel(model),
      vehicle,
      leader,
      site: "",
      from: 0,
      to: end,
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* A frame's heading about `+Y`, radians from `+Z`. */
function yaw(frame: IAutoMovieRigidTransform): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 0, z: 1 },
  );
  return Math.atan2(forward.x, forward.z);
}

/* A wheel's unwrapped roll, degrees, summed over the plan's samples. */
function rollOf(
  plan: IAutoMovieMotionEntityPlan<string>,
  spin: string,
  end: number,
): number {
  let total: number = 0;
  let last: number = plan.pose(0).travels[spin]!;
  for (let k: number = 1; k <= 200; ++k) {
    const next: number = plan.pose((end * k) / 200).travels[spin]!;
    total += ((next - last + 540) % 360) - 180;
    last = next;
  }
  return total;
}

/* Degrees wrapped into one turn from 0. */
function wrap(value: number): number {
  return ((value % 360) + 360) % 360;
}
