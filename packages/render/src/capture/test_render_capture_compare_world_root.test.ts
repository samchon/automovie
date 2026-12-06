import { AutoMovieEnginePicture } from "@automovie/engine";
import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionTrail,
  IAutoMoviePlaybackEvent,
  IAutoMovieRetainedWorldRootComparison as Root,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { createCaptureMemory } from "../../../../test/src/support/render/capture/createCaptureMemory";
import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Retained world-root comparison binds each sample to the Capture record,
 * source manifest and still before measuring its exact world displacement.
 *
 * Scenarios:
 *
 * 1. Two independent native rounds at frame 24 keep a world displacement even when
 *    their camera crops differ.
 * 2. Two source-backed named rounds pair the chosen repeated occurrence, retain
 *    their own local and film clocks, and reject the other entry.
 * 3. The comparison reports absent stills and source snapshots separately from
 *    changed bytes, changed manifest receipts and changed complete records.
 * 4. It refuses a mismatched role, coordinate frame, near-equal off-grid clock,
 *    missing or ambiguous root sample and an absent source seal.
 * 5. A phase map pairs second 1 of an earlier [0, 2] s interval with second 1 of a
 *    later [0.5, 1.5] s interval at phase one half. A later [0, 4] s interval
 *    puts that cell at a quarter, and an empty interval has no phase.
 */
