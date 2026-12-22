import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingAt, actingBends, actingDuring, actingEvent, actingMeets, actingOrder, actingRests, actingShows,
} from "../../../../executable/cases/feature/actingCase";
import { AutoMovieMotionHumanDialogueState as DialogueState } from "../../../../index";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/state/AutoMovieMotionHumanDialogueState.test.ts",
  line: 14,
  column: 46,
};
const { ROLES } = DialogueState;

describe("AutoMovieMotionHumanDialogueState", () => {
  test("listens, thinks with a finger at the chin and speaks with it down again, the feet where they were", () => {
    for (const body of ["m-average", "f-small"] as const) {
      const { clock, operations } = DialogueState.over({
        turns: [
          { ...ROLES.listening, name: "listen", approach: 0.4, hold: 2 },
          { ...ROLES.thinking, name: "think", approach: 0.5, hold: 1.5 },
          { ...ROLES.speaking, name: "answer", approach: 0.5, hold: 2 },
        ],
        retract: 0.5,
      });
      assert.deepEqual(playHumanOperand({
        name: `dialogue-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => operations,
        promises: [
          actingOrder("listen", "listenLeave", "think", "thinkLeave", "answer", "answerLeave"),
          { type: "last", from: actingEvent("listenLeave"), to: actingEvent("think"), minimum: 0.5 - 1e-6, maximum: 0.5 + 1e-6 },
          actingMeets("indexPadRight", "chin", actingDuring("think", "thinkLeave")),
          // Speaking lets the finger go: the palm is out before the body.
          {
            type: "apart", a: { type: "region", region: "indexPadRight" }, b: { type: "region", region: "chin" },
            during: actingAt("answer"), minimum: 0.2,
          },
          actingBends("head", "twist", "think", 10), actingBends("head", "twist", "answer", 0),
          actingShows("browOuterUpLeft", "listen", 0.1), actingRests("browOuterUpLeft", "think"),
          actingShows("mouthPucker", "think", 0.1), actingRests("mouthPucker", "end"),
          ...(["soleLeft", "soleRight"] as const).map((region) => ({
            type: "travel" as const, point: { type: "region" as const, region },
            from: actingEvent("start"), to: actingEvent("answer"), maximum: 0.002,
          })),
        ],
      }, session), [], body);
    }
  });

  test("a hand sent past the arm in a turn is refused on its target", () => {
    const { clock, operations } = DialogueState.over({
      turns: [{
        name: "offer", approach: 0.5, hold: 1,
        hands: [{ side: "right", at: { ahead: 6, fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 } } }],
      }],
      retract: 0.5,
    });
    assert.deepEqual(playHumanOperand({
      name: "dialogue-past-the-arm", location, phases: clock, declare: () => operations,
      promises: [{ type: "refuse", axis: "target" }],
    }, session), []);
  });
});
