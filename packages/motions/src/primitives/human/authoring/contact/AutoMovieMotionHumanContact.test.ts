import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingEvent, actingMeets } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanContact, AutoMovieMotionHumanReach } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";

const session = motionSession.file();
const location = here();

describe("AutoMovieMotionHumanContact", () => {
  test("an index tip brought to the nose touches it from the declared instant to the declared one, and neither before nor after, for people of unlike limbs", () => {
    const touching = (open: boolean, from: string, to: string): IMotionFeaturePromise => ({
      type: "contact", part: "rightHand", with: "a", open,
      during: { type: "at", instants: [{ type: "share", from: actingEvent(from), to: actingEvent(to), share: 0.5 }] },
    });
    assert.deepEqual(UNLIKE_PEOPLE.map((body) => playHumanOperand({
      name: `contact-nose-${body}`, location,
      performers: [{ subject: "a", body }],
      phases: [{ name: "raise", length: 0.8 }, { name: "there", length: 0.6, event: true }, { name: "leave", length: 0.8, event: true }],
      declare: () => [
        AutoMovieMotionHumanReach.arm<string>({
          side: "right", back: "end", shape: "point",
          stages: [{
            type: "goal", start: "there", end: "leave",
            goal: { effector: { type: "hand", side: "right", surface: "indexTip" }, target: { type: "site", site: "nose" }, align: "contact" },
          }],
        }),
        AutoMovieMotionHumanContact.hold<string>({
          part: "rightHand", kind: "grip", start: "there", end: "leave",
          support: { kind: "person", subject: "a", type: "region", region: "nose" },
        }),
      ],
      promises: [
        touching(false, "start", "there"), touching(true, "there", "leave"), touching(false, "leave", "end"),
        actingMeets("indexTipRight", "nose", actingAt("there")),
      ],
    }, session)), UNLIKE_PEOPLE.map(() => []));
  });
});
