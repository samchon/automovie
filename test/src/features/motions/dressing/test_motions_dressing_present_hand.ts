import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPresentHand,
  IAutoMovieMotionEvent,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { presentHand } from "../../../../../packages/motions/src/dressing/internal/presentHand";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A presented hand's palm reaches the place the body's own measure gives,
 * palm down and fingers forward, holds there and returns.
 *
 * On an m-average performer standing at the origin facing +Z, presenting for
 * 0.8 s:
 *
 * 1. At `ready` the left palm lies within 10 mm of 0.3 of the shoulder's half
 *    width left of the midline, the upper arm's length below the shoulder
 *    and the forearm and half the hand ahead of the root.
 * 2. Its outward normal points down within 15 degrees.
 * 3. It holds there until `relax`, `relax` falls 0.8 s after `ready`, and at
 *    the end the palm is back within 10 mm of where it entered.
 * 4. The right hand mirrors the place across the midline.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the place, the palm's attitude, the hold, the return and the mirror.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the displayed palm on the resolved posture.
 * @evidence contracts/development/testing.md#independent-expectations The place is computed by hand from the body's shoulder half width, shoulder height, upper arm, forearm and hand lengths and the root's place.
 */
export async function test_motions_dressing_present_hand(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const side of ["left", "right"] as const) {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPresentHand> =
      motionActionContext(body, { side, hold: 0.8 });
    const plan: IAutoMovieMotionHumanActionPlan = presentHand.plan(context);
    const ready: number = instant(plan, "ready");
    const relax: number = instant(plan, "relax");
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const expected: IAutoMovieVector3 = {
      x: root.x + (side === "left" ? 1 : -1) * 0.3 * m.shoulderHalfWidth,
      y: m.shoulderHeight - m.upperArm,
      z: root.z + m.forearm + m.hand / 2,
    };
    const atReady: IPalm = palm(body, plan, side, ready);
    TestValidator.predicate(
      `${side} palm at the place`,
      distance(atReady.point, expected) < 0.01,
    );
    TestValidator.predicate(
      `${side} palm down`,
      atReady.normal.y < -Math.cos((15 * Math.PI) / 180),
    );
    TestValidator.predicate(
      `${side} holds`,
      distance(palm(body, plan, side, (ready + relax) / 2).point, atReady.point) <
        0.01 && Math.abs(relax - ready - 0.8) < 1e-6,
    );
    TestValidator.predicate(
      `${side} returns`,
      distance(
        palm(body, plan, side, plan.duration).point,
        palm(body, plan, side, 0).point,
      ) < 0.01,
    );
  }
}

/*
 * A displayed palm: its point and outward normal, world.
 */
interface IPalm {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

/*
 * The palm of a hand on the plan's resolved posture at a second.
 */
function palm(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
  seconds: number,
): IPalm {
  const bones = poseBones(body, resolveHumanPosture(body, plan.posture(seconds)));
  const frame = HumanHand.frame(body, bones, side, "palm");
  return {
    point: frame.point,
    normal: AutoMovieEngineQuaternion.rotateVector(
      bones.get(`${side}Hand`)!.worldRotation,
      body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"].normal,
    ),
  };
}

/*
 * A plan event's second.
 */
function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}

/*
 * The distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
