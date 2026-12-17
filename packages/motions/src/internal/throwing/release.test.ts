import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRelease,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionHumanPosture } from "../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { release } from "./release";

/** The tolerance of a composed second, metres or metres per second. */
const ROUNDING: number = 1e-9;

/** The grip holds 0.15 s, then opens over another 0.15 s. */
const OPEN: number = 0.15;

/** A launcher's speed along the loosed prop's line, metres per second. */
const SPEED: number = 50;

describe("throwing release", (): void => {
  let fixture: IHeldProp;
  beforeAll(async (): Promise<void> => {
    fixture = await heldProp();
  });

  test("refuses the requested empty left hand", async (): Promise<void> => {
    await empty({ hand: "left" }, "left");
  });

  test("refuses the default empty right hand", async (): Promise<void> => {
    await empty({}, "right");
  });

  test("launches the held prop from the still hand at rest when it opens", (): void => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(release(fixture.held({ hand: "right" })));
    assert.ok(Math.abs(plan.end - 2 * OPEN) <= ROUNDING);
    assert.equal(plan.launches.length, 1);
    const [launch] = plan.launches;
    assert.equal(launch!.prop, fixture.prop.subject);
    assert.ok(Math.abs(launch!.time - OPEN) <= ROUNDING);
    assert.ok(AutoMovieCoreVector3.distance(launch!.point, fixture.origin) <= ROUNDING);
    assert.ok(AutoMovieCoreVector3.length(launch!.velocity) <= ROUNDING);
  });

  test("looses the held launcher's prop along its own line at the launcher's speed", (): void => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(release(fixture.held({
      hand: "right",
      launch: { prop: fixture.prop.subject, from: "nock", to: "tip", speed: SPEED },
    })));
    // The held prop's frame is unturned in the world, so its nock-to-tip line runs along +Z.
    assert.deepEqual(plan.launches.map(({ prop }: IAutoMovieMotionPropLaunch): string => prop), [fixture.prop.subject]);
    loosed(plan.launches[0]!, fixture.origin);
  });

  test("launches the held prop and looses a separate prop from the same opening", (): void => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(release(fixture.held({
      hand: "right",
      launch: { prop: fixture.arrow.subject, from: "nock", to: "tip", speed: SPEED },
    })));
    assert.deepEqual(
      plan.launches.map(({ prop }: IAutoMovieMotionPropLaunch): string => prop),
      [fixture.prop.subject, fixture.arrow.subject],
    );
    const [held, arrow] = plan.launches;
    assert.ok(Math.abs(held!.time - OPEN) <= ROUNDING);
    assert.ok(AutoMovieCoreVector3.length(held!.velocity) <= ROUNDING);
    loosed(arrow!, fixture.arrow.frame.position);
  });

  test("keeps the entered hold up to the opening when the held prop cannot be sampled", (): void => {
    const refused: ReturnType<typeof release> = release(fixture.held({ hand: "right", prop: "absent" }));
    assert.equal(refused.success, false);
    assert.equal(refused.errors.length, 1);
    assert.ok(refused.value !== null);
    assert.ok(Math.abs(refused.value.end - OPEN) <= ROUNDING);
    assert.equal(refused.value.launches.length, 0);
  });

  /** A loosed launch at the opening from `point`, moving at the launcher's speed along +Z. */
  function loosed(launch: IAutoMovieMotionPropLaunch, point: IAutoMovieVector3): void {
    assert.ok(Math.abs(launch.time - OPEN) <= ROUNDING);
    assert.ok(AutoMovieCoreVector3.distance(launch.point, point) <= ROUNDING);
    assert.ok(AutoMovieCoreVector3.distance(launch.velocity, { x: 0, y: 0, z: SPEED }) <= ROUNDING);
  }

  async function empty(
    params: IAutoMovieMotionHumanRelease.IParams,
    expected: AutoMovieHumanSide,
  ): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams> =
      motionActionContext(body, params, { offset: 2 });
    const result: ReturnType<typeof release> = release(context);
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]?.kind, "affordance");
    assert.equal(result.errors[0]?.axis, "hand");
    assert.equal(result.errors[0]?.value, expected);
    assert.equal(result.errors[0]?.location?.filmTime, context.offset);
  }
});

/** The average man holding a small prop in his right hand, the forearm raised before the chest. */
interface IHeldProp {
  /** The held prop, its line running from `nock` to `tip` along its local +Z. */
  prop: IAutoMovieMotionHumanProp;

  /** A still prop beside the body with the same line. */
  arrow: IAutoMovieMotionHumanProp;

  /** The held prop's origin at entry, world metres. */
  origin: IAutoMovieVector3;

  /** A release context entering with the prop in the right hand. */
  held(params: IAutoMovieMotionHumanRelease.IParams): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams>;
}

/**
 * Build the held prop: the right upper arm flexed 35 and abducted 22 degrees
 * and the elbow 75, the prop carried a few centimetres off the wrist, unturned
 * in the world at entry.
 */
async function heldProp(): Promise<IHeldProp> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: { ...rest.joints, rightUpperArm: [35, 22, 0], rightLowerArm: [75, 0, 0] },
  };
  const hand: IAutoMovieResolvedBone = body.poseResolution
    .prepareBones(["rightHand"])
    .map(AutoMovieMotionHumanPosture.prepareDisplay(body)(posture))[AutoMovieCoreBoneIndex.rightHand]!;
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.025, y: -0.01, z: 0.015 },
    rotation: AutoMovieCoreQuaternion.inverse(hand.worldRotation),
  };
  const origin: IAutoMovieVector3 = AutoMovieCoreRigidTransform.prepareCompose({
    position: hand.worldPosition,
    rotation: hand.worldRotation,
  })(carried).position;
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const line: IAutoMovieMotionHumanProp["points"] = {
    nock: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: -1 } },
    tip: { point: { x: 0, y: 0, z: 0.7 }, normal: { x: 0, y: 0, z: 1 } },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "heldProp",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    points: line,
    affordances: [],
  };
  const arrow: IAutoMovieMotionHumanProp = {
    subject: "arrow",
    frame: { position: { x: 0.4, y: 1.1, z: 0.3 }, rotation: identity },
    points: line,
    affordances: [],
  };
  return {
    prop,
    arrow,
    origin,
    held: (params: IAutoMovieMotionHumanRelease.IParams): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams> =>
      motionActionContext(body, params, {
        posture,
        props: [prop, arrow],
        holds: { right: prop.subject },
        carried: { right: carried },
      }),
  };
}
