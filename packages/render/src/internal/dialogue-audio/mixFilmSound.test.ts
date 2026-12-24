import { AutoMovieFilmSound } from "@automovie/film";
import { createTestProduction } from "../test/engine/createTestProduction";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieConstraintError,
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import { lowerFilmEventSound } from "../production-scheduling/lowerFilmEventSound";
import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { createCompiledShotSourceFixture } from "../test/render/createCompiledShotSourceFixture";
import { requireVideoValue } from "../test/requireVideoValue";
import { mixFilmSound } from "./mixFilmSound";

describe("mixFilmSound", (): void => {
  /** A 1 kHz tone of amplitude 0.25, about -16 LUFS, inside the mix's correction. */
  const speech: Float32Array = Float32Array.from(
    { length: 24_000 },
    (_: unknown, index: number): number => 0.25 * Math.sin((2 * Math.PI * 1000 * index) / 48_000),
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
    distanceMeters: Math.hypot(1, 2),
    memberCount: 1,
    spreadRadiusMeters: 0,
    densityGain: 1,
    pan: 1 / Math.hypot(1, 2),
    attenuation: 1 / (1 + 0.08 * 5),
    contact: { participants: [{ subject: "door", material: "wood", sizeMeters: 0.9 }], impactSpeed: 2 },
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
    for (let offset: number = from * 2000 * 4; offset < to * 2000 * 4; offset += 2) sum += view.getInt16(offset, true) ** 2;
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

  test("places a retained contact only on the incoming side at 30000/1001 fps", (): void => {
    const cut: number = 7 / (30_000 / 1001);
    const source = {
      shot: "knock", wooden: true,
      events: [{ id: "tap", kind: "contact", seconds: cut }],
    } as const;
    const prepared = lowerFilmEventSound(createTestProduction([
      { ...source, duration: cut },
      { ...source, start: cut, duration: 1.001 - cut },
    ], { numerator: 30_000, denominator: 1001 }));
    assert(prepared.success);
    assert.deepEqual(prepared.value.events.map(({ id, frame }) => [id, frame]),
      [["1:knock:tap", 7]]);
  });

  test("places a footfall on the incoming side of a cut at 30000/1001 fps", async (): Promise<void> => {
    const fps: number = 30_000 / 1001;
    const cut: number = 7 / fps;
    const durationSeconds: number = 30 / fps;
    const step: string = "footfall:walker:leftFoot:0.233567";
    const base: IAutoMovieCompiledShotSource = createCompiledShotSourceFixture();
    const shot: string = base.shot.id;
    const compiled: IAutoMovieCompiledShotSource = {
      ...base,
      scene: {
        ...base.scene,
        cameras: [{
          id: base.shot.camera,
          transform: {
            translation: { x: 0, y: 1, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          fovY: 50,
          near: 0.1,
          far: 100,
          depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
        }],
      },
      shot: {
        ...base.shot,
        duration: durationSeconds,
        footfalls: [{
          id: step,
          node: "walker",
          foot: "leftFoot",
          time: cut,
          point: { x: 0, y: 0, z: -1 },
          velocity: { x: 0, y: -1, z: 0 },
        }],
      },
    };
    const eventPreparation: IAutoMovieMixFilmSound.IEventPreparation =
      AutoMovieFilmSound.prepareFilmSoundEvents({
        film: "walk", fps, totalFrames: 30,
        shots: new Map([[shot, { compiled, contract: { events: [] } }]]),
        entries: [
          { entry: 0, shot, start: 0, played: cut, offset: 0 },
          { entry: 1, shot, start: cut, played: durationSeconds - cut, offset: cut },
        ],
      });
    const mixed: IAutoMovieMixFilmSound.IResult = requireVideoValue(await mixFilmSound({
      sound: { lines: [], cues: [], speakers: [] },
      frameRate: { numerator: 30_000, denominator: 1001 },
      totalFrames: 30,
      read: async (): Promise<Uint8Array> => { throw new Error("Unexpected asset read"); },
      eventPreparation,
    }));
    assert.equal(mixed.plan.events.length, 1);
    assert.equal(mixed.plan.events[0]!.id, `1:${shot}:${step}`);
    assert.equal(mixed.plan.events[0]!.frame, 7);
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
      samples[i] = 0.1 * Math.sin(2 * Math.PI * 1000 * i / 44_100);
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
});