export async function test_render_capture_compare_world_root(): Promise<void> {
  const earlier: Root.IInput = await capture({
    name: "earlier",
    second: 1,
    position: 2,
  });
  const current: Root.IInput = await capture({
    name: "current",
    second: 1,
    position: 5,
    crop: 0.2,
  });
  const native: Root.IProps = {
    earlier,
    current,
    match: { type: "native-time" },
  };
  const compared: Root.IResult =
    await AutoMovieRenderCapture.compareWorldRoots(native);
  assert.equal(compared.success, true);
  assert.equal(compared.basis, "world-metres");
  assert.equal(compared.projection, "different");
  assert.equal(compared.earlier.time.frame, 24);
  assert.equal(compared.current.time.frame, 24);
  assert.notEqual(compared.earlier.recordSha256, compared.current.recordSha256);
  assert.notEqual(
    compared.earlier.source.manifestSha256,
    compared.current.source.manifestSha256,
  );
  TestValidator.predicate(
    "retained world displacement",
    nclose(compared.displacement.x, 3, 1e-12) &&
      nclose(compared.displacement.y, 0, 1e-12) &&
      nclose(compared.displacement.z, 0, 1e-12) &&
      nclose(compared.distance, 3, 1e-12),
  );

  const firstCue: IAutoMoviePlaybackEvent = event(1, 1.125, 0.375);
  const nextCue: IAutoMoviePlaybackEvent = event(2, 1.517, 0.625);
  const named: Root.IProps = {
    ...native,
    earlier: await capture({
      name: "first-cue",
      second: firstCue.globalTime,
      position: 2,
      cue: firstCue,
    }),
    current: await capture({
      name: "next-cue",
      second: nextCue.globalTime,
      position: 4,
      cue: nextCue,
    }),
    match: { type: "played-cue", earlier: firstCue, current: nextCue },
  };
  const changed: Root.IResult =
    await AutoMovieRenderCapture.compareWorldRoots(named);
  assert.equal(changed.success, true);
  assert.equal(changed.earlier.cue?.entry, 1);
  assert.equal(changed.current.cue?.entry, 2);
  assert.equal(changed.current.time.frame, null);
  TestValidator.predicate(
    "separate played clocks and measured result",
    nclose(changed.earlier.cue?.shotTime ?? NaN, 0.375, 1e-12) &&
      nclose(changed.current.cue?.shotTime ?? NaN, 0.625, 1e-12) &&
      nclose(changed.current.time.seconds, 1.517, 1e-12) &&
      nclose(changed.distance, 2, 1e-12),
  );
  assert.deepEqual(
    await AutoMovieRenderCapture.compareWorldRoots({
      ...named,
      match: {
        type: "played-cue",
        earlier: firstCue,
        current: { ...nextCue, entry: 0 },
      },
    }),
    { success: false, type: "incomparable", side: "current", reason: "cue" },
  );

  type ICase = readonly [Root.IInput, Root.IResult];
  const changedBytes: Uint8Array = text("changed");
  const errors: readonly ICase[] = [
    [
      { ...current, record: null },
      { success: false, type: "missing", side: "current", reason: "record" },
    ],
    [
      { ...current, record: changedBytes },
      { success: false, type: "stale", side: "current", reason: "record" },
    ],
    [
      { ...current, manifest: null },
      { success: false, type: "missing", side: "current", reason: "manifest" },
    ],
    [
      { ...current, manifest: changedBytes },
      { success: false, type: "stale", side: "current", reason: "manifest" },
    ],
    [
      { ...current, readStill: async (): Promise<null> => null },
      { success: false, type: "missing", side: "current", reason: "still" },
    ],
    [
      { ...current, readStill: async (): Promise<Uint8Array> => changedBytes },
      { success: false, type: "stale", side: "current", reason: "still" },
    ],
    [
      { ...current, readSource: async (): Promise<null> => null },
      { success: false, type: "missing", side: "current", reason: "source" },
    ],
    [
      { ...current, readSource: async (): Promise<Uint8Array> => changedBytes },
      { success: false, type: "stale", side: "current", reason: "source" },
    ],
    [
      await capture({
        name: "source-moved",
        second: 1,
        position: 5,
        movedDuringCapture: true,
      }),
      { success: false, type: "stale", side: "current", reason: "source" },
    ],
    [
      await capture({
        name: "wrong-role",
        second: 1,
        position: 5,
        role: "observer",
      }),
      { success: false, type: "incomparable", reason: "role" },
    ],
    [
      await capture({
        name: "wrong-frame",
        second: 1,
        position: 5,
        frame: "separate-world",
      }),
      { success: false, type: "incomparable", reason: "world-frame" },
    ],
    [
      await capture({ name: "off-grid", second: 1.0000004, position: 5 }),
      {
        success: false,
        type: "incomparable",
        side: "current",
        reason: "clock",
      },
    ],
    [
      await capture({ name: "absent", second: 1, position: 5, samples: 0 }),
      { success: false, type: "missing", side: "current", reason: "sample" },
    ],
    [
      await capture({ name: "ambiguous", second: 1, position: 5, samples: 2 }),
      {
        success: false,
        type: "incomparable",
        side: "current",
        reason: "sample",
      },
    ],
    [
      await capture({
        name: "legacy",
        second: 1,
        position: 5,
        withoutSeal: true,
      }),
      {
        success: false,
        type: "unsupported",
        side: "current",
        reason: "source",
      },
    ],
  ];
  for (const [input, expected] of errors)
    assert.deepEqual(
      await AutoMovieRenderCapture.compareWorldRoots({
        ...native,
        current: input,
      }),
      expected,
    );

  // 5. Phase correspondence.
  const phased: Root.IResult = await AutoMovieRenderCapture.compareWorldRoots({
    ...native,
    match: {
      type: "phase",
      earlier: { from: 0, to: 2 },
      current: { from: 0.5, to: 1.5 },
    },
  });
  assert.equal(phased.success, true);
  TestValidator.predicate(
    "matched half phase",
    phased.phase !== undefined &&
      nclose(phased.phase.earlier, 0.5, 1e-12) &&
      nclose(phased.phase.current, 0.5, 1e-12),
  );
  for (const current of [
    { from: 0, to: 4 },
    { from: 1, to: 1 },
  ])
    assert.deepEqual(
      await AutoMovieRenderCapture.compareWorldRoots({
        ...native,
        match: { type: "phase", earlier: { from: 0, to: 2 }, current },
      }),
      { success: false, type: "incomparable", reason: "phase" },
    );
}

interface ICapture {
  readonly name: string;
  readonly second: number;
  readonly position: number;
  readonly role?: string;
  readonly frame?: string;
  readonly crop?: number;
  readonly cue?: IAutoMoviePlaybackEvent;
  readonly samples?: number;
  readonly withoutSeal?: boolean;
  readonly movedDuringCapture?: boolean;
}

