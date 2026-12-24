import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMixFilmSound } from "@automovie/interface";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { planDialogueMouths } from "./planDialogueMouths";

describe("planDialogueMouths", (): void => {
  /** One silent frame then one full-scale frame at 24 fps. */
  const samples: Float32Array = new Float32Array(4000).fill(0).fill(1, 2000);

  function entry(id: string, speaker?: string): IAutoMovieMixFilmSound.ILine {
    return {
      line: { id, text: "hello", language: "en", ...(speaker === undefined ? {} : { speaker }), startFrame: 0, endFrame: 2 },
      receipt: createDialogueReceiptFixture({ line: id, text: "hello", samples, sampleRate: 48_000 }).receipt,
      samples,
    };
  }

  test("gives a line bound to one actor an envelope jaw per frame and no visemes without phoneme chunks", (): void => {
    const plan = planDialogueMouths({
      lines: [entry("l1", "ann")],
      speakers: [{ speaker: "ann", actor: "actor-a" }],
      frameRate: { numerator: 24, denominator: 1 },
    });
    assert.equal(plan.fps, 24);
    assert.deepEqual(
      plan.lines.map((line) => [line.line, line.actor, line.startFrame, line.endFrame, line.jaw.length, line.ranges]),
      [["l1", "actor-a", 0, 2, 2, null]],
    );
    const [silent, loud] = plan.lines[0]?.jaw ?? [];
    assert.equal(silent, 0);
    assert.ok((loud ?? 0) > 0);
  });

  test("opens the jaw of a declared volume by the measured ratio and leaves an undeclared one out", (): void => {
    const loud: IAutoMovieMixFilmSound.ILine = entry("l1", "ann");
    loud.line.volume = 10;
    const plan = planDialogueMouths({
      lines: [loud, entry("l2", "ann")],
      speakers: [{ speaker: "ann", actor: "actor-a" }],
      frameRate: { numerator: 24, denominator: 1 },
    });
    assert.ok(Math.abs(plan.lines[0]!.voiceEffort! - 6.06 / 4.86) < 1e-12);
    assert.equal("voiceEffort" in plan.lines[1]!, false);
  });

  test("moves every actor bound to one speaker alike, and a part-time one over its part", (): void => {
    const { lines } = planDialogueMouths({
      lines: [entry("l1", "choir")],
      speakers: [
        { speaker: "choir", actor: "actor-a" },
        { speaker: "choir", actor: "actor-b" },
        { speaker: "choir", actor: "late", startFrame: 1 },
        { speaker: "choir", actor: "gone", endFrame: 0 },
        { speaker: "ann", actor: "actor-c" },
      ],
      frameRate: { numerator: 24, denominator: 1 },
    });
    const [first, second, late] = lines;
    assert.deepEqual(lines.map((line) => line.actor), ["actor-a", "actor-b", "late"]);
    assert.deepEqual({ ...second, actor: "actor-a" }, first);
    assert.deepEqual([late?.startFrame, late?.endFrame, late?.jaw], [1, 2, first?.jaw.slice(1)]);
  });

  test("gives each actor the range and the channels of its own binding", (): void => {
    const { lines } = planDialogueMouths({
      lines: [entry("l1", "choir")],
      speakers: [
        { speaker: "choir", actor: "actor-a" },
        { speaker: "choir", actor: "bird", activity: { openAboveDb: 0 }, channels: [{ channel: "beak", open: 0.02 }] },
      ],
      frameRate: { numerator: 24, denominator: 1 },
    });
    // The loud frame is the loudness of the line, so it opens a mouth fully that
    // needs nothing above it.
    assert.ok(Math.abs(lines[0]!.jaw[1]! / lines[1]!.jaw[1]! - 27 / 30) < 1e-9);
    assert.equal("channels" in lines[0]!, false);
    assert.deepEqual(lines[1]!.channels, [{ channel: "beak", open: 0.02 }]);
  });

  test("leaves out a line whose speaker is unbound or absent", (): void => {
    const plan = planDialogueMouths({
      lines: [entry("l2", "bob"), entry("l4")],
      speakers: [{ speaker: "ann", actor: "actor-b" }],
      frameRate: { numerator: 30_000, denominator: 1001 },
    });
    assert.deepEqual(plan, { fps: 30_000 / 1001, lines: [] });
  });
});
