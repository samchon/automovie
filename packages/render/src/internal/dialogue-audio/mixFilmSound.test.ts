import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundEvent,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { requireVideoValue } from "../test/requireVideoValue";
import { mixFilmSound } from "./mixFilmSound";

describe("mixFilmSound", (): void => {
  /** A 1 kHz tone of amplitude 0.25, about -16 LUFS, inside the mix's correction. */
  const speech: Float32Array = Float32Array.from(
    { length: 24_000 },
    (_: unknown, index: number): number => 0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 1000 * index) / 48_000),
  );
  const line = createDialogueReceiptFixture({ line: "l1", text: "hello", samples: speech, sampleRate: 48_000 });
  const tone = createDialogueReceiptFixture({ line: "cue", text: "x", samples: new Float32Array(48_000).fill(0.1), sampleRate: 48_000 });
  const files: Map<string, Uint8Array> = new Map([
    ["l1.pcm", line.pcm],
    ["l1.json", line.receiptBytes],
    ["cue.wav", tone.pcm],
    ["line.wav", line.pcm],
  ]);
  const dialogue: IAutoMovieFilmSound.ILine = {
    id: "l1",
    text: "hello",
    language: "en",
    startFrame: 0,
    pcm: "l1.pcm",
    receipt: "l1.json",
  };
  const effect: IAutoMovieFilmSound.ICue = {
    id: "door",
    asset: "cue.wav",
    sourceDurationFrames: 24,
    sourceOffsetFrame: 0,
    startFrame: 24,
    durationFrames: 24,
    gain: 1,
    fadeInFrames: 0,
    fadeOutFrames: 0,
    bus: "effects",
  };

  /** A wooden door struck at 2 m/s on frame 14, between the line's end (frame 12) and the cue's start (frame 24). */
  const knock: IAutoMovieProductionSoundEvent = {
    id: "0:yard:knock",
    shot: "yard",
    event: "knock",
    kind: "contact",
    frame: 14,
    timeSeconds: 14 / 24,
    emitter: { x: 1, y: 0, z: -2 },
    listener: { x: 0, y: 0, z: 0 },
    distanceMeters: AutoMovieGeometryMath.hypot(1, 2),
    memberCount: 1,
    spreadRadiusMeters: 0,
    densityGain: 1,
    pan: 1 / AutoMovieGeometryMath.hypot(1, 2),
    attenuation: 1 / (1 + 0.08 * 5),
    contact: { participants: [{ subject: "door", material: "wood", edges: [0.9, 0.045, 0.045] }], impactSpeed: 2 },
    seed: 7,
  };

  /** Mix a 48-frame 24 fps film, recording every host read. */
  async function mix(
    patch: Partial<IAutoMovieFilmSound> = {},
    reads: string[] = [],
    events?: IAutoMovieMixFilmSound.IEvents,
  ): Promise<IAutoMovieMixFilmSound.IResult> {
    return requireVideoValue(await attempt(patch, reads, events));
  }
  function attempt(
    patch: Partial<IAutoMovieFilmSound> = {},
    reads: string[] = [],
    events?: IAutoMovieMixFilmSound.IEvents,
    eventPreparation?: IAutoMovieMixFilmSound.IEventPreparation,
  ): ReturnType<typeof mixFilmSound> {
    return mixFilmSound({
      sound: { lines: [dialogue], cues: [effect], speakers: [], ...patch },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 48,
      read: async (path: string): Promise<Uint8Array> => {
        reads.push(path);
        const bytes: Uint8Array | undefined = files.get(path);
        if (bytes === undefined) throw new Error(`no ${path}`);
        return bytes;
      },
      ...(events === undefined ? {} : { events }),
      ...(eventPreparation === undefined ? {} : { eventPreparation }),
    });
  }

  // Share only the two read-only references. Read tracking, refusals and
  // the second pass of the determinism check each need their own mix.
  let baseline: Promise<IAutoMovieMixFilmSound.IResult> | undefined;
  function quietMix(): Promise<IAutoMovieMixFilmSound.IResult> {
    return baseline ??= mix();
  }
  let admittedKnock: Promise<IAutoMovieMixFilmSound.IResult> | undefined;
  function knockMix(): Promise<IAutoMovieMixFilmSound.IResult> {
    return admittedKnock ??= mix({}, [], { events: [knock] });
  }

  test("mixes a cue whose file contradicts itself, and names the contradiction", async (): Promise<void> => {
    const bytes: Uint8Array = tone.pcm.slice();
    // The bytes per second of the format chunk.
    new DataView(bytes.buffer).setUint32(28, 1, true);
    files.set("odd.wav", bytes);
    const mixed: Awaited<ReturnType<typeof attempt>> = await attempt({ cues: [{ ...effect, asset: "odd.wav" }] });
    assert.ok(!mixed.success && mixed.value !== null);
    assert.deepEqual(mixed.errors.map(({ path, value }) => [path, value]), [["$input.sound.cues[0].asset", "average-bytes-per-second"]]);
  });

  test("keeps the admitted mix and the source finding when a scheduled event is refused", async (): Promise<void> => {
    const events: IAutoMovieMixFilmSound.IEvents = { events: [knock] };
    const finding: IAutoMovieConstraintError = {
      domain: "constraint", kind: "coverage", severity: "error",
      path: '$input.shots["missing"]', value: "missing",
      expected: "A source for each played shot", reason: "The shot has no sound source",
      fix: "Supply that shot's sound source.",
    };
    const actual: Awaited<ReturnType<typeof attempt>> = await attempt({}, [], undefined,
      { success: false, value: events, errors: [finding] });
    const admitted: IAutoMovieMixFilmSound.IResult = await knockMix();
    assert.equal(actual.success, false);
    assert.equal(actual.errors[0], finding);

    assert.equal(actual.value.sha256, admitted.sha256);
    assert.deepEqual(actual.value.plan.events, admitted.plan.events);
  });

  /** Sum of squared PCM16 samples of both channels over frames `[from, to)` at 2000 samples a frame. */
  function energy(wav: Uint8Array, from: number, to: number): number {
    const view: DataView = new DataView(wav.buffer, wav.byteOffset + 44, wav.byteLength - 44);
    let sum: number = 0;
    for (let offset: number = from * 2000 * 4; offset < to * 2000 * 4; offset += 2) {
      const sample: number = view.getInt16(offset, true);
      sum += sample * sample;
    }
    return sum;
  }

  test("plans the admitted line and cue and masters two seconds of stereo PCM16", async (): Promise<void> => {
    const result: IAutoMovieMixFilmSound.IResult = await quietMix();
    assert.deepEqual(
      result.plan.dialogue.map((entry) => [entry.id, entry.startFrame, entry.endFrame]),
      [["l1", 0, 12]],
    );
    assert.deepEqual(result.plan.cues.map((cue) => cue.id), ["door"]);
    assert.deepEqual([result.plan.sampleRate, result.plan.channels, result.plan.totalFrames], [48_000, 2, 48]);
    assert.equal(result.lines.length, 1);
    assert.equal(result.wav.length, 44 + 96_000 * 4);
    assert.ok(result.wav.subarray(44).some((byte: number): boolean => byte !== 0));
  });

  test("plans the given events and sounds each from its frame", async (): Promise<void> => {
    const quiet: IAutoMovieMixFilmSound.IResult = await quietMix();
    const knocked: IAutoMovieMixFilmSound.IResult = await knockMix();
    assert.deepEqual(knocked.plan.events, [knock]);
    assert.equal(knocked.plan.propagationProfile, undefined);
    assert.deepEqual(quiet.plan.events, []);
    assert.notEqual(knocked.plan.inputFingerprint, quiet.plan.inputFingerprint);
    // Nothing else sounds between the line and the cue, so the struck door is
    // what fills frames 14 to 24 there.
    assert.ok(energy(knocked.wav, 14, 24) > 100 * (energy(quiet.wav, 14, 24) + 1));
  });

  test("reads the recording that an event names and plays it at the event", async (): Promise<void> => {
    const reads: string[] = [];
    const named: IAutoMovieProductionSoundEvent = { ...knock, sound: { source: { type: "recording", asset: "cue.wav" } } };
    const result: IAutoMovieMixFilmSound.IResult = await mix({ cues: [] }, reads, { events: [named] });
    assert.ok(reads.includes("cue.wav"));
    assert.equal(energy(result.wav, 12, 14), 0);
    assert.ok(energy(result.wav, 14, 24) > 0);
    assert.notDeepEqual(result.wav, (await mix({ cues: [] }, [], { events: [knock] })).wav);
  });

  test("reads and decodes each distinct cue asset once", async (): Promise<void> => {
    const reads: string[] = [];
    await mix({ cues: [effect, { ...effect, id: "knock", startFrame: 30, durationFrames: 12 }] }, reads);
    assert.deepEqual(reads.filter((path: string): boolean => path === "cue.wav"), ["cue.wav"]);
  });

  test("starts an event on the sample of its frame at 30000/1001 fps", async (): Promise<void> => {
    const mixed: IAutoMovieMixFilmSound.IResult = requireVideoValue(await mixFilmSound({
      sound: { lines: [], cues: [], speakers: [] },
      frameRate: { numerator: 30_000, denominator: 1001 },
      totalFrames: 30,
      read: async (): Promise<Uint8Array> => { throw new Error("Unexpected asset read"); },
      events: { events: [{ ...knock, frame: 7, timeSeconds: 7 / (30_000 / 1001) }] },
    }));
    // Seven frames span 11,211.2 stereo samples. The onset impulse is the
    // first nonzero sample, rounded to the nearest tick on the 48 kHz grid.
    const pcm: Uint8Array = mixed.wav.subarray(44);
    assert.equal(pcm.length, 48_048 * 4);
    assert.equal(Math.floor(pcm.findIndex((byte: number): boolean => byte !== 0) / 4), 11_211);
  });

  test("trims a 44.1 kHz cue on the 48 kHz mix clock", async (): Promise<void> => {
    // The first half is silent. A pulse on a 1 kHz tone marks the centre
    // of the played trim. The tone gives the master a sustained level.
    const samples: Float32Array = new Float32Array(44_100);
    for (let i: number = 22_050; i < samples.length; ++i)
      samples[i] = 0.1 * AutoMovieGeometryMath.sin(2 * Math.PI * 1000 * i / 44_100);
    samples[33_075] = 0.3;
    const bytes: Uint8Array = createDialogueReceiptFixture({
      line: "pulse", text: "pulse", samples, sampleRate: 44_100,
    }).pcm;
    const mixed: IAutoMovieMixFilmSound.IResult = requireVideoValue(await mixFilmSound({
      sound: {
        lines: [],
        speakers: [],
        cues: [{ ...effect, startFrame: 6, durationFrames: 12, sourceOffsetFrame: 12 }],
      },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 24,
      read: async (): Promise<Uint8Array> => bytes,
    }));
    const pcm: DataView = new DataView(mixed.wav.buffer, mixed.wav.byteOffset + 44, mixed.wav.byteLength - 44);
    assert.equal(pcm.byteLength, 48_000 * 4);
    let peak: number = 0;
    for (let sample: number = 1; sample < 48_000; ++sample)
      if (Math.abs(pcm.getInt16(sample * 4, true)) > Math.abs(pcm.getInt16(peak * 4, true)))
        peak = sample;
    // The cue starts at 0.25 s, so the pulse belongs at 0.5 s.
    assert.equal(peak, 24_000);
  });

  test("names identical inputs identically and a changed cue asset differently", async (): Promise<void> => {
    const first: IAutoMovieMixFilmSound.IResult = await quietMix();
    const again = await mix();
    assert.deepEqual([again.plan.inputFingerprint, again.sha256], [first.plan.inputFingerprint, first.sha256]);
    assert.deepEqual(again.plan.cues[0]?.seed, first.plan.cues[0]?.seed);
    const other = await mix({ cues: [{ ...effect, asset: "line.wav" }] });
    assert.notEqual(other.plan.inputFingerprint, first.plan.inputFingerprint);
  });

  test("hands the rooms of the list to the plan, with the room that each line and cue names", async (): Promise<void> => {
    const rooms: IAutoMovieFilmSound["rooms"] = [
      { id: "hall", size: { volumeCubicMeters: 400, surfaceSquareMeters: 340 }, reverberationTimeSeconds: 0.5 },
    ];
    const mixed: IAutoMovieMixFilmSound.IResult = await mix({
      rooms, lines: [{ ...dialogue, room: "hall" }], cues: [{ ...effect, room: "hall" }],
    });
    assert.deepEqual(mixed.plan.rooms, rooms);
    assert.equal(mixed.plan.dialogue[0]?.room, "hall");
    assert.equal(mixed.plan.cues[0]?.room, "hall");
    assert.equal((await quietMix()).plan.rooms, undefined);
    assert.notEqual(mixed.sha256, (await quietMix()).sha256);
  });

  test("mixes what sounds and names a repeated cue and one without its recording", async (): Promise<void> => {
    const partial = await attempt({ cues: [effect, effect, { ...effect, id: "lost", asset: "lost.wav" }] });
    assert.ok(!partial.success);
    assert.deepEqual(partial.errors.map(({ path }) => path), ["$input.sound.cues[1].id", "$input.sound.cues[2].asset"]);
    assert.equal(partial.errors[0]!.reason, 'Film sound declares cue id "door" more than once.');
    assert.deepEqual(partial.value.plan.cues.map(({ id }) => id), ["door"]);
    assert.deepEqual(partial.value.lines.map(({ line: spoken }) => spoken.id), ["l1"]);
    assert.ok(energy(partial.value.wav, 24, 48) > 0);
  });

  test("reads and decodes each shared recording once across N lines and one cue while keeping N independent validations (#8757)", async (): Promise<void> => {
    for (const count of [8, 16]) {
      const sharedLines: IAutoMovieFilmSound.ILine[] = Array.from({ length: count }, (_, i) => ({
        id: i === 0 ? "l1" : `line-${i}`,
        text: i === 0 ? "hello" : `other-${i}`,
        language: "en",
        startFrame: i * 2,
        pcm: "l1.pcm",
        receipt: "l1.json",
      }));
      const distinctLines: IAutoMovieFilmSound.ILine[] = sharedLines.map((entry, i) => ({
        ...entry,
        pcm: `p-${i}.pcm`,
        receipt: `r-${i}.json`,
      }));
      const reads: string[] = [];
      const shared: Awaited<ReturnType<typeof mixFilmSound>> = await mixFilmSound({
        sound: {
          lines: sharedLines,
          cues: [{ ...effect, id: "shared-cue", asset: "l1.pcm" }],
          speakers: [],
        },
        frameRate: { numerator: 24, denominator: 1 },
        totalFrames: 48,
        read: async (path: string): Promise<Uint8Array> => {
          reads.push(path);
          const found = files.get(path);
          if (!found) throw new Error(`missing ${path}`);
          return found;
        },
      });
      // Exactly 2 boundary reads (1 PCM + 1 receipt, vs 2N+1 = 17/33 for distinct files).
      assert.deepEqual(reads, ["l1.pcm", "l1.json"]);
      // Line 0 matches; lines 1..N-1 each receive independent ordered receipt mismatch findings with exact seconds.
      if (shared.success) throw new Error("expected shared line mismatch errors");
      for (let i: number = 1; i < count; ++i) {
        const lineErrors: readonly (IAutoMovieVideoEncodingError | IAutoMovieConstraintError)[] =
          shared.errors.filter(
            (error: IAutoMovieVideoEncodingError | IAutoMovieConstraintError): boolean =>
              error.path === `$input.sound.lines[${i}].receipt`,
          );
        assert.ok(lineErrors.length >= 2, `line-${i} must report independent receipt mismatches`);
        assert.equal(lineErrors[0]!.location?.filmTime, (i * 2) / 24);
      }

      // Parity against non-shared distinct file paths (positive control: 2N+1 boundary reads exceeding shared 2).
      const distinctReads: string[] = [];
      const distinct: Awaited<ReturnType<typeof mixFilmSound>> = await mixFilmSound({
        sound: {
          lines: distinctLines,
          cues: [{ ...effect, id: "shared-cue", asset: "cue-copy.pcm" }],
          speakers: [],
        },
        frameRate: { numerator: 24, denominator: 1 },
        totalFrames: 48,
        read: async (path: string): Promise<Uint8Array> => {
          distinctReads.push(path);
          return path.endsWith(".json") ? line.receiptBytes : line.pcm;
        },
      });
      if (distinct.success) throw new Error("expected distinct line mismatch errors");
      assert.equal(distinctReads.length, 2 * count + 1);
      assert.ok(distinctReads.length > reads.length);
      assert.equal(shared.value.sha256, distinct.value.sha256);
      assert.deepEqual(
        shared.errors.map((error) => [error.path, error.location?.filmTime]),
        distinct.errors.map((error) => [error.path, error.location?.filmTime]),
      );

      // Corrupt shared recording control: read once, decoded once (0 receipt reads), and reports every consumer!
      const corruptReads: string[] = [];
      const corrupt: Awaited<ReturnType<typeof mixFilmSound>> = await mixFilmSound({
        sound: {
          lines: sharedLines.map((entry) => ({ ...entry, pcm: "corrupt.pcm", receipt: "corrupt.json" })),
          cues: [{ ...effect, id: "corrupt-cue", asset: "corrupt.pcm" }],
          speakers: [],
        },
        frameRate: { numerator: 24, denominator: 1 },
        totalFrames: 48,
        read: async (path: string): Promise<Uint8Array> => {
          corruptReads.push(path);
          return new Uint8Array([1, 2, 3, 4]);
        },
      });
      if (corrupt.success) throw new Error("expected corrupt shared recording errors");
      assert.deepEqual(corruptReads, ["corrupt.pcm", "corrupt.json"]);
      assert.ok(corrupt.errors.length >= count + 1);
    }

    // Absent recording reads once, never reads receipt, and reports every line referencing it.
    const missingReads: string[] = [];
    const missing: Awaited<ReturnType<typeof mixFilmSound>> = await mixFilmSound({
      sound: {
        lines: [
          { ...dialogue, id: "m0", pcm: "gone.pcm", receipt: "gone.json" },
          { ...dialogue, id: "m1", startFrame: 6, pcm: "gone.pcm", receipt: "gone.json" },
        ],
        cues: [{ ...effect, asset: "gone.pcm" }],
        speakers: [],
      },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 48,
      read: async (path: string): Promise<Uint8Array> => {
        missingReads.push(path);
        throw new Error(`no ${path}`);
      },
    });
    if (missing.success) throw new Error("expected missing recording errors");
    assert.deepEqual(missingReads, ["gone.pcm"]);
    assert.deepEqual(
      missing.errors.map((error) => error.path),
      ["$input.sound.lines[0].pcm", "$input.sound.lines[1].pcm", "$input.sound.cues[0].asset"],
    );
  });
});
