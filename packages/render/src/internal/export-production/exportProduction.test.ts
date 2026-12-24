import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportFile,
  IAutoMovieExportProduction,
  IAutoMovieExportSource,
  IAutoMoviePlaybackTimeline,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";

const request: IAutoMovieExportProduction = {
  type: "production", production: "film", revision: "one",
  evaluation: { type: "frame", frame: 3 },
  target: { format: "glb", recipient: "glTF 2.0", extensions: [], influences: 4 },
  required: ["timing", "camera", "geometry"], budgets: [],
  allow: [
    { feature: "animation", loss: "approximated", source: null },
    { feature: "animation", loss: "baked", source: null },
    { feature: "timing", loss: "approximated", source: null },
  ],
  limits: { captureBytes: 256, samples: 8, outputBytes: 65536 },
};

function film(events: string[], samples: string[] = []): AutoMovieRenderExport.IProduction<number> {
  const frame: number = 1001 / 24000;
  const timeline: IAutoMoviePlaybackTimeline = {
    entries: [
      { entry: 0, shot: "repeat", start: 0, played: frame, offset: 0 },
      { entry: 1, shot: "repeat", start: frame, played: 4 * frame, offset: 2, playbackRate: 2 },
      { entry: 2, shot: "repeat", start: frame + 4 * frame, played: frame, offset: 0 },
    ],
    runtime: frame + 4 * frame + frame,
  };
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const scene: IAutoMovieSceneDisplay = {
    id: "stage", name: null, lights: [],
    nodes: [{ id: "prop", model: "box", transform, motion: null, pose: null }],
    cameras: [{
      id: "eye", transform, fovY: 60, near: 0.1, far: 100,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
    }],
  };
  return {
    id: "film", revision: "one", frameRate: { numerator: 48000, denominator: 2002 }, timeline,
    acquire(): AutoMovieRenderExport.IPin<number> {
      events.push("acquire");
      return {
        revision: "one", basis: "right-handed-y-up", metersPerUnit: 1,
        captureBytes: 0, opening: 0, resources: [],
        models: [{
          id: "box", name: null, origin: "generated", skeleton: null, body: null,
          asset: null, materials: [],
          parts: [{
            id: "solid", name: null, material: null, attachedBone: null, transform: null,
            geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
          }],
        }],
        advance(entry: AutoMovieRenderExport.IEntry, opening: number): number {
          events.push("advance-" + entry.entry);
          return opening + 7;
        },
        stage(entry: AutoMovieRenderExport.IEntry, opening: number): AutoMovieRenderExport.IStage {
          events.push("stage-" + entry.entry);
          return {
            camera: "eye", aspectRatio: 2, topology: "constant", outcomes: [], scene,
            clip: {
              id: String(entry.origin), duration: 1,
              channels: [{
                source: ["scene", "stage", "placement", "prop"], path: "translation",
                interpolation: "LINEAR", times: [0, 1],
              }],
              sample(seconds: number, side: "before" | "at" | "after"): number[][] {
                samples.push(entry.entry + ":" + side);
                return [[opening + entry.sourceStartSeconds + entry.rate * seconds, 0, 0]];
              },
            },
          };
        },
        release(): void { events.push("release"); },
      };
    },
  };
}

