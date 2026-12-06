import type {
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanHighFive } from "./prepareHumanHighFive";

describe("prepareHumanHighFive", () => {
  test("reaches the shared meeting frame at 'meet', holds through 'rebound', and opens stand/touch/walk cuts", async () => {
    const body = await humanFixtureBody("m-average");
    const contactFrame = {
      position: { x: -0.15, y: 1.45, z: 0.32 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const shared: IAutoMovieMotionHumanMeeting.IShared = {
      kind: "highFive",
      time: 0.55,
      dwell: 0.12,
      frames: {
        initiator: contactFrame,
        responder: contactFrame,
      },
    } as unknown as IAutoMovieMotionHumanMeeting.IShared;

    const prepared: IAutoMovieMotionHumanPrepared = prepareHumanHighFive(
      motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
        body,
        { partner: "bob", kind: "fist", hand: "right" },
        { subject: "ann", meeting: () => shared },
      ),
    );

    assert.equal(prepared.decisive, "meet");
    const meetTime = prepared.events.find((e) => e.name === "meet")?.time;
    const reboundTime = prepared.events.find((e) => e.name === "rebound")?.time;
    assert.ok(meetTime !== undefined && reboundTime !== undefined);
    assert.ok(Math.abs(meetTime - 0.55) <= 1e-12);
    assert.ok(reboundTime > meetTime);
    assert.ok(prepared.end > reboundTime);
    assert.ok(prepared.interrupts?.stand !== undefined);
    assert.ok(prepared.interrupts?.touch !== undefined);
    assert.ok(prepared.interrupts?.walk !== undefined);

    assert.throws(
      () =>
        prepareHumanHighFive(
          motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
            body,
            { partner: "bob", at: { x: 0, y: 1.5, z: 3.5 } },
            { subject: "ann", meeting: () => shared },
          ),
        ),
      AutoMovieMotionHumanRefusal,
    );
  });
});
