import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { catchObject } from "../../../../../packages/motions/src/throwing/internal/catchObject";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/** When the ball meets the hands, seconds into the catch. */
const CONTACT: number = 0.6;

/** The catcher's walking speed along its heading, +Z, metres per second. */
const WALK: number = 1;

/** The ball's velocity as it arrives: toward the catcher and falling. */
const SPEED: IAutoMovieVector3 = { x: 0, y: -1, z: -5 };

/**
 * A catch made over a walking carrier gives with the ball on the walking body,
 * not at rest in the world.
 *
 * Scenarios:
 *
 * 1. A two-hand catch over a carrier that walks forward at 1 m/s meets a ball
 *    arriving at 5 m/s before the chest. From the contact through `secured` the
 *    ball keeps its offset from the carrier's root but for the give, so at
 *    `secured` it lies `GIVE` along its arrival from where it was met, on the
 *    walking root; given at rest in the world it would lie 0.15 m nearer, the
 *    walker closing on its own ball.
 * 2. The same catch over a carrier that also turns at 30 degrees per second keeps
 *    the ball in the carrier's heading frame: at `secured` it lies the give,
 *    turned into that frame at the contact, from where it was met, turned with
 *    the walker rather than left behind on its old heading.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the walking carrier, the contact, the give and the instant the ball is secured.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the catch law over a carrier with a given interception and reads the law's own ball path against the carrier's root.
 * @evidence contracts/development/testing.md#independent-expectations The expected place is the contact offset from the carrier's root plus the law's give along the arrival direction; the carrier walks a fixed speed, so a world-fixed give misses it by that speed times the give's duration.
 */
export async function test_motions_throwing_catch_walking_give(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  secure(body, 0);
  secure(body, TURN);
}

/** The turning carrier's heading rate, degrees per second. */
const TURN: number = 30;

/**
 * Plan the catch over a carrier walking at `WALK` and turning at `turn`, the
 * ball met before its chest, and check the give in the carrier's heading
 * frame.
 */
function secure(body: IAutoMovieMotionHumanBody, turn: number): void {
  function walked(seconds: number): IAutoMovieMotionHumanPosture {
    return stand.posture(
      body,
      { x: 0, y: 0, z: WALK * seconds },
      turn * seconds,
    );
  }
  function yawed(seconds: number): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      turn * seconds,
    );
  }
  const meet: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: 0, y: 0, z: WALK * CONTACT },
    AutoMovieEngineQuaternion.rotateVector(yawed(CONTACT), {
      x: 0,
      y: body.measure.chestHeight,
      z: body.measure.forearm + body.measure.hand,
    }),
  );
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "basketball",
  });
  const ball = AutoMovieMotionHumanObject.prop("ball", model, {
    at: AutoMovieEngineVector3.subtract(meet, SPEED),
    yaw: 0,
  });
  const params: IAutoMovieMotionHumanCatchObject.IParams = {
    partner: "pass",
    ball: "ball",
    hands: "two",
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams> =
    {
      ...motionActionContext(body, params, {
        subject: "catcher",
        props: [ball],
        posture: walked(0),
      }),
      carrier: {
        name: "walk",
        posture: (seconds: number): IAutoMovieMotionHumanPosture =>
          walked(seconds),
      },
    };
  const plan = catchObject.plan(context, {
    contact: CONTACT,
    speed: SPEED,
    before: (seconds: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        meet,
        AutoMovieEngineVector3.scale(SPEED, seconds - CONTACT),
      ),
  });

  const secured: number =
    plan.duration *
    plan.events.find(({ name }): boolean => name === "secured")!.share;
  // The ball in the carrier's heading frame: from its root, turned back by
  // its heading.
  function onBody(seconds: number): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(yawed(seconds)),
      AutoMovieEngineVector3.subtract(
        plan.object(seconds),
        walked(seconds).root,
      ),
    );
  }
  TestValidator.predicate(
    `the ball is met where it arrives (turning ${turn} deg/s)`,
    vclose(plan.object(CONTACT), meet, 1e-9),
  );
  TestValidator.predicate(
    `the give comes to rest on the walking body (turning ${turn} deg/s)`,
    vclose(
      onBody(secured),
      AutoMovieEngineVector3.add(
        onBody(CONTACT),
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(yawed(CONTACT)),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.normalize(SPEED),
            catchObject.GIVE,
          ),
        ),
      ),
      1e-9,
    ),
  );
}
