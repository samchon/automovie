import assert from "node:assert/strict";
import { test } from "vitest";

import { movementModel } from "../../../../internal/test/motions/entity/playMovement";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { HORSE } from "../../../../internal/test/motions/leggedSubject";
import { movementRig } from "../../../../internal/test/motions/movementRig";
import { placedRig } from "../../../../internal/test/motions/placedRig";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMeeting } from "./AutoMovieMotionHumanMeeting";

test("cue reaches the cued entity's track once, at its instant", () => {
  const compiler = motionSession();
  const source = movementModel(movementRig.on("sender", {}));
  const registered = compiler.replace([source.declaration, HORSE.declaration]);
  if (!registered.success) assert.fail(JSON.stringify(registered.errors));
  const location = {
    file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.cue.test.ts", line: 20, column: 17,
  };
  const track = AutoMovieMotionHumanChain.subject("a").play({
    id: "aid", location, name: "legAid",
    law: {
      type: "human", base: { type: "entered", props: {} }, timing: { type: "input" },
      parts: [{ type: "input", name: "signal", operation: "cue", over: ["base"] }],
      policy: { decisive: "aid" },
    },
    binding: {
      timing: { phases: [{ name: "sit", length: 0.6 }, { name: "aid", length: 0.5, event: true }] },
      operands: { signal: AutoMovieMotionHumanMeeting.cue({ entity: "horse", name: "legAid", time: "aid" }) },
    },
  });
  const played = compiler.motion.author.prepare({
    type: "performance", id: "legAid", location,
    performers: [
      { id: track.subject, location, actions: track.actions,
        source: { type: "spawn", subject: source.reference, frame: movementRig.ORIGIN } },
      placedRig(location, "horse", HORSE, 2, {
        position: { x: 2, y: 0, z: 0 }, rotation: movementRig.ORIGIN.rotation,
      }),
    ],
  });
  if (!played.success) assert.fail(JSON.stringify(played.errors));
  const reader = played.value;
  const action = reader.actions.find((item) => item.performer === "a" && item.action === "aid");
  const given = action?.events.find((event) => event.name === "aid");
  assert.equal(given?.filmSecond, 0.6);
  for (const filmSecond of [0.6, 0, 0.6]) {
    const frame = reader.read({ filmSecond });
    if (!frame.success) assert.fail(JSON.stringify(frame.errors));
    const heard = reader.cues.filter(({ track }) => track === "horse");
    assert.deepEqual(heard.map(({ event, filmSecond }) => [event, filmSecond]), [["legAid", 0.6]]);
  }
});
