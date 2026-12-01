import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomCylinder,
  IAutoMovieMotionContactFreedomPath,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { motionHumanContactFreedom } from "../../../../../packages/motions/src/compose/internal/motionHumanContactFreedom";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { humanContactFreedomResolved } from "../../../../../packages/motions/src/posture/internal/humanContactFreedomResolved";

/**
 * A path freedom (`IAutoMovieMotionContactFreedomPath`) resolves at a second
 * into the cylinder it is then, in closed form.
 *
 * On a run 0.6 m long along world +X through (0, 1, 0.5):
 *
 * 1. A contact 0.1 m along the run, held by a hand turned a quarter turn about +Y,
 *    resolves to a cylinder whose axis is the run's direction in the hand's
 *    frame, `conj(hand) X` = +Z, sliding 0.4 m back and 0.2 m ahead.
 * 2. A contact beyond the run's far end is held at that end: no slide ahead, the
 *    whole run behind.
 * 3. A run turned a quarter turn about +Z runs along +Y, and the slide is read
 *    along it.
 * 4. In a context, a path on a world frame resolves as the closed form does, and
 *    any other freedom, or none, passes through unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the axis, the slide, the clamp at the ends, the turned run and the context's pass-through.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves path freedoms through the reader and through the context helper the commands call.
 * @evidence contracts/development/testing.md#independent-expectations The slide is the contact's projection on the run against its half-length; a quarter turn about +Y takes +Z to +X, so its inverse takes +X to +Z.
 */
export async function test_motions_authoring_freedom_path(): Promise<void> {
  const path: IAutoMovieMotionContactFreedomPath = {
    type: "path",
    along: {
      type: "world",
      transform: { position: { x: 0, y: 1, z: 0.5 }, rotation: IDENTITY },
    },
    length: 0.6,
  };
  const run: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0.5 },
    rotation: IDENTITY,
  };
  const quarter: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    90,
  );

  // 1. A contact on the run.
  const on: IAutoMovieMotionContactFreedomCylinder =
    humanContactFreedomResolved(
      path,
      run,
      { x: 0.1, y: 1.02, z: 0.5 },
      quarter,
    );
  TestValidator.predicate(
    "a contact on the run rolls about the run and slides to its ends",
    vclose(on.axis, { x: 0, y: 0, z: 1 }, 1e-9) &&
      nclose(on.slide!.back, 0.4, 1e-12) &&
      nclose(on.slide!.ahead, 0.2, 1e-12),
  );

  // 2. Beyond the far end.
  const beyond: IAutoMovieMotionContactFreedomCylinder =
    humanContactFreedomResolved(path, run, { x: 0.5, y: 1, z: 0.5 }, IDENTITY);
  TestValidator.predicate(
    "a contact beyond the end is held at it",
    nclose(beyond.slide!.back, 0.6, 1e-12) &&
      nclose(beyond.slide!.ahead, 0, 1e-12),
  );

  // 3. A turned run.
  const upright: IAutoMovieMotionContactFreedomCylinder =
    humanContactFreedomResolved(
      path,
      {
        position: run.position,
        rotation: AutoMovieEngineQuaternion.fromAxisAngle(
          { x: 0, y: 0, z: 1 },
          90,
        ),
      },
      { x: 0, y: 0.9, z: 0.5 },
      IDENTITY,
    );
  TestValidator.predicate(
    "a run turned upright slides along +Y",
    vclose(upright.axis, { x: 0, y: 1, z: 0 }, 1e-9) &&
      nclose(upright.slide!.back, 0.2, 1e-12) &&
      nclose(upright.slide!.ahead, 0.4, 1e-12),
  );

  // 4. Through a context.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const live: IAutoMovieMotionContactFreedom | undefined =
    motionHumanContactFreedom(
      context,
      path,
      0.3,
      { x: 0.1, y: 1.02, z: 0.5 },
      quarter,
    );
  const slab: IAutoMovieMotionContactFreedom = {
    type: "slab",
    normal: { x: 0, y: 1, z: 0 },
  };
  TestValidator.predicate(
    "the context resolves a path and passes any other freedom through",
    JSON.stringify(live) === JSON.stringify(on) &&
      motionHumanContactFreedom(context, slab, 0.3, run.position, IDENTITY) ===
        slab &&
      motionHumanContactFreedom(
        context,
        undefined,
        0.3,
        run.position,
        IDENTITY,
      ) === undefined,
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
