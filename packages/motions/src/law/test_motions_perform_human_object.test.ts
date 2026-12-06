import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObjectFloorPlacement,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";

/**
 * How far a placed point or turn may stand from its closed form: a quarter turn
 * of decimetre offsets, far above its rounding.
 */
const PLACE: number = 1e-12;

/** A point. */
function P(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** No turn. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A quarter turn about `+Z`, taking `+Y` to `-X`. */
const ROLL: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};

/**
 * `AutoMovieMotionHumanObject` places an object in a performance: `frame` reads
 * a placement, `prop` makes the prop whose named points are its affordances,
 * and `seat` places a seat in the world with its heading, declared fields and
 * footrests.
 *
 * Scenarios:
 *
 * 1. A rigid placement is its own frame; `{ at, yaw: 90 }` turns `+Z` to `+X`
 *    about `+Y`. Tagged forms keep the same positions and rotations.
 * 2. Each affordance is a named point at its translation, its normal the
 *    affordance's turned `+Y`: under a quarter roll about `+Z`, `-X`. A fixed
 *    placement stays fixed, a moving one is read through `frame`, and a contact
 *    reader places known points only.
 * 3. A seat at (0, 0.45, 0.2) of an object at (1, 0, 2) turned 90 degrees sits at
 *    (1.2, 0.45, 2) facing yaw 90, level, with its depth and back, and names
 *    its carrier and point when the object moves.
 * 4. Footrests are the treads the seat names, a carrier's keeping each one's id; a
 *    seat that names none rests on none, though pedals lie below it.
 * 5. A tilted seat states its pitch.
 * 6. Refused: a seat the object does not have, an unnamed one among two, and any
 *    seat of an object with none.
 * 7. A seat's declared footrest is the named affordance of any kind, a floor
 *    surface above the seat included, and a side it names nothing for rests on
 *    none. A declared hand hold is the named affordance's world frame, its `+Y`
 *    the outward normal and `+X` the handle's axis, with the width it states; a
 *    carrier keeps each one's id. A footrest or hand hold naming an id the
 *    object lacks is refused, listing the object's ids.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The object fixture covers rigid and yaw placement, props and named points, seated material frame, declared footrests and hand holds, and missing seat and affordance referrals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls object frame, prop and seat admission with typed authored models containing affordances. It observes named world points, moving readers, footrest IDs and geometric placement, then checks three concrete seat refusals.
 * @evidence contracts/development/testing.md#independent-expectations Yaw 90 sends local +Z to +X, so a seat at (0, 0.45, 0.2) relative to (1, 0, 2) lands at (1.2, 0.45, 2). The named treads stand at X ±0.15 m. Yaw 90 sends a declared floor point (0.2, 0.5, 0.6) to (1.6, 0.5, 1.8) and the rim (-0.2, 0.7, 0.5) to (1.5, 0.7, 2.2); the rim's quarter roll sends +Y to -X and +X to +Y, which the yaw turns to +Z and +Y.
 */
