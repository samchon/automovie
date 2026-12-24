import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";
import {
  AutoMovieArchetypeCart,
  AutoMovieArchetypeWheelchair,
} from "@automovie/archetypes";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { vehicleEntities } from "../../../internal/test/motions/vehicleEntities";
import { AutoMovieMotionRail } from "./AutoMovieMotionRail";
import { AutoMovieMotionVehicle } from "./AutoMovieMotionVehicle";

interface IChairRide {
  readonly chair: IMovementModel;
  readonly movement: IAutoMovieMotionMovementVehicle;
}

/** Author a path without compiling the chair or its wheel tracks. */
function chairOn(
  samples: readonly IAutoMovieMotionTrajectory.ISample[],
  spin?: (index: number) => string,
): IChairRide {
  const source: IAutoMovieModelDeclaration =
    AutoMovieArchetypeWheelchair.create({ location: here(), kind: "selfPropelled" }, 1);
  const gear: IAutoMovieModelDeclaration["runningGear"] = source.runningGear;
  assert.ok(gear?.type === "differential");
  const chair: IMovementModel = movementModel(spin === undefined ? source : {
    ...source,
    runningGear: {
      ...gear,
      wheels: gear.wheels.map((wheel, index) => ({ ...wheel, spin: spin(index) })),
    },
  });
  return {
    chair,
    movement: AutoMovieMotionVehicle.drive({
      model: chair.reference,
      trajectory: { kind: "timed", samples },
    }),
  };
}

test("a driving link the rig lacks is refused and the refusal names it", (): void => {
  const { chair, movement } = chairOn(
    [
      { time: 0, x: 0, z: 0 },
      { time: 1, x: 0, z: 1 },
    ],
    (index) => `absent-${index}`,
  );
  const moved = playMovement(movement, chair);
  assert.equal(moved.success, false);
  const reasons: string = moved.errors
    .map((error) => JSON.stringify(error))
    .join("\n");
  assert.ok(reasons.includes("absent-0"), reasons);
  assert.ok(reasons.includes("absent-1"), reasons);
});

/**
 * Drive a stock wheelchair's differential sheet along a bend: the difference of
 * its rear wheels' rolls is the track times the swept heading.
 */
test("rolls a wheelchair's rear wheels apart by its track times the swept heading", (): void => {
  const { chair, movement } = chairOn([
    { time: 0, x: 0, z: 0 },
    { time: 1, x: 0.15, z: 1 },
    { time: 2, x: 0.6, z: 2 },
    { time: 3, x: 1.35, z: 3 },
  ]);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(movement, chair);
  const heading = (pose: IAutoMovieMotionPose<string>): number => {
    const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      pose.root.rotation,
      { x: 0, y: 0, z: 1 },
    );
    return Math.atan2(forward.x, forward.z);
  };
  const wrapped = (degrees: number): number => ((degrees % 360) + 360) % 360;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const dimensions = compiler.model.product(chair.declaration, { type: "dimensions" });
  if (!dimensions.success) assert.fail(JSON.stringify(dimensions.errors));
  const left = plan.entity.rig.bones.find(({ bone }) => bone === "leftSpin");
  const right = plan.entity.rig.bones.find(({ bone }) => bone === "rightSpin");
  assert.ok(left && right && left.parent === right.parent);
  const track: number = left.rest.translation.x - right.rest.translation.x;
  const diameter: number = dimensions.value.wheelDiameter!;
  const before: number = heading(plan.pose(0));
  for (const seconds of [2.7, 0.17, 1.5, 0.17]) {
    const pose: IAutoMovieMotionPose<string> = plan.pose(seconds);
    const expected: number =
      (track * (heading(pose) - before) * 360) / (Math.PI * diameter);
    const actual: number = pose.travels.rightSpin! - pose.travels.leftSpin!;
    assert.ok(
      nclose(wrapped(actual), wrapped(expected), 1e-6),
      `at ${seconds} s the wheels differ by ${actual}, not ${expected}`,
    );
  }
});