async function capture(props: ICapture): Promise<Root.IInput> {
  const memory: createCaptureMemory.IMemory = createCaptureMemory();
  const cue: IAutoMoviePlaybackEvent | undefined = props.cue;
  const subject: IAutoMovieCaptureSubject = {
    name: "played-root",
    fps: 24,
    durationSeconds: 3,
    width: 64,
    height: 36,
    views: [],
    drawables: [],
    marks: [],
    ...(cue === undefined ? {} : { playedCues: [event(0, 0.25, 0.125), cue] }),
  };
  const query: URLSearchParams = new URLSearchParams(
    cue === undefined
      ? `at=${props.second}&trail=hero`
      : `cue=${cue.id}&entry=${cue.entry}&trail=hero`,
  );
  const plan: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
    request: AutoMovieRenderCapture.parsePlanRequest(query),
    subject,
    cuts: [],
  });
  const authored: Uint8Array = text(props.name);
  const beforeSha256: string = sha256(authored);
  const source: Root.ISource = {
    role: props.role ?? "runner",
    entity: "actor",
    rootPath: "hero",
    worldFrameSha256: sha256(
      text(
        props.frame ??
          "world origin at stage centre: positive x right, y up, z depth, metres",
      ),
    ),
    manifestSha256: sha256(text(JSON.stringify([["scene.ts", beforeSha256]]))),
  };
  const result: IAutoMovieCaptureCompleteRecord =
    await AutoMovieRenderCapture.run({
      plan,
      draw: async (
        cell: IAutoMovieCaptureCell,
      ): Promise<IAutoMovieCaptureDrawing> => {
        const second: number = cell.time.seconds;
        const sample: IAutoMovieInspectionTrail.ISample = {
          time: {
            filmTime: second,
            ...(cell.time.frame === null
              ? {}
              : { outputFrame: cell.time.frame }),
            ...(cue?.globalTime === second
              ? { shot: { path: cue.shot, time: cue.shotTime } }
              : {}),
          },
          entry: cue?.globalTime === second ? cue.entry : null,
          projection: { status: "unprojectable" },
        };
        return {
          picture: {
            width: subject.width,
            height: subject.height,
            pixels: new Uint8ClampedArray(
              subject.width * subject.height * 4,
            ).fill(127),
          },
          labels: [],
          backend: "fixture",
          camera: JSON.stringify({
            view: "film",
            projection: "perspective",
            position: { x: 0, y: 0, z: 5 },
            target: { x: 0, y: 0, z: 0 },
            up: { x: 0, y: 1, z: 0 },
            fovDeg: 90,
            metresPerPixel: null,
            near: 0.1,
            far: 100,
            projectionIdentity: {
              width: subject.width,
              height: subject.height,
              worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -5, 1],
              viewToClip: [
                1,
                0,
                0,
                0,
                0,
                1,
                0,
                0,
                props.crop ?? 0,
                0,
                -1,
                -1,
                0,
                0,
                -0.2,
                0,
              ],
              layers: 1,
            },
          } satisfies IAutoMovieInspectionCamera),
          motionTrails: Array.from(
            { length: props.samples ?? 1 },
            (): IAutoMovieInspectionTrail => ({
              path: "hero",
              stationary: true,
              times: [second],
              positions: [props.position, 1, -2],
              motion: { samples: [sample] },
            }),
          ),
        };
      },
      folder: await AutoMovieRenderCaptureFolder.open({
        storage: memory.storage,
        root: "out",
        round: null,
        compare: null,
      }),
      revision: props.name,
      match: "cell",
      ...(props.withoutSeal ? {} : { section: { worldRoot: source } }),
    });
  const record: Uint8Array = memory.files.get("out/record.json")!;
  const manifest: Root.IManifest = {
    version: 1,
    recordSha256: sha256(record),
    source,
    inputs: [
      {
        file: "scene.ts",
        beforeSha256,
        afterSha256: sha256(
          props.movedDuringCapture ? text("changed source") : authored,
        ),
      },
    ],
  };
  const sealed: Uint8Array = text(JSON.stringify(manifest));
  return {
    record,
    manifest: sealed,
    manifestSha256: sha256(sealed),
    cellIndex: result.rows.find(
      (row: IAutoMovieCaptureCellRecord): boolean =>
        row.time.seconds === props.second,
    )!.index,
    readSource: async (file: string): Promise<Uint8Array | null> =>
      file === "scene.ts" ? authored : null,
    readStill: async (file: string): Promise<Uint8Array | null> =>
      memory.files.get(`out/${file}`) ?? null,
  };
}

function event(
  entry: number,
  globalTime: number,
  shotTime: number,
): IAutoMoviePlaybackEvent {
  return {
    id: "contact",
    entry,
    shot: "played-shot",
    shotTime,
    globalTime,
    time: shotTime,
    kind: "attach",
    source: "scriptedCue",
    actor: "actor",
    target: "actor",
    object: null,
    point: null,
    actionIndex: 0,
    reaction: null,
  };
}

function text(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function sha256(bytes: Uint8Array): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(bytes).slice(
    "sha256:".length,
  );
}
