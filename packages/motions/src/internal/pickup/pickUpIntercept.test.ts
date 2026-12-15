import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPickUpMoving,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { testAffordance } from "../test/motions/testAffordance";
import { pickUpIntercept } from "./pickUpIntercept";

test("checks signed belt speed, closure horizon and midpoint attachment without solving the arm", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  function intercept(speed: number, closeAt: number, slip: number = 0): ReturnType<typeof pickUpIntercept> {
    function belt(t: number): IAutoMovieRigidTransform {
      return { ...origin, position: { x: speed * t, y: 0, z: 0 } };
    }
    const support: IAutoMovieMotionHumanProp = {
      subject: "belt", frame: origin, points: {}, motion: belt,
      affordances: [testAffordance("socket", "socket", origin.position)],
    };
    const part: IAutoMovieMotionHumanProp = {
      subject: "part", frame: origin, points: {},
      shapes: [{ kind: "sphere", id: "handle", material: "rubber", radius: 0.015, transform: origin }],
      mounted: { prop: "belt", point: "socket", offset: origin },
      motion: (t: number): IAutoMovieRigidTransform =>
        t === 4 ? { ...origin, position: { ...belt(t).position, z: slip } } : belt(t),
      affordances: [testAffordance("handle", "handle", origin.position, origin.rotation, {
        grip: "power", aperture: 0.03,
      })],
    };
    const params: IAutoMovieMotionHumanPickUpMoving = {
      prop: "part", handle: "handle", closeAt, hand: "right", lift: 0.025,
    };
    return pickUpIntercept(motionActionContext(body, params, {
      props: [support, part], offset: 3,
    }), closeAt);
  }
  for (const speed of [-0.25, 0.25]) {
    const result: ReturnType<typeof pickUpIntercept> = intercept(speed, 2);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.ok(nclose(result.value.velocity.x, speed));
    assert.ok(nclose(result.value.frame.position.x, 5 * speed));
  }
  for (const [speed, seconds, slip] of [[0, 2, 0], [0.251, 2, 0], [0.25, 0, 0], [0.25, 2.001, 0], [0.25, 2, 0.001]] as const) {
    const result: ReturnType<typeof pickUpIntercept> = intercept(speed, seconds, slip);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.axis, "closeAt");
  }
});
