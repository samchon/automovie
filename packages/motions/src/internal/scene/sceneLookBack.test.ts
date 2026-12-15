import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPlaying, IAutoMovieMotionTarget } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { sceneLookBack } from "./sceneLookBack";

const TARGET: IAutoMovieMotionTarget = {
  kind: "point",
  at: { x: 0, y: 1.5, z: -2 },
  frame: "world",
};

describe("sceneLookBack", () => {
  test("emits a planted look synced to trigger with default recruit 'auto'", () => {
    const chain = sceneLookBack(
      AutoMovieMotionHumanChain.subject("actor"),
      { type: "planted", target: TARGET, cue: "signal", hold: 0.8 },
      { of: "call", offset: 0.1 },
    );
    assert.equal(chain.node.type, "sequence");
    if (chain.node.type !== "sequence") return;
    assert.equal(chain.node.parts.length, 1);
    const at = chain.node.parts[0]!;
    assert.equal(at.type, "at");
    if (at.type !== "at") return;
    assert.equal(at.anchor, "call");
    assert.equal(at.offset, 0.1);
    assert.equal(at.part.type, "intent");
    if (at.part.type !== "intent") return;
    assert.equal(at.part.intent.capability, "look");
    const playing = at.part.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
      recruit: string;
      cue?: string;
      duration?: number;
    }>;
    assert.equal(playing.params.recruit, "auto");
    assert.equal(playing.params.cue, "signal");
    assert.equal(playing.params.duration, 0.8);
  });

  test("overlays a head-only look over walk or run for a glance", () => {
    for (const kind of ["walk", "run"] as const) {
      const chain: AutoMovieMotionHumanChain = sceneLookBack(AutoMovieMotionHumanChain.subject("actor"), {
        type: "glance",
        target: TARGET,
        travel:
          kind === "walk"
            ? { kind: "walk", params: { to: { x: 0, y: 0, z: 2 } } }
            : { kind: "run", params: { to: { x: 0, y: 0, z: 4 } } },
      });
      assert.equal(chain.node.type, "sequence");
      if (chain.node.type !== "sequence") return;
      const parallel = chain.node.parts[0]!;
      assert.equal(parallel.type, "parallel");
      if (parallel.type !== "parallel") return;
      const carrier = parallel.parts[0]!;
      const overlay = parallel.parts[1]!;
      assert.equal(carrier.type, "intent");
      if (carrier.type !== "intent") return;
      assert.equal(carrier.intent.capability, kind);
      assert.equal(overlay.type, "sequence");
      if (overlay.type !== "sequence") return;
      const gaze = overlay.parts[0]!;
      assert.equal(gaze.type, "intent");
      if (gaze.type !== "intent") return;
      const playing = gaze.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
        recruit: string;
      }>;
      assert.equal(playing.params.recruit, "head");
    }
  });

  test("pairs an overlaid turning walk with a following voluntary settling look for stepTurn", () => {
    const chain = sceneLookBack(AutoMovieMotionHumanChain.subject("actor"), {
      type: "stepTurn",
      target: TARGET,
      at: { x: 0, y: 0, z: 0 },
      face: 180,
      cue: "seen",
      hold: 0.7,
    });
    assert.equal(chain.node.type, "sequence");
    if (chain.node.type !== "sequence") return;
    assert.equal(chain.node.parts.length, 2);
    assert.equal(chain.node.parts[0]!.type, "parallel");
    const settle = chain.node.parts[1]!;
    assert.equal(settle.type, "intent");
    if (settle.type !== "intent") return;
    assert.equal(settle.intent.capability, "look");
    const playing = settle.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
      recruit: string;
      cue?: string;
      duration?: number;
    }>;
    assert.equal(playing.params.recruit, "auto");
    assert.equal(playing.params.cue, undefined);
    assert.equal(playing.params.duration, 0.7);
  });
});