const SLIP = { from: 4, to: 12, ramp: 2, friction: 0.85, peak: 10, front: 1.2 };

function road(): IAutoMovieMotionTrajectory.ITrajectory {
  return {
    start: { x: 0, z: -10, heading: 0 },
    time: 0,
    cruise: 3,
    startSpeed: 3,
    endSpeed: 3,
    legs: [{ kind: "straight", length: 30 }],
  };
}

function yawOf(pose: IAutoMovieMotionPose<string>): number {
  const forward = AutoMovieGeometryQuaternion.rotateVector(pose.root.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  return Math.atan2(forward.x, forward.z);
}

/** A drifting car yaws its chassis across the route while a straight skid does not. */
test("drift countersteers through its slide while skid keeps the chassis straight", (): void => {
  const car: ReturnType<typeof vehicleEntities.car> = vehicleEntities.car();
  const model: IMovementModel = movementModel(car.entity, car.vehicle);
  const drift = playMovementRig(
    AutoMovieMotionVehicle.drift({
      model: model.reference,
      trajectory: road(),
      slide: { ...SLIP, angle: 15 },
    }),
    model,
  );
  const skid = playMovementRig(
    AutoMovieMotionVehicle.skid({
      model: model.reference,
      trajectory: road(),
      slide: SLIP,
    }),
    model,
  );
  // At 3 m/s the slide is fully developed at 8 m and ends at 12 m.
  const middle = 8 / 3;
  const yaw = drift.pose(middle);
  assert.ok(nclose(yawOf(yaw), Math.PI / 12, 1e-12));
  assert.equal(yaw.travels.column, -15 * vehicleEntities.RATIO);
  assert.equal(yaw.travels.frontLeftWheel, -15);
  assert.equal(yaw.travels.frontRightWheel, -15);
  assert.equal(yawOf(skid.pose(middle)), 0);
  assert.equal(yawOf(skid.pose(4)), 0);
  assert.equal(yawOf(drift.pose(4)), 0);
  assert.equal(skid.pose(middle).travels.rearLeftSpin, skid.pose(4).travels.rearLeftSpin);
});

/** A handbrake turn turns the chassis through the authored angle with locked rear wheels. */
test("handbrakeTurn yaws the chassis through the authored angle", (): void => {
  const car: ReturnType<typeof vehicleEntities.car> = vehicleEntities.car();
  const model: IMovementModel = movementModel(car.entity, car.vehicle);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionVehicle.handbrakeTurn({
      model: model.reference,
      trajectory: road(),
      slide: { ...SLIP, angle: 20 },
    }),
    model,
  );
  assert.ok(nclose(yawOf(plan.pose(8 / 3)), Math.PI / 9, 1e-12));
  assert.equal(yawOf(plan.pose(4)), 0);
  assert.equal(plan.pose(2).travels.rearLeftSpin, plan.pose(3).travels.rearLeftSpin);
  assert.notEqual(plan.pose(2).travels.frontLeftSpin, plan.pose(3).travels.frontLeftSpin);
});

