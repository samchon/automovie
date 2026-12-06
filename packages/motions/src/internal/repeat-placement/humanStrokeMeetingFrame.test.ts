import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanRepeatMeeting,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeMeetingFrame } from "./humanStrokeMeetingFrame";

describe("humanStrokeMeetingFrame", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns the acting performer's contact frame and refuses performers absent from the meeting roles", async () => {
    const body = await humanFixtureBody("m-average");
    const roleFrame = { position: { x: 0.12, y: 1.04, z: 0.32 }, rotation: identity };
    const shared: IAutoMovieMotionHumanMeeting.IShared = {
      meeting: {
        kind: "handshake",
        frame: { origin: { x: 0, y: 0, z: 0.3 }, yaw: 0 },
        contacts: { first: { x: 0.12, y: 1.04, z: 0.02 } },
        instants: { start: 0, ready: 0.2, stroke: 0.5, relax: 1.2, end: 1.5 },
        roles: [
          { name: "first", subject: "a" },
          { name: "second", subject: "b" },
        ],
        solid: true,
      },
      frames: { first: roleFrame },
      time: 0.5,
    };
    const stroke: IAutoMovieMotionHumanRepeatMeeting = {
      type: "meeting",
      meeting: shared,
      amplitude: 0.08,
    };

    const participantCtx = motionActionContext(body, {}, { subject: "a" });
    assert.equal(humanStrokeMeetingFrame(participantCtx, stroke), roleFrame);

    const bystanderCtx = motionActionContext(body, {}, { subject: "c" });
    assert.throws(
      () => humanStrokeMeetingFrame(bystanderCtx, stroke),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "participant" &&
        err.axis === "stroke.meeting",
    );
  });
});