function prepare(props: AutoMovieRenderExport.IProduction<number>): IAutoMovieExportSource {
  const result: ReturnType<typeof AutoMovieRenderExport.prepareProduction<number>> =
    AutoMovieRenderExport.prepareProduction(props);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

async function deliver(
  source: IAutoMovieExportSource,
  evaluation: IAutoMovieExportProduction["evaluation"],
): Promise<IAutoMovieExportDelivery> {
  const result: ReturnType<typeof AutoMovieExport.admit> =
    AutoMovieExport.admit({ request: { ...request, evaluation }, source });
  assert.ok(result.success, JSON.stringify(result));
  const plan: Awaited<ReturnType<typeof result.value.prepare>> = await result.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const written: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(written.success);
  assert.deepEqual([result.warnings, plan.warnings, written.warnings], [undefined, undefined, undefined]);
  return written.value;
}

test("retains the inherited opening and affine clock after trimming a repeated shot", async (): Promise<void> => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  const source: IAutoMovieExportSource = prepare(props);
  props.timeline.entries.length = 0;
  assert.equal(source.acquire({ ...request, revision: "two" }), null);
  assert.equal(source.acquire({ ...request, production: "other" }), null);
  const result: IAutoMovieExportDelivery = await deliver(source, request.evaluation);
  const files: readonly IAutoMovieExportFile[] = result.files;
  assert.deepEqual(events, ["acquire", "advance-0", "stage-1", "release"]);
  assert.deepEqual(files.map((file: IAutoMovieExportFile): string => file.name),
    ["shot-1/scene.glb", "timeline.json"]);
  const glb: Uint8Array = files[0]!.bytes;
  const length: number = new DataView(glb.buffer, glb.byteOffset).getUint32(12, true);
  const json: string = new TextDecoder().decode(glb.subarray(20, 20 + length));
  // The first cut leaves x=7. Source t is 2 + double the elapsed two frames.
  function address(kind: string, id: string): string {
    const outcome: IAutoMovieExportOutcome | undefined = result.report.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.source.length === 6
        && item.source.join("/") === "shot/1/scene/stage/" + kind + "/" + id,
    );
    assert.ok(outcome?.destination);
    assert.equal(outcome.destination.file, files[0]!.name);
    assert.match(outcome.destination.pointer, /^\/nodes\/\d+$/u);
    return outcome.destination.pointer;
  }
  const x: number = JSON.parse(json).nodes[Number(address("placement", "prop").slice(7))].translation[0];
  assert.ok(Math.abs(x - (9 + 4004 / 24000)) <= 2 ** -21);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(files[1]!.bytes)).shots, [{
    asset: "shot-1/scene.glb", camera: address("camera", "eye"), origin: 1, start: 3, end: 4,
    offset: 0, outputStartSeconds: 1001 / 24000, sourceStartSeconds: 2, rate: 2,
    begin: 2002 / 24000, last: 2002 / 24000,
  }]);
  const full: IAutoMovieExportDelivery = await deliver(source, { type: "range", start: 0, end: 6 });
  const tail: IAutoMovieExportDelivery = await deliver(source, { type: "frame", frame: 5 });
  assert.deepEqual(full.files.map((file: IAutoMovieExportFile): string => file.name),
    ["shot-0/scene.glb", "shot-1/scene.glb", "shot-5/scene.glb", "timeline.json"]);
  assert.deepEqual(full.files[2], tail.files[0]);
});

