import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { seatedTransitionsSit } from "./seatedTransitionsSit";

describe("seatedTransitionsSit", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seatHeight: number =
    body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius;
  const seatZ: number = body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1;

  test("plans a seated ending with declared stand, rise, and shift cut windows", () => {
    const plan: IAutoMovieMotionHumanPrepared = seatedTransitionsSit(
      motionActionContext(body, {
        seat: {
          at: { x: 0, y: seatHeight, z: seatZ },
          yaw: 0,
          depth: 0.45,
        },
      }),
    );
    assert.equal(plan.ends?.kind, "seated");
    assert.ok(plan.end > 0);
    assert.deepEqual(plan.interrupts.stand?.[0]?.window, { start: 0, end: "commit" });
    assert.equal(plan.interrupts.stand?.[0]?.blend, "deliberate");
    assert.deepEqual(plan.interrupts.rise?.[0]?.window, { start: "seatContact", end: 1 });
    assert.equal(plan.interrupts.rise?.[0]?.blend, "deliberate");
    assert.deepEqual(plan.interrupts.shift?.[0]?.window, { start: "seated", end: 1 });
    assert.ok(plan.events.some(({ name }) => name === "seatContact"));
    assert.ok(plan.contacts.some(({ part, end }) => part === "seat" && end === 1));
  });

  test("refuses a seat placed out of reach behind the standing feet", () => {
    assert.throws(
      () =>
        seatedTransitionsSit(
          motionActionContext(body, {
            seat: {
              at: { x: 0, y: seatHeight, z: seatZ - 4 },
              yaw: 0,
              depth: 0.45,
            },
          }),
        ),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal,
    );
  });
});
