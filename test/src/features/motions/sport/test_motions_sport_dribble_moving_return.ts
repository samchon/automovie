import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieProjectile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanThrowCatch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A right-hand dribble over a stock walk pushes the held basketball down,
 * bounces it once off the floor and regathers it farther along the walk.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the walk, hand, floor bounce and regained hold.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the shipped walk and dribble over one stored body and consumes the dribble's recorded launch and hold.
 * @evidence contracts/development/testing.md#independent-expectations Uses the displayed wrist and fixed grip to locate the ball, then solves when the sphere first touches the ground and replays the rebound with the stock ball material.
 */
export async function test_motions_sport_dribble_moving_return(): Promise<void> {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const body = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeSphericalBall.create({ kind: "basketball" });
  const ball = AutoMovieMotionHumanObject.prop("ball", model, {
    at: zero,
    yaw: 0,
  });
  const shape = ball.shapes?.[0];
  assert.ok(shape?.kind === "sphere");
  const material = ball.body!;
  const palm = body.surfaces.sockets.gripRight;
  const offset: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(
        palm.point,
        AutoMovieEngineVector3.scale(palm.normal, shape.radius),
      ),
      shape.transform.position,
    ),
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const walk: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanGait.walk.plan(
      motionActionContext(body, { to: { x: 0, y: 0, z: 1.8 } }),
    );
  const plan = AutoMovieMotionHumanThrowCatch.dribble.plan({
    ...motionActionContext(
      body,
      { ball: ball.subject, hand: "right" as const, count: 1 },
      {
        posture: walk.posture(0),
        props: [ball],
        holds: { right: ball.subject },
        carried: { right: offset },
      },
    ),
    carrier: { name: "walk", posture: walk.posture, frame: walk.root },
  });

  const release = plan.events.find((event) => event.name === "release1")!;
  const held = plan.events.find((event) => event.name === "held")!;
  const off = release.share * plan.duration;
  const on = held.share * plan.duration;
  assert.equal(plan.launches?.length, 1);
  const launch = plan.launches![0]!;
  const before = plan.posture(off);
  const after = plan.posture(on);
  const atRelease = ballInHand(before);
  const atReturn = ballInHand(after);
  TestValidator.predicate(
    "the ball is released and held again by the right hand",
    launch.prop === ball.subject &&
      nclose(launch.seconds, off, 1e-12) &&
      vclose(launch.point, atRelease.position, 1e-8) &&
      launch.velocity.y < 0 &&
      plan.holds?.some(
        (hold) =>
          hold.prop === ball.subject &&
          hold.side === "right" &&
          nclose(hold.from, held.share, 1e-12),
      ) === true,
  );
  TestValidator.predicate(
    "the walk drives the trunk between the release and return",
    vclose(before.root, walk.posture(off).root, 1e-12) &&
      vclose(after.root, walk.posture(on).root, 1e-12) &&
      after.root.z > before.root.z,
  );

  const centreOffset = AutoMovieEngineQuaternion.rotateVector(
    atRelease.rotation,
    shape.transform.position,
  );
  const pushed: IAutoMovieProjectile = {
    origin: AutoMovieEngineVector3.add(launch.point, centreOffset),
    velocity: launch.velocity,
    gravity: AutoMovieEngineGravity.DOWN,
  };
  const projectile = AutoMovieEnginePhysicalProjectile;
  const span = on - off;
  const gravity = AutoMovieEngineGravity.STANDARD;
  const vy = pushed.velocity.y;
  const height = pushed.origin.y - shape.radius;
  const impact = (vy + Math.sqrt(vy * vy + 2 * gravity * height)) / gravity;
  assert.ok(height > 0 && impact > 0 && impact < span);
  const floor = AutoMovieEngineAir.projectileAt(pushed, impact).position;
  const rebound = projectile.continueFlight(
    pushed,
    { time: impact, point: { ...floor, y: 0 }, normal: up, collider: "floor" },
    {
      kind: "bounce",
      restitution: material.restitution!,
      friction: material.kineticFriction ?? material.friction ?? 0,
      ball: { radius: shape.radius, gyration: material.contact!.gyration! },
    },
  );
  assert.equal(rebound.kind, "flight");
  const returned = projectile.continuedAt(rebound, span).position;
  TestValidator.predicate(
    "the stock ball's physical rebound reaches the moving right hand",
    returned.y > shape.radius &&
      vclose(
        AutoMovieEngineVector3.subtract(returned, centreOffset),
        atReturn.position,
        1e-4,
      ),
  );

  function ballInHand(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform {
    const { bones } = motionActionContext.display(body, posture);
    const hand = bones.get("rightHand")!;
    return {
      position: AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          hand.worldRotation,
          offset.position,
        ),
      ),
      rotation: hand.worldRotation,
    };
  }
}