test("the world evaluator delivers the same hard cuts as the analytic local channels", async (): Promise<void> => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  let broken: boolean = false;
  const reads: number[] = [];
  const evaluated: IAutoMovieExportSource = prepare({
    ...props,
    acquire(options: IAutoMovieExportProduction): AutoMovieRenderExport.IPin<number> {
      const pin: AutoMovieRenderExport.IPin<number> = props.acquire(options)!;
      return {
        ...pin,
        stage(entry: AutoMovieRenderExport.IEntry, opening: number): AutoMovieRenderExport.IStage {
          const stage: AutoMovieRenderExport.IStage = pin.stage(entry, opening);
          const clip: ReturnType<typeof AutoMovieRenderExport.prepareClip> = AutoMovieRenderExport.prepareClip({
            id: String(entry.origin), clock: entry, duration: 1,
            channels: [{
              source: ["scene", "stage", "placement", "prop"], path: "translation",
              node: "prop", parent: null, times: [0, 1], interpolation: "LINEAR",
            }],
            read(second: number): ReturnType<AutoMovieRenderExport.IClip["read"]> {
              reads.push(entry.entry);
              return {
                world: new Map([["prop", [
                  1, 0, 0, 0, broken ? 1 : 0, 1, 0, 0, 0, 0, 1, 0, opening + second, 0, 0, 1,
                ]]]),
                weights: new Map(), deferredDrivers: [],
              };
            },
          });
          assert.ok(clip.success);
          return { ...stage, clip: clip.value };
        },
      };
    },
  });
  const direct: IAutoMovieExportSource = prepare(film([]));
  for (const evaluation of [request.evaluation, { type: "range", start: 0, end: 6 } as const]) {
    const output: IAutoMovieExportDelivery = await deliver(evaluated, evaluation);
    assert.deepEqual(output.files, (await deliver(direct, evaluation)).files);
  }
  broken = true;
  reads.length = 0;
  events.length = 0;
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source: evaluated });
  assert.ok(result.success);
  const plan: Awaited<ReturnType<typeof result.value.prepare>> = await result.value.prepare();
  // A sheared frame has no local channels, so the shot is delivered at rest.
  assert.ok(plan.success);
  const [lack, ...others]: readonly IAutoMovieExportError[] = plan.warnings ?? [];
  assert.equal(others.length, 0);
  assert.equal(lack?.kind, "binding");
  assert.match(lack.path, /world\.prop/u);
  const written: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(written.success);
  assert.deepEqual(written.value.files.map((file: IAutoMovieExportFile): string => file.name),
    ["shot-1/scene.glb", "timeline.json"]);
  assert.ok(!written.value.report.outcomes.some((item: IAutoMovieExportOutcome): boolean => item.feature === "animation"));
  assert.deepEqual(reads, [1]);
  assert.deepEqual(events, ["acquire", "advance-0", "stage-1", "release"]);
});

test("charges omitted tracks to displayed frames and keeps cue contents private", (): void => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  // Frame 3 opens the visible interval. The next frame belongs to a
  // different trim. Time comparisons use the production's displayed clock.
  const begin: number = 2 + 2 * (3 / (24000 / 1001) - 1001 / 24000);
  const end: number = 2 + 2 * (4 / (24000 / 1001) - 1001 / 24000);
  const source: IAutoMovieExportSource = prepare({
    ...props,
    acquire(options: IAutoMovieExportProduction): AutoMovieRenderExport.IPin<number> {
      const pin: AutoMovieRenderExport.IPin<number> = props.acquire(options)!;
      return {
        ...pin,
        stage(entry: AutoMovieRenderExport.IEntry, opening: number): AutoMovieRenderExport.IStage {
          return {
            ...pin.stage(entry, opening),
            omitted: {
              surfaceGraphics: [{
                node: "prop", surface: "sign", keys: [
                  { time: 0, graphic: {
                    emission: { kind: "printed" }, background: null,
                    layers: [{
                      kind: "text", text: "private contents", size: 0.5, x: 0, y: 0, width: 1, height: 1,
                      color: { r: 1, g: 1, b: 1, a: null, hex: null },
                    }],
                  } },
                  { time: end, graphic: { emission: { kind: "printed" }, background: null, layers: [] } },
                ],
              }, {
                node: "prop", surface: "cleared", keys: [
                  { time: 0, graphic: {
                    emission: { kind: "printed" }, layers: [],
                    background: { r: 1, g: 0, b: 0, a: null, hex: null },
                  } },
                  { time: begin, graphic: { emission: { kind: "printed" }, background: null, layers: [] } },
                ],
              }, {
                node: "prop", surface: "filled", keys: [{ time: 0, graphic: {
                  emission: { kind: "printed" }, layers: [],
                  background: { r: 0, g: 0, b: 1, a: null, hex: null },
                } }],
              }],
              practicalSurfaces: [
                { node: "prop", part: "solid", keys: [{ time: begin, material: "private material" }] },
                { node: "prop", part: "late", keys: [{ time: end, material: "later" }] },
              ],
              flames: [
                { id: "past", node: "prop", emitter: "a", seed: 0, size: { kind: "ember", radius: 1 },
                  on: { start: 0, end: begin } },
                { id: "now", node: "prop", emitter: "b", seed: 1, size: { kind: "ember", radius: 1 },
                  on: { start: begin, end } },
              ],
              polygonBodyCues: [{
                kind: "detach", subject: "performer", bone: "leftHand", at: begin, duration: 1,
                rotation: { x: 0, y: 0, z: 0, w: 1 }, translation: { x: 0, y: 1, z: 0 },
              }],
              footfalls: [begin, end].map((time: number, index: number) => ({
                id: "sound" + index, node: "performer", foot: "leftFoot" as const, time,
                point: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: -1, z: 0 },
              })),
              performances: [
                { node: "performer", motion: "private motion", startOffset: end },
                { node: "still", motion: null, startOffset: 0 },
              ],
              cameraMotion: { id: "private move", name: null, duration: 1, loop: "none", tracks: [] },
              objectMotions: [{
                id: "private slide", name: null, duration: 1, loop: "none", tracks: [{
                  channel: { kind: "node", node: "prop", path: "translation" },
                  times: [0], values: [0, 0, 0], interpolation: "linear",
                }],
              }],
            },
          };
        },
      };
    },
  });
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source });
  assert.ok(result.success);
  result.value.dispose();
  const losses: readonly IAutoMovieExportError[] = result.warnings ?? [];
  assert.ok(losses.every(({ kind }: IAutoMovieExportError): boolean => kind === "loss"));
  assert.deepEqual(
    losses
      .map((error: IAutoMovieExportError): string => error.path)
      .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)),
    [
    '["shot","1","flame","now"]',
    '["shot","1","footfall","sound0"]',
    '["shot","1","objectMotion","0"]',
    '["shot","1","placement","performer","branch","leftHand"]',
    '["shot","1","placement","performer","performance"]',
    '["shot","1","placement","prop","part","solid","material"]',
    '["shot","1","placement","prop","surface","filled","graphics"]',
    '["shot","1","placement","prop","surface","sign","graphics"]',
    '["shot","1","placement","prop","surface","sign","text"]',
  ]);
  assert.doesNotMatch(JSON.stringify(losses), /private/u);
  assert.deepEqual(events, ["acquire", "advance-0", "stage-1", "release"]);
});

