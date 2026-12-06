import {
  AutoMovieEngineMotionAirborneTakeoff,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const { angle, identity, inverse, multiply, prepareAxisAngle } =
  AutoMovieEngineQuaternion;
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
/**
 * The remaining airborne shooting kernel reads signed whole turns by time and
 * accepts a full launch-frame quaternion.
 *
 * Scenarios:
 *
 * 1. Zero turns give a still attitude and zero momentum at an off-grid second
 *    in a delayed flight.
 * 2. A launch heading of 90 degrees makes one somersault turn about world -Z,
 *    reaching 45, 90 and 180 degrees in order and closing at touchdown.
 * 3. A custom frame tilted 37 degrees about +Z gives an oblique world axis with
 *    nonzero X and Y. A 90-degree frame also exercises the historical +Y case.
 * 4. Two twists advance 180 degrees at a quarter of the flight and close at
 *    touchdown. The second sample is checked after an out-of-order read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names delayed reads, launch heading, oblique custom axes, whole turns, and touchdown closure.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the engine's staged takeoff solver with typed isotropic inertia and different frame and turn requests. Observes its judged orientation and world momentum.
 * @evidence contracts/development/testing.md#independent-expectations Isotropic inertia of 2 gives a fixed axis and rate. One revolution in one second needs momentum of 4 pi along the world axis. Heading 90 rotates +X to -Z, and a Z rotation by 37 degrees sends +X to (cos(37 degrees), sin(37 degrees), 0). Two twists give a half turn at the quarter second.
 */
export function test_motions_perform_flight_turns(): void {
  const still = solve(0, 0.5, 0);
  const delayed = solve(0, 1, 0);
  TestValidator.predicate(
    "a delayed no-turn flight remains still",
    angle(still.flight.orientation(0.625), identity()) <= ROUNDING &&
      angle(delayed.flight.orientation(1.125), identity()) <= ROUNDING &&
      vclose(delayed.momentum, ZERO, ROUNDING),
  );

  const turnAboutY = prepareAxisAngle(Y);
  const heading: IAutoMovieQuaternion = turnAboutY(90);
  const headed = solve(1, 1, 0, heading);
  const turnAboutNegativeZ = prepareAxisAngle({ x: 0, y: 0, z: -1 });
  for (const [t, degrees] of [[1.5, 180], [1.125, 45], [1.25, 90]] as const)
    TestValidator.predicate(
      `the headed somersault has turned ${degrees} degrees about -Z`,
      angle(
        multiply(headed.flight.orientation(t), inverse(heading)),
        turnAboutNegativeZ(degrees),
      ) <= ROUNDING,
    );
  TestValidator.predicate(
    "the headed turn closes back onto its launch attitude",
    angle(headed.flight.orientation(2), heading) <= ROUNDING,
  );

  const turnAboutZ = prepareAxisAngle(Z);
  const radians: number = (37 * Math.PI) / 180;
  for (const [frame, axis] of [
    [37, { x: Math.cos(radians), y: Math.sin(radians), z: 0 }],
    [90, Y],
  ] as const) {
    const custom = solve(1, 1, 0, identity(), turnAboutZ(frame));
    TestValidator.predicate(
      `the ${frame}-degree frame determines direction and spin`,
      angle(custom.flight.orientation(1.25), prepareAxisAngle(axis)(90)) <=
        ROUNDING &&
        vclose(
          custom.momentum,
          {
            x: 4 * Math.PI * axis.x,
            y: 4 * Math.PI * axis.y,
            z: 4 * Math.PI * axis.z,
          },
          ROUNDING,
        ),
    );
  }

  const twisted = solve(0, 1, 2);
  TestValidator.predicate(
    "two twists make a half turn at the quarter second and close",
    angle(twisted.flight.orientation(2), identity()) <= ROUNDING &&
      angle(twisted.flight.orientation(1.25), turnAboutY(180)) <= ROUNDING &&
      angle(twisted.flight.orientation(1.125), heading) <= ROUNDING,
  );
}

const ROUNDING: number = 1e-6;

function solve(
  somersault: number,
  start: number,
  twist: number,
  q0: IAutoMovieQuaternion = identity(),
  frame?: IAutoMovieQuaternion,
): AutoMovieEngineMotionAirborneTakeoff.ISolution {
  const inertia: IAutoMovieIntegrateAirborneRotation.IInstant["inertia"] = {
    moments: { x: 2, y: 2, z: 2 },
    rotation: identity(),
  };
  const result: AutoMovieEngineMotionAirborneTakeoff.ISolution =
    AutoMovieEngineMotionAirborneTakeoff.prepareSolve({
      history: () => ({ inertia, relative: ZERO }),
      q0,
      frame,
      start,
      end: start + 1,
      somersault,
      twist,
      tolerance: 1e-8,
    });
  TestValidator.predicate("the requested turn is admitted", result.met);
  return result;
}
