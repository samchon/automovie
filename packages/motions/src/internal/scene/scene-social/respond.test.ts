import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPlaying } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { respond } from "./respond";

describe("respond", () => {
  test("schedules a synced stand hold for a still response with optional anchor", () => {
    const chain = respond(
      AutoMovieMotionHumanChain.subject("listener"),
      {
        speaker: "speaker",
        cue: { of: "line-1", offset: 0.1 },
        response: { type: "still", hold: 1.5 },
      },
      "listen-1",
    );
    assert.equal(chain.node.type, "sequence");
    if (chain.node.type !== "sequence") return;
    assert.equal(chain.node.parts.length, 1);
    const at = chain.node.parts[0]!;
    assert.equal(at.type, "at");
    if (at.type !== "at") return;
    assert.equal(at.anchor, "line-1");
    assert.equal(at.offset, 0.1);
    assert.equal(at.part.type, "intent");
    if (at.part.type !== "intent") return;
    assert.equal(at.part.intent.capability, "stand");
    assert.equal(at.part.intent.anchor, "listen-1");
    const playing = at.part.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
      hold: number;
    }>;
    assert.equal(playing.params.hold, 1.5);
  });

  test("schedules a synced face-look for look, and appends a nod gesture for acknowledge", () => {
    const lookOnly = respond(AutoMovieMotionHumanChain.subject("listener"), {
      speaker: "speaker",
      cue: { of: "line-2" },
      response: { type: "look" },
    });
    const ack = respond(AutoMovieMotionHumanChain.subject("listener"), {
      speaker: "speaker",
      cue: { of: "line-3" },
      response: { type: "acknowledge" },
    });
    assert.equal(lookOnly.node.type, "sequence");
    assert.equal(ack.node.type, "sequence");
    if (lookOnly.node.type !== "sequence" || ack.node.type !== "sequence") return;
    assert.equal(lookOnly.node.parts.length, 1);
    assert.equal(ack.node.parts.length, 2);

    const synced = ack.node.parts[0]!;
    assert.equal(synced.type, "at");
    if (synced.type !== "at" || synced.part.type !== "intent") return;
    assert.equal(synced.part.intent.capability, "look");
    const lookPlaying = synced.part.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
      target: { kind: string; subject: string; region: string };
    }>;
    assert.deepEqual(lookPlaying.reads, ["speaker"]);
    assert.deepEqual(lookPlaying.params.target, {
      kind: "person",
      subject: "speaker",
      region: "face",
    });

    const nod = ack.node.parts[1]!;
    assert.equal(nod.type, "intent");
    if (nod.type !== "intent") return;
    assert.equal(nod.intent.capability, "gesture");
    const nodPlaying = nod.intent.parameters?.playing as IAutoMovieMotionHumanPlaying<{
      kind: string;
    }>;
    assert.equal(nodPlaying.params.kind, "nod");
  });
});
