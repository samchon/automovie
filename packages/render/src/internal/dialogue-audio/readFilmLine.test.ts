import type { IAutoMovieFilmSound } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { readFilmLine } from "./readFilmLine";

describe("readFilmLine", (): void => {
  const speech: Float32Array = new Float32Array(24_000).fill(0.25);
  const fixture = createDialogueReceiptFixture({ line: "l1", text: "hello", samples: speech, sampleRate: 48_000 });
  const empty = createDialogueReceiptFixture({ line: "l1", text: "hello", samples: new Float32Array(0), sampleRate: 48_000 });
  const files: ReadonlyMap<string, Uint8Array> = new Map([
    ["l1.pcm", fixture.pcm],
    ["l1.json", fixture.receiptBytes],
    ["empty.pcm", empty.pcm],
    ["empty.json", empty.receiptBytes],
    ["text.pcm", new TextEncoder().encode("no sound")],
  ]);

  /** Read the fourth line of a list, which starts 0.25 seconds into the film. */
  function read(patch: Partial<IAutoMovieFilmSound.ILine> = {}): ReturnType<typeof readFilmLine> {
    return readFilmLine(
      async (path: string): Promise<Uint8Array> => {
        const bytes: Uint8Array | undefined = files.get(path);
        if (bytes === undefined) throw new Error(`no ${path}`);
        return bytes;
      },
      {
        line: { id: "l1", text: "hello", language: "en", startFrame: 6, pcm: "l1.pcm", receipt: "l1.json", ...patch },
        path: "$input.sound.lines[3]",
      },
      48_000,
      0.25,
    );
  }

  test("returns the samples with their admitted receipt", async (): Promise<void> => {
    const line = await read();
    assert.ok(line.success);
    assert.equal(line.value.receipt.line, "l1");
    assert.deepEqual(line.value.samples, speech);
  });

  test("keeps the sound of a line whose receipt states another text, and names the difference", async (): Promise<void> => {
    const other = await read({ text: "goodbye" });
    assert.ok(!other.success);
    assert.equal(other.value?.samples.length, speech.length);
    assert.deepEqual(other.errors.map(({ path, value, location }) => [path, value, location?.filmTime]),
      [["$input.sound.lines[3].receipt", "text", 0.25]]);
  });

  test("names a recording without a sample", async (): Promise<void> => {
    const silent = await read({ pcm: "empty.pcm", receipt: "empty.json" });
    assert.ok(!silent.success);
    assert.equal(silent.value?.samples.length, 0);
    assert.ok(silent.errors.some(({ path, value }) => path === "$input.sound.lines[3].pcm" && value === "empty-data"));
  });

  test("has no value for a file that is missing or holds no sound, and keeps the cause", async (): Promise<void> => {
    const unreadable = await read({ pcm: "missing.pcm" });
    assert.ok(!unreadable.success);
    assert.equal(unreadable.value, null);
    assert.equal(unreadable.errors[0]?.path, "$input.sound.lines[3].pcm");
    const error: unknown = unreadable.errors[0]?.value;
    assert.ok(error instanceof Error);
    assert.equal(error.message, 'Film sound cannot read "missing.pcm".');
    assert.ok(error.cause instanceof Error);
    assert.equal(error.cause.message, "no missing.pcm");
    const undecoded = await read({ pcm: "text.pcm" });
    assert.ok(!undecoded.success);
    assert.equal(undecoded.value, null);
    assert.deepEqual(undecoded.errors.map(({ path, location }) => [path, location?.filmTime]), [["$input.sound.lines[3]", 0.25]]);
  });
});
