import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingEvent, actingMeets } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanContact, AutoMovieMotionHumanReach } from "../../../../index";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanContact.test.ts", line: 12, column: 46,
};

describe("AutoMovieMotionHumanContact", () => {
  test("a palm brought to the nose touches it from the declared instant to the declared one, and neither before nor after", () => {
    const touching = (open: boolean, from: string, to: string): IMotionFeaturePromise => ({
      type: "contact", part: "rightHand", with: "a", open,
      during: { type: "at", instants: [{ type: "share", from: actingEvent(from), to: actingEvent(to), share: 0.5 }] },
    });
    assert.deepEqual(playHumanOperand({
      name: "contact-nose", location,
      phases: [{ name: "raise", length: 0.8 }, { name: "there", length: 0.6, event: true }, { name: "leave", length: 0.8, event: true }],
      declare: () => [
        AutoMovieMotionHumanReach.arm<string>({
          side: "right", back: "end",
          stages: [{
            type: "goal", start: "there", end: "leave",
            goal: { effector: { type: "hand", side: "right", surface: "palm" }, target: { type: "site", site: "nose" }, align: "contact" },
          }],
        }),
        AutoMovieMotionHumanContact.hold<string>({
          part: "rightHand", kind: "grip", start: "there", end: "leave",
          support: { kind: "person", subject: "a", type: "region", region: "nose" },
        }),
      ],
      promises: [
        touching(false, "start", "there"), touching(true, "there", "leave"), touching(false, "leave", "end"),
        actingMeets("palmRight", "nose", actingAt("there")),
      ],
    }, session), []);
  });
});