/** An imprint movement presses tracks at the authored wheel contacts. */
test("imprint declares tyre tracks from the driving source at each contact", (): void => {
  const car: ReturnType<typeof vehicleEntities.car> = vehicleEntities.car();
  const model: IMovementModel = movementModel(car.entity, car.vehicle);
  const source = AutoMovieMotionVehicle.drive({
    model: model.reference,
    trajectory: road(),
  });
  const outline = [
    { x: 0, y: 0, z: 0 },
    { x: 0.1, y: 0, z: 0 },
    { x: 0.1, y: 0, z: 0.2 },
    { x: 0, y: 0, z: 0.2 },
  ];
  const moved = playMovement(
    AutoMovieMotionVehicle.imprint({
      source,
      material: { compliance: 0.002, depth: 0.02, compression: 0.5, repose: 30, spacing: 0.05 },
      contacts: [
        { wheel: "rearLeftSpin", start: 0.5, end: 2, load: 400, outline },
        { wheel: "rearRightSpin", start: 2, end: 4, load: 400, outline },
      ],
    }),
    model,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.surface !== undefined);
  const { surface } = moved.value;
  const plan = playMovementRig(source, model);
  // The middle of the outline, from where each wheel stands as its section starts.
  const pressed = (wheel: string, start: number, time: number): number => {
    const { x, z } = plan.frame("link", wheel, start)!.position;
    return surface.at(time)(x + 0.05, z + 0.1).height;
  };
  for (const [wheel, start] of [["rearLeftSpin", 0.5], ["rearRightSpin", 2]] as const) {
    assert.ok(Math.abs(pressed(wheel, start, start - 0.1)) <= 1e-6, `${wheel}: the track is there before the wheel`);
    const depth: number = pressed(wheel, start, start + 0.5);
    assert.ok(depth < -0.0005, `${wheel}: the track is ${depth} m deep`);
    assert.ok(Math.abs(pressed(wheel, start, 4) - depth) <= 1e-6, `${wheel}: the track does not stay`);
  }
  assert.ok(Math.abs(pressed("rearRightSpin", 1, 4)) <= 1e-6, "a wheel presses outside its section");
});

const CART = {
  kind: "cart",
  model: "multiUse",
  shaft: "in89",
  mass: 98,
  seatHeight: 1.2954,
  withersHeight: 1.6,
  girth: 1.9,
  saddleBehind: 0.45,
  terretX: 0.08,
  terretHeight: 1.54,
  tugHeight: 1.12,
  draftHeight: 1.016,
  buttockLength: 1.72,
  singleTreeAhead: 0.9,
  halfWidthPerGirth: 0.125735,
  lineGripHeight: 1.55,
  lineGripAhead: 0.35,
} as const;

