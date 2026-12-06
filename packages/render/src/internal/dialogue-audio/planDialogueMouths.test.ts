import type { IAutoMovieMixFilmSound } from "@automovie/interface";

import { createDialogueReceiptFixture } from "../../../../../tooling/test-runner/src/support/engine/createDialogueReceiptFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("leaves out a line whose speaker is unbound, bound twice or absent", (): void => {
    const plan = planDialogueMouths({
      lines: [entry("l2", "bob"), entry("l3", "twin"), entry("l4")],
      speakers: [
        { speaker: "twin", actor: "actor-b" },
        { speaker: "twin", actor: "actor-c" },
      ],
      frameRate: { numerator: 30_000, denominator: 1001 },
    });
    assert.deepEqual(plan, { fps: 30_000 / 1001, lines: [] });
  });
});
