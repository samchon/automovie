import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmSound } from "@automovie/interface";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { requireVideoValue } from "../test/requireVideoValue";
import { admitFilmDialogue } from "./admitFilmDialogue";

describe("admitFilmDialogue", (): void => {
  /** Half a second of a 1 kHz tone at the mix rate. */
  const speech: Float32Array = Float32Array.from(
    { length: 24_000 },
    (_: unknown, index: number): number => 0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 1000 * index) / 48_000),
  );
  const fixture = createDialogueReceiptFixture({ line: "l1", text: "hello", samples: speech, sampleRate: 48_000 });
  const files: Map<string, Uint8Array> = new Map([
    ["l1.pcm", fixture.pcm],
    ["l1.json", fixture.receiptBytes],
  ]);

  function line(startFrame: number, speaker?: string): IAutoMovieFilmSound.ILine {
    return {
      id: "l1",
      text: "hello",
      language: "en",
      ...(speaker === undefined ? {} : { speaker }),
      startFrame,
      pcm: "l1.pcm",
      receipt: "l1.json",
    };
  }

  /** Admit lines on a 48-frame 24 fps film, counting the host reads. */
  async function admit(
    lines: IAutoMovieFilmSound.ILine[],
    reads: string[] = [],
    speakers: IAutoMovieFilmSound["speakers"] = [],
  ) {
    return admitFilmDialogue({
      sound: { lines, cues: [], speakers },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 48,
      read: async (path: string): Promise<Uint8Array> => {
        reads.push(path);
        const bytes: Uint8Array | undefined = files.get(path);
        if (bytes === undefined) throw new Error(`no ${path}`);
        return bytes;
      },
    });
  }

  test("places each admitted line over its decoded speech span", async (): Promise<void> => {
    const [admitted] = requireVideoValue(await admit([line(6, "ann")]));
    assert.deepEqual(admitted?.line, { id: "l1", text: "hello", language: "en", speaker: "ann", startFrame: 6, endFrame: 18 });
    assert.equal(admitted?.receipt.line, "l1");
    assert.equal(admitted?.samples.length, speech.length);
  });

  test("warns once of a named speaker without an actor, not of an off-screen voice", async (): Promise<void> => {
    const unbound = await admit([line(6, "ann")]);
    assert.deepEqual(
      unbound.warnings?.map(({ severity, path, reason }) => [severity, path, reason]),
      [["warning", "$input.sound.lines[0].speaker", 'Film sound line "l1" is spoken by "ann", whom no actor is bound to, so its lip-sync is not measured.']],
    );
    assert.equal((await admit([line(6)])).warnings, undefined);
    const bound = await admit([line(6, "ann")], [], [{ speaker: "ann", actor: "a" }]);
    assert.equal(bound.warnings, undefined);
  });

  test("speaks a line whose receipt states another text, and names the difference", async (): Promise<void> => {
    const other = await admit([{ ...line(6), text: "goodbye" }]);
    assert.ok(!other.success);
    assert.deepEqual(other.value.map((admitted) => admitted.samples.length), [speech.length]);
    assert.deepEqual(other.errors.map(({ path, value }) => [path, value]), [["$input.sound.lines[0].receipt", "text"]]);
  });

  test("speaks the first of two lines with one id and names the other", async (): Promise<void> => {
    const doubled = await admit([line(0), line(12)]);
    assert.ok(!doubled.success);
    assert.deepEqual(doubled.errors.map(({ path, reason }) => [path, reason]),
      [["$input.sound.lines[1].id", 'Film sound declares line id "l1" more than once.']]);
    assert.deepEqual(doubled.value.map((admitted) => admitted.line.startFrame), [0]);
  });

  test("keeps a line without a sample silent and speaks the others", async (): Promise<void> => {
    const empty = createDialogueReceiptFixture({ line: "l2", text: "hello", samples: new Float32Array(0), sampleRate: 48_000 });
    files.set("l2.pcm", empty.pcm).set("l2.json", empty.receiptBytes);
    const partial = await admit([{ ...line(0), id: "l2", pcm: "l2.pcm", receipt: "l2.json" }, line(12)]);
    assert.ok(!partial.success);
    assert.deepEqual(partial.value.map((admitted) => admitted.line.id), ["l1"]);
    assert.ok(partial.errors.some(({ path, value }) => path === "$input.sound.lines[0].pcm" && value === "empty-data"));
  });

  test("cuts speech at the film's last frame and leaves out a line with an unreadable asset", async (): Promise<void> => {
    const overrun = await admit([line(44)]);
    assert.equal(overrun.success, false);
    assert.equal(overrun.errors[0]?.reason, 'Film sound line "l1" speaks until frame 56, past the film\'s last frame 48.');
    // Four frames of 2,000 samples are left.
    assert.deepEqual(overrun.value.map((admitted) => [admitted.line.endFrame, admitted.samples.length]), [[48, 8000]]);
    assert.deepEqual((await admit([line(48)])).value, []);
    const unreadable = await admit([{ ...line(0), pcm: "missing.pcm" }]);
    assert.equal(unreadable.success, false);
    const error: unknown = unreadable.errors[0]?.value;
    assert.ok(error instanceof Error);
    assert.equal(error.message, 'Film sound cannot read "missing.pcm".');
    assert.ok(error.cause instanceof Error);
    assert.equal(error.cause.message, "no missing.pcm");
    assert.deepEqual(unreadable.value, []);
    const partial = await admit([{ ...line(12), id: "l2", pcm: "missing.pcm" }, line(0)]);
    assert.equal(partial.success, false);
    assert.deepEqual(partial.value.map(({ line: admitted }) => admitted.id), ["l1"]);
    assert.equal(partial.errors[0]?.path, "$input.sound.lines[0].pcm");
  });
});
