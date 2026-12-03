import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceSite,
  prepareHumanPropSites,
} from "../../../../../packages/motions/src/perform/internal/HumanPerformanceSite";
import { drivenDoorState } from "../../internal/fixtures/drivenDoorState";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { preparedCurve } from "../../internal/prepared/preparedCurve";

/**
 * How far a site may stand from its closed form: a quarter turn of a metre, far
 * above its rounding.
 */
const SITE: number = 1e-12;

/** A point. */
function P(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** A quarter turn about `+Z`, taking `+Y` to `-X`. */
const ROLL: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};

/**
 * A prepared site reader places a prop's named point in the world at a second:
 * where the prop itself places a part it moves, else the prop's displayed frame
 * composed with the point's frame on the posed or resting prop.
 *
 * Scenarios:
 *
 * 1. A crate turned 90 degrees about `+Y` at the origin has a tag at (1, 0, 0)
 *    rolled a quarter about `+Z`. The site is at (0, 0, -1). Applying the tag's
 *    local roll and then the crate's yaw takes `+Y` to `+Z`.
 * 2. A cart whose contacts the cart itself places reads the placed point and its
 *    turn.
 * 3. A door whose hinge an action drives to 10 degrees by 2 s has its handle at
 *    (10, 1, 0): the posed point, not the rest one.
 * 4. An unknown prop is refused on `support`, an unknown point on `point`.
 * 5. A staged prop frame places the ordinary named point on that frame. A point
 *    the prop explicitly positions in world space keeps its own frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names rigid frame composition, an object's explicit moving point, an articulated point, unknown site refusals, and a caller-supplied frame.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the prepared site readers on crate, cart and door fixtures with authored rotations, points and drive. It compares keys of the actual world transforms and checks distinct typed refusal axes.
 * @evidence contracts/development/testing.md#independent-expectations A +Y quarter turn sends crate-local +X to world -Z. The tag's local +Z roll sends +Y to -X, which crate yaw sends to +Z. The cart callback yields (6, 0.3, 0) at 1 s. The override at (4, 2, 0.5) adds one metre in X for the crate tag.
 */
export async function test_motions_perform_site(): Promise<void> {
  const crate: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "crate",
    { affordances: [testAffordance("tag", "handle", P(1, 0, 0), ROLL)] },
    { type: "floor", at: P(0, 0, 0), yaw: 90 },
  );
  const cart: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cart",
    { affordances: [testAffordance("pedal", "pedal", P(0, 0.3, 0))] },
    { type: "floor", at: P(5, 0, 0), yaw: 0 },
    undefined,
    () => (seconds: number) => ({
      translation: P(5 + seconds, 0.3, 0),
      rotation: ROLL,
      scale: P(1, 1, 1),
    }),
  );
  const { state } = await standingPerformanceState([crate, cart]);

  // 1. A turned point on a turned prop.
  const tag: IAutoMovieRigidTransform =
    prepareHumanPerformanceSite(state, "crate", "tag")(0.5);
  TestValidator.predicate(
    "the prop's frame then the point's",
    near(tag.position, P(0, 0, -1)) &&
      near(turn(tag.rotation, P(0, 1, 0)), P(0, 0, 1)),
  );

  // 2. A placed part.
  const pedal: IAutoMovieRigidTransform =
    prepareHumanPerformanceSite(state, "cart", "pedal")(1);
  TestValidator.predicate(
    "a part the prop places",
    near(pedal.position, P(6, 0.3, 0)) &&
      near(turn(pedal.rotation, P(0, 1, 0)), P(-1, 0, 0)),
  );

  // 3. A posed point.
  const { self } = await drivenDoorState([
    {
      start: 1,
      end: 3,
      duration: 2,
      drives: [
        {
          prop: "door",
          articulation: "hinge",
          travel: preparedCurve.line(2, [0], [20]),
        },
      ],
    },
  ]);
  TestValidator.predicate(
    "a posed point",
    near(
      prepareHumanPerformanceSite(self, "door", "pull")(2).position,
      P(10, 1, 0),
    ),
  );

  // 4. Refusals.
  TestValidator.predicate(
    "unknown props and points",
    refused(
      () => prepareHumanPerformanceSite(state, "ghost", "tag")(0),
      "support",
    ) &&
      refused(
        () => prepareHumanPerformanceSite(state, "crate", "lid")(0),
        "point",
      ),
  );

  // 5. A named point shares the displayed prop frame of its caller.
  function onBase(seconds: number): IAutoMovieRigidTransform {
    return {
      position: P(4, 2, seconds),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const [crateState, cartState] = state.props;
  const carried: IAutoMovieRigidTransform =
    prepareHumanPropSites(crateState!, onBase)("tag")(0.5);
  TestValidator.predicate(
    "the caller's frame carries a resting point and a world point stays placed",
    near(carried.position, P(5, 2, 0.5)) &&
      near(turn(carried.rotation, P(0, 1, 0)), P(-1, 0, 0)) &&
      near(
        prepareHumanPropSites(cartState!, onBase)("pedal")(1).position,
        pedal.position,
      ),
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

/** Whether two points agree within the site bound. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= SITE &&
    Math.abs(a.y - b.y) <= SITE &&
    Math.abs(a.z - b.z) <= SITE
  );
}

/** Whether a task refuses on the axis. */
function refused(task: () => unknown, axis: string): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.axis === axis &&
      error.kind === "affordance"
    );
  }
}