test("collects independent invalid openings and source clocks before pinning", (): void => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  const timeline: IAutoMoviePlaybackTimeline = props.timeline;
  timeline.entries[1]!.start = timeline.entries[1]!.start / 2;
  timeline.entries[1]!.offset = -1;
  timeline.entries[1]!.playbackRate = 0;
  timeline.entries[2]!.played = 0.01;
  const result: ReturnType<typeof AutoMovieRenderExport.prepareProduction<number>> =
    AutoMovieRenderExport.prepareProduction(props);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieExportError): string => error.path), [
    "timeline.entries[1].start", "timeline.entries[1].offset", "timeline.entries[1].playbackRate",
    "timeline.entries[2].played", "timeline.runtime",
  ]);
  assert.deepEqual(events, []);
});

test("gives each shot of a dissolve its whole interval and leaves a gap open", async (): Promise<void> => {
  const events: string[] = [];
  const base: AutoMovieRenderExport.IProduction<number> = film(events);
  // Two seconds, a dissolve of twelve frames into two more, half a second of nothing, one second.
  const props: AutoMovieRenderExport.IProduction<number> = {
    ...base, frameRate: { numerator: 24, denominator: 1 },
    timeline: { runtime: 5, entries: [
      { entry: 0, shot: "a", start: 0, played: 2, offset: 0 },
      { entry: 1, shot: "b", start: 1.5, played: 2, offset: 0 },
      { entry: 2, shot: "c", start: 4, played: 1, offset: 0 },
    ] },
  };
  const source: IAutoMovieExportSource = prepare(props);
  function segments(start: number, end: number): (string | number)[][] {
    const lease: IAutoMovieExportSource.IGeneration | null =
      source.acquire({ ...request, evaluation: { type: "range", start, end } });
    assert.ok(lease);
    try {
      assert.equal(lease.production!.frames, 120);
      return lease.production!.segments.map((segment: IAutoMovieExportSource.ISegment): (string | number)[] =>
        [segment.binding!.shot, segment.binding!.origin, segment.start, segment.end]);
    } finally {
      lease.release();
    }
  }
  assert.deepEqual(segments(0, 120), [["a", 0, 0, 48], ["b", 36, 36, 84], ["c", 96, 96, 120]]);
  assert.deepEqual(segments(40, 44), [["a", 0, 40, 44], ["b", 36, 40, 44]]);
  assert.deepEqual(segments(84, 96), []);
  events.length = 0;
  assert.deepEqual(segments(50, 60), [["b", 36, 50, 60]]);
  assert.deepEqual(events, ["acquire", "advance-0", "stage-1", "release"]);
  // A range outside the transition is delivered as any other.
  const delivery: IAutoMovieExportDelivery = await deliver(source, { type: "frame", frame: 60 });
  assert.deepEqual(delivery.files.map((file: IAutoMovieExportFile): string => file.name),
    ["shot-36/scene.glb", "timeline.json"]);
});