export function test_motions_perform_human_object(): void {
  const frame = AutoMovieMotionHumanObject.prepareFrame();
  // 1. Frames.
  const rigid: IAutoMovieRigidTransform = {
    position: P(1, 2, 3),
    rotation: ROLL,
  };
  const turned: IAutoMovieRigidTransform = frame({
    at: P(1, 0, 2),
    yaw: 90,
  });
  const taggedRigid: IAutoMovieRigidTransform = frame({
    type: "rigid",
    ...rigid,
  });
  const taggedFloor: IAutoMovieRigidTransform = frame({
    type: "floor",
    at: P(1, 0, 2),
    yaw: 90,
  });
  TestValidator.predicate(
    "tagged and retained placements produce the same rigid frames",
    frame(rigid).position === rigid.position &&
      frame(rigid).rotation === ROLL &&
      taggedRigid.position === rigid.position &&
      taggedRigid.rotation === ROLL &&
      near(turned.position, P(1, 0, 2)) &&
      near(taggedFloor.position, turned.position) &&
      near(turn(turned.rotation, P(0, 0, 1)), P(1, 0, 0)) &&
      near(turn(taggedFloor.rotation, P(0, 0, 1)), P(1, 0, 0)),
  );

  // 2. Props.
  const model: IAutoMovieMotionHumanObject.IModel = {
    affordances: [testAffordance("pull", "handle", P(0.1, 0.9, 0), ROLL)],
  };
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "door",
    model,
    {
      type: "rigid",
      ...rigid,
      fixed: true,
    },
  );
  const moving: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cart",
    model,
    rigid,
    (seconds: number): IAutoMovieMotionHumanObjectFloorPlacement => ({
      type: "floor",
      at: P(seconds, 0, 0),
      yaw: 90,
    }),
    (_id: string) => (seconds: number) => ({
      translation: P(seconds, 1, 0),
      rotation: ROLL,
      scale: P(1, 1, 1),
    }),
  );
  TestValidator.predicate(
    "affordances are named points",
    near(prop.points.pull!.point, P(0.1, 0.9, 0)) &&
      near(prop.points.pull!.normal, P(-1, 0, 0)) &&
      prop.fixed === true &&
      moving.fixed === undefined &&
      prop.motion === undefined &&
      near(moving.motion!(2).position, P(2, 0, 0)) &&
      near(turn(moving.motion!(2).rotation, P(0, 0, 1)), P(1, 0, 0)) &&
      moving.point!("lever")(1, {}) === undefined &&
      near(moving.point!("pull")(3, {})!.point, P(3, 1, 0)) &&
      near(moving.point!("pull")(3, {})!.normal, P(-1, 0, 0)),
  );

  // 3. A seat.
  const chair: IAutoMovieMotionHumanObject.IModel = {
    affordances: [
      testAffordance("seat", "seat", P(0, 0.45, 0.2), IDENTITY, {
        depth: 0.4,
        back: 0.1,
      }),
    ],
  };
  const seat: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.prepareSeat(
      chair,
      undefined,
      "chair",
    )({ at: P(1, 0, 2), yaw: 90 });
  TestValidator.predicate(
    "a seat in the world",
    near(seat.at, P(1.2, 0.45, 2)) &&
      Math.abs(seat.yaw - 90) <= PLACE &&
      seat.pitch === undefined &&
      seat.roll === undefined &&
      seat.depth === 0.4 &&
      seat.back === 0.1 &&
      seat.carrier === "chair" &&
      seat.point === "seat" &&
      seat.footrests === undefined &&
      AutoMovieMotionHumanObject.prepareSeat(chair)({ at: P(0, 0, 0), yaw: 0 })
        .carrier === undefined,
  );

  // 4. Footrests.
  const origin = { at: P(0, 0, 0), yaw: 0 };
  const pedals = [
    testAffordance("left", "pedal", P(0.15, 0.1, 0.3)),
    testAffordance("right", "pedal", P(-0.15, 0.1, 0.3)),
  ];
  const bike: IAutoMovieMotionHumanObject.IModel = {
    affordances: [
      testAffordance("seat", "seat", P(0, 0.45, 0.2), IDENTITY, {
        footrests: { left: "left", right: "right" },
      }),
      ...pedals,
    ],
  };
  const unstated: IAutoMovieMotionHumanObject.IModel = {
    affordances: [testAffordance("seat", "seat", P(0, 0.45, 0.2)), ...pedals],
  };
  const carriedBike: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.prepareSeat(bike, undefined, "bike")(origin);
  TestValidator.predicate(
    "a seat's footrests are the treads it names",
    near(carriedBike.footrests!.left!, P(0.15, 0.1, 0.3)) &&
      near(carriedBike.footrests!.right!, P(-0.15, 0.1, 0.3)) &&
      carriedBike.footrestPoints?.left === "left" &&
      carriedBike.footrestPoints.right === "right" &&
      AutoMovieMotionHumanObject.prepareSeat(bike)(origin).footrestPoints ===
        undefined,
  );
  TestValidator.predicate(
    "a seat that names no footrests rests on none, though pedals lie below it",
    AutoMovieMotionHumanObject.prepareSeat(unstated)(origin).footrests ===
      undefined,
  );

  // 5. A tilted seat.
  const tilt: IAutoMovieQuaternion = {
    x: Math.sin(Math.PI / 36),
    y: 0,
    z: 0,
    w: Math.cos(Math.PI / 36),
  };
  TestValidator.predicate(
    "a tilted seat states its pitch",
    AutoMovieMotionHumanObject.prepareSeat({
      affordances: [testAffordance("seat", "seat", P(0, 0.45, 0), tilt)],
    })(origin).pitch !== undefined,
  );

  // 7. Declared rests and holds.
  const cabin: IAutoMovieMotionHumanObject.IModel = {
    affordances: [
      testAffordance("seat", "seat", P(0, 0.45, 0.2), IDENTITY, {
        footrests: { left: "floor" },
        handholds: { right: "rim" },
      }),
      testAffordance("floor", "surface", P(0.2, 0.5, 0.6)),
      testAffordance("tread", "pedal", P(-0.15, 0.1, 0.3)),
      testAffordance("rim", "handle", P(-0.2, 0.7, 0.5), ROLL, {
        aperture: 0.03,
      }),
    ],
  };
  const placedCabin = { at: P(1, 0, 2), yaw: 90 };
  const declared: IAutoMovieMotionHumanSeated.ISeat =
    AutoMovieMotionHumanObject.prepareSeat(
      cabin,
      undefined,
      "car",
    )(placedCabin);
  const rim: IAutoMovieMotionHumanSeated.IHandhold | undefined =
    declared.handholds?.right;
  TestValidator.predicate(
    "a seat's declared footrests are of any kind, and a side it names nothing for rests on none",
    near(declared.footrests!.left!, P(1.6, 0.5, 1.8)) &&
      declared.footrests!.right === undefined &&
      declared.footrestPoints?.left === "floor" &&
      declared.footrestPoints.right === undefined,
  );
  const ids: string[] = cabin.affordances!.map(
    (affordance): string => affordance.id,
  );
  function misnamed(
    field: "footrests" | "handholds",
  ): IAutoMovieMotionHumanObject.IModel {
    return {
      affordances: cabin.affordances!.map((affordance) =>
        affordance.id === "seat"
          ? { ...affordance, [field]: { left: "missing" } }
          : affordance,
      ),
    };
  }
  TestValidator.predicate(
    "a seat that names an id the object lacks is refused, listing its ids",
    (["footrests", "handholds"] as const).every((field): boolean => {
      try {
        AutoMovieMotionHumanObject.prepareSeat(misnamed(field))(placedCabin);
        return false;
      } catch (error) {
        return (
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === field &&
          error.value === "missing" &&
          error.feasible?.kind === "alternatives" &&
          error.feasible.values.join() === ids.join()
        );
      }
    }),
  );
  TestValidator.predicate(
    "a seat's declared hand hold is the affordance's world frame and width",
    rim !== undefined &&
      near(rim.position, P(1.5, 0.7, 2.2)) &&
      near(turn(rim.rotation, P(0, 1, 0)), P(0, 0, 1)) &&
      near(turn(rim.rotation, P(1, 0, 0)), P(0, 1, 0)) &&
      rim.aperture === 0.03 &&
      declared.handholds?.left === undefined &&
      declared.handholdPoints?.right === "rim" &&
      AutoMovieMotionHumanObject.prepareSeat(cabin)(placedCabin)
        .handholdPoints === undefined,
  );

  // 6. Refusals.
  const two: IAutoMovieMotionHumanObject.IModel = {
    affordances: [
      testAffordance("a", "seat", P(0, 0.45, 0)),
      testAffordance("b", "seat", P(0.5, 0.45, 0)),
    ],
  };
  TestValidator.predicate(
    "seats refused",
    refused(
      () => AutoMovieMotionHumanObject.prepareSeat(two)(origin),
      ["a", "b"],
    ) &&
      refused(
        () => AutoMovieMotionHumanObject.prepareSeat(two, "c")(origin),
        ["a", "b"],
      ) &&
      refused(
        () =>
          AutoMovieMotionHumanObject.prepareSeat({ affordances: [] })(origin),
        [],
      ) &&
      AutoMovieMotionHumanObject.prepareSeat(two, "b")(origin).at.x === 0.5,
  );
}

/** A vector turned. */
function turn(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

/** Whether two points agree within the placement bound. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= PLACE &&
    Math.abs(a.y - b.y) <= PLACE &&
    Math.abs(a.z - b.z) <= PLACE
  );
}

/** Whether a task refuses the seat offering the given ones. */
function refused(task: () => unknown, seats: string[]): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === "seat" &&
      error.feasible?.kind === "alternatives" &&
      error.feasible.values.join() === seats.join()
    );
  }
}