/** A towed cart trails behind the leader's hitch while its wheels roll. */
test("tow trails a cart behind its leader's coupling site", (): void => {
  const cart: IMovementModel = movementModel(AutoMovieArchetypeCart.create({ ...CART, location: here() }, 73));
  const site = {
    id: "hitch",
    link: "base",
    affordance: {
      id: "hitch",
      kind: "hook" as const,
      frame: { translation: { x: 0, y: 0.4, z: 0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
    },
  };
  const leaderEntity = movementRig.entity(
    "tractor",
    [movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" })],
    { sites: [site] },
  );
  const tractor: IMovementModel = movementModel(leaderEntity);
  const leader = AutoMovieMotionRail.tram({
    car: { model: tractor.reference, length: 2 },
    path: {
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 20 },
      ],
      join: "straight",
    },
    run: { from: 2, to: 20, start: 0, rate: 4, acceleration: 2, jerk: 2 },
  });
  const moved = playMovement(
    AutoMovieMotionVehicle.tow({
      model: cart.reference,
      leader,
      site: "hitch",
      start: 0,
      end: 5,
      surface: { type: "plane", height: 0 },
    }),
    tractor,
    cart,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length >= 2);
  const [drawn, trailed] = moved.value.bodies;
  for (const time of [0, 1, 2, 4]) {
    const hitch = drawn!.frame("site", "hitch", time)!.position;
    const coupling = trailed!.frame("site", "coupling", time)!.position;
    assert.ok(AutoMovieGeometryVector3.distance(hitch, coupling) <= 0.005, `the cart leaves the hitch at ${time} s`);
    assert.ok(trailed!.pose(time).root.position.z < hitch.z, `the cart does not trail at ${time} s`);
  }
  assert.ok(trailed!.pose(4).root.position.z > trailed!.pose(0).root.position.z + 5, "the cart stays behind");
});

test("an independent joint track cannot take control of a rolling wheel", (): void => {
  const samples = [{ time: 0, x: 0, z: 0 }, { time: 1, x: 0, z: 1 }];
  const { chair } = chairOn(samples);
  const gear = chair.declaration.runningGear;
  assert.ok(gear?.type === "differential");
  const link = gear.wheels[0]!.spin;
  const drive = AutoMovieMotionVehicle.drive({
    model: chair.reference,
    trajectory: { kind: "timed", samples },
    travels: [{
      type: "track", link,
      profile: { type: "minimum-jerk", start: 0, end: 1, from: 0, to: 30 },
    }],
  });
  const moved = playMovement(drive, chair);
  assert.ok(!moved.success);
  assert.ok(JSON.stringify(moved.errors).includes(link));
});

/** The other way, at another speed and place, a slide is the mirror image; past its road it is none. */
test("every slide goes to either side by its own angle and refuses one past the end of its road", (): void => {
  const car: ReturnType<typeof vehicleEntities.car> = vehicleEntities.car();
  const model: IMovementModel = movementModel(car.entity, car.vehicle);
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = { ...road(), cruise: 5, startSpeed: 5, endSpeed: 5 };
  const slides = (angle: number, from: number, to: number) => {
    const slide = { ...SLIP, from, to };
    return {
      drift: AutoMovieMotionVehicle.drift({ model: model.reference, trajectory, slide: { ...slide, angle } }),
      handbrakeTurn: AutoMovieMotionVehicle.handbrakeTurn({ model: model.reference, trajectory, slide: { ...slide, angle } }),
      skid: AutoMovieMotionVehicle.skid({ model: model.reference, trajectory, slide }),
    };
  };
  // At 5 m/s the slide is fully developed at its middle, 15 m on, after 3 s.
  for (const angle of [-10, 25]) {
    const { drift, handbrakeTurn, skid } = slides(angle, 10, 20);
    for (const [movement, yaw] of [[drift, angle], [handbrakeTurn, angle], [skid, 0]] as const) {
      const plan = playMovementRig(movement, model);
      assert.ok(nclose(yawOf(plan.pose(3)), yaw * Math.PI / 180, 1e-12), `${yawOf(plan.pose(3))} rad`);
      assert.equal(yawOf(plan.pose(plan.end)), 0);
    }
    const drifting = playMovementRig(drift, model);
    assert.equal(drifting.pose(3).travels.frontLeftWheel, -angle);
    assert.notEqual(drifting.pose(2.9).travels.rearLeftSpin, drifting.pose(3).travels.rearLeftSpin, "a drift locks its rear wheels");
  }
  for (const movement of Object.values(slides(10, 28, 60))) assert.equal(playMovement(movement, model).success, false);
});

/** A heavier wheel presses softer ground deeper, and a wheel the car lacks presses nothing. */
test("a track is as deep as its load and its soil make it", (): void => {
  const car: ReturnType<typeof vehicleEntities.car> = vehicleEntities.car();
  const model: IMovementModel = movementModel(car.entity, car.vehicle);
  const source = AutoMovieMotionVehicle.drive({ model: model.reference, trajectory: road() });
  const press = (load: number, compliance: number, wheel: string = "rearLeftSpin") => playMovement(
    AutoMovieMotionVehicle.imprint({
      source,
      material: { compliance, depth: 0.2, compression: 0.5, repose: 30, spacing: 0.05 },
      contacts: [{ wheel, start: 1, end: 3, load, outline: [{ x: 0, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0.2 }, { x: 0, y: 0, z: 0.2 }] }],
    }),
    model,
  );
  const { x, z } = playMovementRig(source, model).frame("link", "rearLeftSpin", 1)!.position;
  // 300 N on 0.02 m2 press soil that yields 0.5 mm per kilopascal 7.5 mm deep, well short of the cap of 0.2 m.
  const [light, heavy, soft] = [[300, 5e-7], [600, 5e-7], [300, 1e-6]].map(([load, compliance]) => {
    const moved = press(load!, compliance!);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    return -moved.value.surface!.at(4)(x + 0.05, z + 0.1).height;
  });
  assert.ok(
    light! > 0 && light! <= 0.0075 + 1e-9 && Math.abs(heavy! - 2 * light!) <= 1e-9 && Math.abs(soft! - 2 * light!) <= 1e-9,
    `${light}, ${heavy} and ${soft} m`,
  );
  assert.equal(press(300, 5e-7, "spare").success, false);
});

/** From a straight into a bend the steering wheel turns with the easing curvature, without a jump. */
test("a car eases its steering from a straight into a bend and out of it", (): void => {
  const car: ReturnType<typeof vehicleEntities.car> = vehicleEntities.car();
  const model: IMovementModel = movementModel(car.entity, car.vehicle);
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    ...road(), transition: 3,
    legs: [{ kind: "straight", length: 6 }, { kind: "turn", radius: 12, angle: -50 }, { kind: "straight", length: 6 }],
  };
  // Red until the compiler drives a car over a course whose curvature eases.
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(AutoMovieMotionVehicle.drive({ model: model.reference, trajectory }), model);
  const column = (time: number): number => plan.pose(time).travels.column!;
  assert.ok(Math.abs(column(0)) <= 1e-6 && Math.abs(column(plan.end)) <= 1e-6, "it steers on the straight");
  const bent: number = column((plan.start + plan.end) / 2);
  assert.ok(Math.abs(bent) > 90, `it steers ${bent} degrees in the bend`);
  // The easing takes 3 m at 3 m/s, so a hundredth of a second turns the wheel by a hundredth of the whole.
  for (let t: number = plan.start; t < plan.end; t += 0.01)
    assert.ok(Math.abs(column(t + 0.01) - column(t)) <= Math.abs(bent) * 0.02, `the steering wheel jumps at ${t} s`);
  assert.ok(Math.abs(yawOf(plan.pose(plan.end)) + 50 * Math.PI / 180) <= 1e-6, "it does not turn by the bend");
});