test("releases failed captures once and reports occurrence-specific losses", (): void => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  const lease: AutoMovieRenderExport.IPin<number> = props.acquire(request)!;
  const cause: Error = new Error("stage failed");
  const broken: IAutoMovieExportSource = prepare({
    ...props, acquire: (): AutoMovieRenderExport.IPin<number> => ({
      ...lease, stage(): never { throw cause; },
    }),
  });
  assert.throws((): unknown => broken.acquire(request), (error: unknown): boolean => error === cause);
  assert.deepEqual(events, ["acquire", "advance-0", "release"]);
  const source: IAutoMovieExportSource = prepare({
    ...props, acquire: (): AutoMovieRenderExport.IPin<number> => {
      const pin: AutoMovieRenderExport.IPin<number> = props.acquire(request)!;
      return {
        ...pin,
        stage(entry: AutoMovieRenderExport.IEntry, opening: number): AutoMovieRenderExport.IStage {
          return {
            ...pin.stage(entry, opening),
            outcomes: [{
              source: ["track", "titles"], status: "unsupported", feature: "text", destination: null,
              evidence: [{ type: "unknown", metric: null, reason: "No editable title track." }],
            }],
          };
        },
      };
    },
  });
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source });
  assert.ok(result.success);
  result.value.dispose();
  assert.deepEqual((result.warnings ?? []).map(({ kind, path, value }: IAutoMovieExportError): unknown[] => [kind, path, value]),
    [["loss", '["shot","1","track","titles"]', "text"]]);
  assert.deepEqual(events.slice(3), ["acquire", "advance-0", "stage-1", "release"]);
});

test("skips stage work on refused captures and observes replacement before preview", async (): Promise<void> => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  let revision: string = "one";
  let captureBytes: number = 257;
  const source: IAutoMovieExportSource = prepare({
    ...props,
    acquire(options: IAutoMovieExportProduction): AutoMovieRenderExport.IPin<number> {
      return {
        ...props.acquire(options)!, captureBytes,
        get revision(): string { return revision; },
      };
    },
  });
  const refused: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map((error: IAutoMovieExportError): string => error.path), ["captureBytes"]);
  assert.deepEqual(events, ["acquire", "release"]);
  captureBytes = 256;
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source });
  assert.ok(result.success);
  revision = "two";
  const preview: Awaited<ReturnType<typeof result.value.prepare>> = await result.value.prepare();
  assert.ok(!preview.success);
  assert.deepEqual(preview.errors.map((error: IAutoMovieExportError): string => error.path), ["revision"]);
  result.value.dispose();
  assert.deepEqual(events.slice(2), ["acquire", "advance-0", "stage-1", "release"]);
});

