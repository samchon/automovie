import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieComposition, IAutoMovieMotionHumanPlaying } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { sceneCanine } from "./sceneCanine";

describe("sceneCanine", () => {
  test("syncs an approach to the dog's site on the cue and omits touch when touch is false", () => {
    const chain = sceneCanine(AutoMovieMotionHumanChain.subject("handler"), {
      dog: "rex",
      cue: { of: "rex-attend", event: "attendOff", offset: 0.2 },
      site: "head",
      touch: false,
    });
    assert.equal(chain.node.type, "sequence");
    if (chain.node.type !== "sequence") return;
    assert.equal(chain.node.parts.length, 1);
    const synced: IAutoMovieComposition = chain.node.parts[0]!;
    assert.equal(synced.type, "at");
    if (synced.type !== "at") return;
    assert.equal(synced.anchor, "rex-attend");
    assert.equal(synced.event, "attendOff");
    assert.equal(synced.offset, 0.2);
    assert.equal(synced.part.type, "intent");
    if (synced.part.type !== "intent") return;
    assert.equal(synced.part.intent.capability, "approach");
    const playing = synced.part.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
      target: { kind: string; subject: string; point: string };
      at: string;
    }>;
    assert.deepEqual(playing.reads, ["rex"]);
    assert.deepEqual(playing.params, {
      target: { kind: "prop", subject: "rex", point: "head" },
      at: "handing",
    });
  });

  test("appends a pat touch on the same dog site, defaulting to the right hand", () => {
    const defaultHand = sceneCanine(AutoMovieMotionHumanChain.subject("handler"), {
      dog: "rex",
      cue: { of: "cue" },
      site: "back",
      touch: true,
    });
    const leftHand = sceneCanine(AutoMovieMotionHumanChain.subject("handler"), {
      dog: "rex",
      cue: { of: "cue" },
      site: "back",
      hand: "left",
      touch: true,
    });
    for (const [chain, expectedHand] of [
      [defaultHand, "right"],
      [leftHand, "left"],
    ] as const) {
      assert.equal(chain.node.type, "sequence");
      if (chain.node.type !== "sequence") return;
      assert.equal(chain.node.parts.length, 2);
      const second = chain.node.parts[1]!;
      assert.equal(second.type, "intent");
      if (second.type !== "intent") return;
      assert.equal(second.intent.capability, "touch");
      const playing = second.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
        hand: string;
        kind: string;
        target: { kind: string; subject: string; point: string };
      }>;
      assert.equal(playing.params.hand, expectedHand);
      assert.equal(playing.params.kind, "pat");
      assert.deepEqual(playing.reads, ["rex"]);
    }
  });
});