/** A trailer is drawn by any leader round a bend, and by no hitch that is not there. */
test("a chair towed round a bend turns after its leader and refuses a missing hitch", (): void => {
  const { entity, vehicle } = vehicleEntities.car();
  const site = {
    id: "hitch", link: entity.rig.bones[0]!.bone,
    affordance: {
      id: "hitch", kind: "hook" as const, extent: null,
      frame: { translation: { x: 0, y: 0.4, z: -1 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    },
  };
  const tractor: IMovementModel = movementModel({ ...entity, sites: [...entity.sites, site] }, vehicle);
  const cart: IMovementModel = movementModel(AutoMovieArchetypeCart.create({ ...CART, location: here() }, 73));
  const tow = (hitch: string) => playMovement(
    AutoMovieMotionVehicle.tow({
      model: cart.reference,
      leader: AutoMovieMotionVehicle.drive({ model: tractor.reference, trajectory: { ...road(), legs: [{ kind: "turn", radius: 12, angle: -60 }] } }),
      site: hitch, start: 0, end: 4, surface: { type: "plane", height: 0 },
    }),
    tractor,
    cart,
  );
  const moved = tow("hitch");
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  const [leader, trailer] = moved.value.bodies;
  for (const time of [0, 1, 2, 3, 4])
    assert.ok(AutoMovieGeometryVector3.distance(
      leader!.frame("site", "hitch", time)!.position, trailer!.frame("site", "coupling", time)!.position,
    ) <= 0.005, `the cart leaves the hitch at ${time} s`);
  const [ahead, behind] = [yawOf(leader!.pose(4)), yawOf(trailer!.pose(4))];
  assert.ok(ahead < 0 && behind < 0 && behind > ahead, `${behind} rad after ${ahead} rad`);
  assert.equal(tow("tail").success, false);
});