test("collects both invalid rate terms without deriving frame positions", (): void => {
  const events: string[] = [];
  const result: ReturnType<typeof AutoMovieRenderExport.prepareProduction<number>> =
    AutoMovieRenderExport.prepareProduction({
      ...film(events), frameRate: { numerator: NaN, denominator: 0 },
    });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieExportError): string => error.path),
    ["frameRate.numerator", "frameRate.denominator"]);
  assert.deepEqual(events, []);
});

test("binds exact film and playback frame identities without snapping fractional cuts", (): void => {
  const events: string[] = [];
  const props: AutoMovieRenderExport.IProduction<number> = film(events);
  const fps: number = 24000 / 1001;
  for (const played of [9 / fps, 9009 / 24000]) {
    const source: IAutoMovieExportSource = prepare({
      ...props,
      timeline: {
        entries: [
          { entry: 0, shot: "repeat", start: 0, played, offset: 1 },
          { entry: 1, shot: "repeat", start: played, played: 7 / fps, offset: 2, playbackRate: 2 },
        ],
        runtime: played + 7 / fps,
      },
    });
    const lease: IAutoMovieExportSource.IGeneration | null = source.acquire({
      ...request, evaluation: { type: "range", start: 8, end: 11 },
    });
    assert.ok(lease);
    try {
      assert.deepEqual(lease.production, {
        id: "film", frames: 16, frameRate: { numerator: 24000, denominator: 1001 },
        segments: [
          {
            start: 8, end: 9, scene: "stage",
            binding: {
              shot: "repeat", origin: 0, outputStartSeconds: 0, sourceStartSeconds: 1, rate: 1,
              camera: "eye", aspectRatio: 2, clip: "0", topology: "constant",
            },
          },
          {
            start: 9, end: 11, scene: "stage",
            binding: {
              shot: "repeat", origin: 9, outputStartSeconds: played, sourceStartSeconds: 2, rate: 2,
              camera: "eye", aspectRatio: 2, clip: "9", topology: "constant",
            },
          },
        ],
      });
    } finally {
      lease.release();
    }
  }
  const ambiguous: number = 9007199254720993 / 24;
  assert.ok(ambiguous === 9007199254720992 / 24 || ambiguous === 9007199254720994 / 24);
  for (const [played, denominator] of [
    [9.5 / fps, 1001], [9009 / 24000 + 2 ** -54, 1001], [ambiguous, 1],
  ] as const) {
    const result: ReturnType<typeof AutoMovieRenderExport.prepareProduction<number>> =
      AutoMovieRenderExport.prepareProduction({
        ...props, frameRate: { numerator: denominator === 1 ? 24 : 24000, denominator },
        timeline: {
          entries: [{ entry: 0, shot: "repeat", start: 0, played, offset: 0 }],
          runtime: played,
        },
      });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error: IAutoMovieExportError): string => error.path),
      ["timeline.entries[0].played"]);
  }
});

test("rejects an accumulated closing instant that aliases the following frame", (): void => {
  const events: string[] = [];
  const origin: number = 9007199254720002;
  const first: number = origin / 24;
  const last: number = 1 / 24;
  const timeline: IAutoMoviePlaybackTimeline = {
    entries: [
      { entry: 0, shot: "repeat", start: 0, played: first, offset: 0 },
      { entry: 1, shot: "repeat", start: first, played: last, offset: 0 },
    ],
    runtime: first + last,
  };
  assert.equal(timeline.runtime, (origin + 2) / 24);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const rate = { numerator: 24, denominator: 1 };
    assert.equal(compiler.film.clock.frameCount(first, rate, "exact").value, origin);
    assert.equal(compiler.film.clock.frameCount(last, rate, "exact").value, 1);
    assert.notEqual(compiler.film.clock.frameCount(timeline.runtime, rate, "exact").value, origin + 1);
  } finally {
    compiler.close();
  }
  const result: ReturnType<typeof AutoMovieRenderExport.prepareProduction<number>> =
    AutoMovieRenderExport.prepareProduction({
      ...film(events), timeline, frameRate: { numerator: 24, denominator: 1 },
    });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error: IAutoMovieExportError): string => error.path), ["timeline.runtime"]);
  assert.deepEqual(events, []);
});

