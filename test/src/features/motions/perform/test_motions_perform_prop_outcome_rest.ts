import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { drag as humanPropOutcomeDrag } from "../../../../../packages/motions/src/internal/prop-flight/human-prop-outcome/drag";
import { prepareRest as humanPropOutcomePrepareRest } from "../../../../../packages/motions/src/internal/prop-flight/human-prop-outcome/prepareRest";

/**
 * `HumanPropOutcome.drag` reads the quadratic drag a prop's body declares with
 * its mass, and `prepareRest` binds the point reader at contact: a body
 * that embeds advances its depth along its velocity direction. Other bodies
 * return the contact point in the tested cases.
 *
 * Scenarios:
 *
 * 1. A ball declaring a 0.47 drag coefficient over 0.01 m² with its 0.4 kg flies
 *    with them; a body declaring none, or no body, flies without drag.
 * 2. An arrow embedding 5 cm, arriving at (1, 1, 0) at (3, 0, 4) m/s, rests at
 *    (1.03, 1, 0.04): its contact plus 0.05 / 5 of its velocity.
 * 3. At rest, it stays at the contact; a bouncing ball, or a prop with no body,
 *    rests at the contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names declared or missing drag, normalized embedding along velocity, and stationary or non-embedding contact origins.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `HumanPropOutcome.drag` and `rest` with typed props and explicit ground contact states. It compares the drag fields, checks the moving embedded position, and checks original point identity for each stationary or non-embedding case.
 * @evidence contracts/development/testing.md#independent-expectations Velocity (3, 0, 4) has norm 5 m/s. At depth 0.05 m it adds (0.03, 0, 0.04) to contact (1, 1, 0), checked within 1e-12 m. The declared drag values are coefficient 0.47, area 0.01 m², and mass 0.4 kg.
 */
export function test_motions_perform_prop_outcome_rest(): void {
  const frame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame,
    points: {},
    body: {
      mass: 0.4,
      centerOfMass: null,
      friction: 0.5,
      restitution: 0.6,
      drag: { coefficient: 0.47, area: 0.01 },
    },
    shapes: [
      {
        id: "ball",
        kind: "sphere",
        radius: 0.1,
        material: "rubber",
        transform: frame,
      },
    ],
  };
  const arrow: IAutoMovieMotionHumanProp = {
    subject: "arrow",
    frame,
    points: {},
    body: { mass: 0.02, centerOfMass: null, contact: { embed: 0.05 } },
  };
  const bare: IAutoMovieMotionHumanProp = {
    subject: "rock",
    frame,
    points: {},
  };

  // 1. Drag.
  TestValidator.equals("a declared drag", humanPropOutcomeDrag(ball), {
    coefficient: 0.47,
    area: 0.01,
    mass: 0.4,
  });
  TestValidator.predicate(
    "no declared drag",
    humanPropOutcomeDrag(arrow) === undefined &&
      humanPropOutcomeDrag(bare) === undefined,
  );

  const arrowRest = humanPropOutcomePrepareRest(arrow);
  const ballRest = humanPropOutcomePrepareRest(ball);
  const bareRest = humanPropOutcomePrepareRest(bare);

  // 2. Embedded.
  const contact: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
  function state(velocity: IAutoMovieVector3) {
    return {
      position: contact,
      velocity,
    };
  }
  const ground: IAutoMovieMotionHumanPropFlight.IStruck = { kind: "ground" };
  TestValidator.predicate(
    "an embedded arrow",
    near(arrowRest(ground, state({ x: 3, y: 0, z: 4 })), {
      x: 1.03,
      y: 1,
      z: 0.04,
    }),
  );

  // 3. At the contact.
  TestValidator.predicate(
    "resting at the contact",
    arrowRest(ground, state({ x: 0, y: 0, z: 0 })) ===
      contact &&
      ballRest(ground, state({ x: 3, y: 0, z: 4 })) ===
        contact &&
      bareRest(ground, state({ x: 3, y: 0, z: 4 })) ===
        contact,
  );
}

/**
 * How far a resting point may stand from its closed form, metres: a speed's
 * square root and a quotient of centimetre values, far above their rounding.
 */
const REST: number = 1e-12;

/** Whether two points agree within the rest bound. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return (
    Math.abs(a.x - b.x) <= REST &&
    Math.abs(a.y - b.y) <= REST &&
    Math.abs(a.z - b.z) <= REST
  );
}
