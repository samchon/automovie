import type {
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionMeeting,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanHighFive } from "./prepareHumanHighFive";

describe("prepareHumanHighFive", () => {
  test("reaches the shared meeting frame at 'meet', holds through 'rebound', and opens stand/touch/walk cuts", async () => {
    const body = await humanFixtureBody("m-average");
    const meeting: IAutoMovieMotionMeeting = {
      kind: "fistBump",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: {
        initiator: { x: -0.15, y: 1.25, z: 0.32 },
        responder: { x: -0.15, y: 1.25, z: 0.32 },
      },
      normals: {
        initiator: { x: 0, y: 0, z: 1 },
        responder: { x: 0, y: 0, z: -1 },
      },
      instants: { ready: 0, stroke: 0.55, relax: 0.67 },
      roles: [
        { name: "initiator", subject: "ann" },
        { name: "responder", subject: "bob" },
      ],
      solid: true,
    };

    const prepared: IAutoMovieMotionHumanPrepared = prepareHumanHighFive(
      motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
        body,
        { partner: "bob", kind: "fist", hand: "right" },
        { subject: "ann", meeting: () => meeting },
      ),
    );

    assert.equal(prepared.decisive, "meet");
    const meetTime = prepared.events.find((e) => e.name === "meet")?.time;
    const reboundTime = prepared.events.find((e) => e.name === "rebound")?.time;
    assert.ok(meetTime !== undefined && reboundTime !== undefined);
    assert.ok(Math.abs(meetTime - 0.55) <= 1e-12);
    assert.ok(Math.abs(reboundTime - 0.67) <= 1e-12);
    assert.ok(prepared.end > reboundTime);
    assert.ok(prepared.interrupts?.stand !== undefined);
    assert.ok(prepared.interrupts?.touch !== undefined);
    assert.ok(prepared.interrupts?.walk !== undefined);

    assert.throws(
      () =>
        prepareHumanHighFive(
          motionActionContext<IAutoMovieMotionHumanHighFive.IParams>(
            body,
            { partner: "bob", kind: "fist", hand: "right", at: { x: 0, y: 1.5, z: 3.5 } },
            { subject: "ann", meeting: () => meeting },
          ),
        ),
      AutoMovieMotionHumanRefusal,
    );
  });
});