test("charges endpoint limits only for continuous intervals across cuts", async (): Promise<void> => {
  const samples: string[] = [];
  const source: IAutoMovieExportSource = prepare(film([], samples));
  for (const budget of [5, 6]) {
    samples.length = 0;
    const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request: {
        ...request, evaluation: { type: "range", start: 0, end: 6 },
        limits: { ...request.limits, samples: budget },
      },
      source,
    });
    assert.ok(result.success);
    const preview: Awaited<ReturnType<typeof result.value.prepare>> = await result.value.prepare();
    if (preview.success) preview.value.dispose();
    assert.equal(preview.success, budget === 6);
    if (!preview.success)
      assert.deepEqual(preview.errors.map((error: IAutoMovieExportError): string => error.path),
        ["limits.samples"]);
    assert.deepEqual(samples,
      ["0:at", "1:at", "1:after", "1:at", "1:before", "2:at"].slice(0, budget));
  }
});

test("uses the playback side of an interior step before and after a prior cut", async (): Promise<void> => {
  const rate = { numerator: 24000, denominator: 1001 };
  const cut: number = 9009 / 24000;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const clock = compiler.film.clock;
    const span: number = clock.seconds(12, rate).value!;
    for (const origin of [0, 9]) {
      const start: number = clock.seconds(origin, rate).value!;
      const base: AutoMovieRenderExport.IProduction<number> = film([]);
      const timeline: IAutoMoviePlaybackTimeline = {
        entries: [{
          shot: "repeat", entry: origin === 0 ? 0 : 1, offset: 0, start, played: span,
        }],
        runtime: start + span,
      };
      if (origin)
        timeline.entries.unshift({ entry: 0, shot: "repeat", start: 0, played: start, offset: 0 });
      const observed: number[] = [];
      const source: IAutoMovieExportSource = prepare({
        ...base, timeline,
        acquire(options: IAutoMovieExportProduction): AutoMovieRenderExport.IPin<number> {
          const pin: AutoMovieRenderExport.IPin<number> = base.acquire(options)!;
          return {
            ...pin,
            stage(entry: AutoMovieRenderExport.IEntry, opening: number): AutoMovieRenderExport.IStage {
              const stage: AutoMovieRenderExport.IStage = pin.stage(entry, opening);
              return {
                ...stage,
                clip: {
                  id: "step", duration: span,
                  channels: [{
                    source: ["scene", "stage", "placement", "prop"],
                    path: "translation", interpolation: "STEP", times: [0, cut, span],
                  }],
                  sample(seconds: number): number[][] {
                    observed.push(seconds);
                    return [[seconds < cut ? 1 : 2, 0, 0]];
                  },
                },
              };
            },
          };
        },
      });
      const frame: number = origin + 9;
      const output: IAutoMovieExportDelivery = await deliver(source, { type: "frame", frame });
      const actual: number = clock.seconds(frame, rate, origin, timeline.entries.at(-1)!.start).value!;
      assert.deepEqual(observed, [actual]);
      assert.equal(actual < cut, origin === 9);
      const address: IAutoMovieExportOutcome | undefined = output.report.outcomes.find(
        (item: IAutoMovieExportOutcome): boolean => item.feature === "animation" && item.status === "baked",
      );
      assert.ok(address?.destination);
      const glb: Uint8Array = output.files[0]!.bytes;
      const length: number = new DataView(glb.buffer, glb.byteOffset).getUint32(12, true);
      const document: unknown = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + length)));
      const translation: unknown = address.destination.pointer.split("/").slice(1).reduce(
        (value: unknown, key: string): unknown => (value as Record<string, unknown>)[key], document,
      );
      assert.deepEqual(translation, [origin === 9 ? 1 : 2, 0, 0]);
    }
  } finally {
    compiler.close();
  }
});
