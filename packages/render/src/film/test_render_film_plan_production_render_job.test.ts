import { AutoMovieIngestAudio } from "@automovie/ingest";
import type {
  IAutoMovieCompiledFilmEffect,
  IAutoMovieFilmTimeline,
  IAutoMovieProductionAudioAssetIdentity,
  IAutoMovieProductionDesign,
  IAutoMovieProductionRenderJobPlan,
  IAutoMovieProductionRenderRuntimeIdentity,
} from "@automovie/interface";
import { AutoMovieRenderFilm } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { filmEffectRefusal } from "../../../../tooling/test-runner/src/support/engine/filmEffectRefusal";
import { filmEffectTimeline } from "../../../../tooling/test-runner/src/support/engine/filmEffectTimeline";
import { materializedFilmEffects } from "../../../../tooling/test-runner/src/support/engine/materializedFilmEffects";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { GRAPHICS_FIXTURE } from "../../../../tooling/test-runner/src/support/render/GRAPHICS_FIXTURE";
import { resealFilmEffect } from "../../../../tooling/test-runner/src/support/engine/resealFilmEffect";

const SHOT_DIGEST: `sha256:${string}` = `sha256:${"e".repeat(64)}` as const;

/** The 48-frame, 24 fps effect fixture film, owned by production `production`. */
function timeline(
  audio: IAutoMovieFilmTimeline["tracks"]["audio"] = [],
): IAutoMovieFilmTimeline {
  const base: IAutoMovieFilmTimeline = filmEffectTimeline();
  return {
    ...base,
    id: "production",
    tracks: { ...base.tracks, audio },
  };
}

/** A 2-second, 16 x 16 production with one deliverable of every listed kind. */
function production(
  deliverables: IAutoMovieProductionDesign["deliverables"] = [
    { id: "feature", kind: "feature", required: true },
    { id: "depth", kind: "guide-pass", pass: "depth", required: true },
    { id: "captions", kind: "captions", required: true },
  ],
): IAutoMovieProductionDesign {
  return {
    id: "production",
    title: "Plan",
    logline: "A render plan fixture.",
    targetRuntimeSeconds: 2,
    visualDelivery: "deterministic",
    frameFormat: { width: 16, height: 16, fps: 24, colorSpace: "srgb" },
    artDirection: {
      style: "primitive-3d",
      palette: ["#000000"],
      silhouettePriority: "Keep the subject readable.",
      scaleGrammar: "Primitives keep their real size.",
    },
    deliverables,
  };
}

const runtimeIdentity = (): IAutoMovieProductionRenderRuntimeIdentity => ({
  protocolVersion: "automovie.production-render-runtime.v3",
  sourceDigest: `sha256:${"a".repeat(64)}`,
  dialogueRuntimeIdentity: null,
  capture: {
    protocolVersion: "automovie.capture-runtime.v2",
    playwright: { package: "playwright", version: "1.55.0" },
    runtimeClosure: {
      protocolVersion: "automovie.capture-runtime-closure.v1",
      contentDigest: `sha256:${"b".repeat(64)}`,
      packages: [],
      browserSupport: {
        status: "system-channel-unsealed",
        source: "system-channel",
      },
    },
    browser: {
      product: "chromium",
      version: "140.0.0",
      revision: null,
      source: "system-channel",
      executableDigest: null,
    },
    platform: { os: "linux", arch: "x64" },
    mode: { headless: "chromium", deviceScaleFactor: 1 },
    graphics: GRAPHICS_FIXTURE,
  },
  encoder: {
    package: "h264-mp4-encoder",
    version: "1.0.12",
    closureDigest: `sha256:${"d".repeat(64)}`,
    codec: "h264",
    arguments: { quantizationParameter: 20, speed: 4, groupOfPictures: 24 },
  },
});

/** A 48 kHz stereo placeholder stem holding `sourceFrames` sample frames. */
function stem(sourceFrames: number): IAutoMovieProductionAudioAssetIdentity {
  return {
    kind: "placeholder-audio-stem",
    path: "audio/stem.wav",
    digest: `sha256:${"f".repeat(64)}`,
    durationSeconds: sourceFrames / 48_000,
    sourceFrames,
    sampleRate: 48_000,
    channels: 2,
  };
}

/** One cue playing the whole 48-frame stem from frame 0. */
const CUE: IAutoMovieFilmTimeline["tracks"]["audio"][number] = {
  id: "cue",
  asset: "audio/stem.wav",
  sourceDurationFrames: 48,
  sourceOffsetFrame: 0,
  startFrame: 0,
  durationFrames: 48,
  gain: 1,
  fadeInFrames: 0,
  fadeOutFrames: 0,
  bus: "music",
};

/**
 * The production render planner partitions one edit into content-addressed
 * chunks and refuses inputs that are not current for that edit.
 *
 * Expected ranges, slots and frame counts follow from the planner's contract:
 * output frames are the timeline length divided by the tier step, ranges are
 * consecutive `chunkFrames` slices, each moving deliverable gets one chunk per
 * range keyed `<production>:<tier>:<deliverable>:<pass>:<index>`, and a caption
 * deliverable gets none. Chunk id bytes are owned by
 * `test_render_plan_chunk_digest_parity`; here ids are only compared with each
 * other.
 *
 * Scenarios:
 *
 * 1. A final plan of the 48-frame film at 20 frames per chunk has ranges 0-20,
 *    20-40 and 40-48 for the feature (beauty) and the depth guide, no caption
 *    chunks, frames that show the one shot, distinct ids per deliverable and
 *    range, and the same ids when planned again.
 * 2. A proxy at half scale and step 2 plans 24 output frames at 8 x 8 and 12 fps,
 *    sampling timeline frames 0, 2, 4 and so on, with ranges 0-20 and 20-24.
 * 3. A guide deliverable without a pass renders the caller's legacy pass, or
 *    `pose` when none is given, and two distinct legacy passes are refused.
 * 4. The effect runtimes must be the timeline's whole current population for this
 *    production: a truncated population is refused as invalid and a runtime
 *    resealed under another production is refused as stale.
 * 5. An audio cue joins its asset by path and must name exactly the asset's sample
 *    count; one sample short and a missing asset are both refused, as is a shot
 *    without a source digest.
 * 6. The planner retains decoded metadata from all eight WAVE source forms and
 *    refuses mismatched encoding, speakers, masks, matrix or frame counts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Plans content-addressed chunks at final and proxy tiers and checks effect and audio inputs against the current production.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the planner on prepared film, guides, captions, current and stale effects, and audio with exact or missing sample coverage.
 * @evidence contracts/development/testing.md#independent-expectations A 48-frame edit gives ranges 0–20, 20–40 and 40–48. Half scale and step two independently imply 24 frames and an 8 × 8 raster. ID assertions cover uniqueness and repeatability.
 */
export function test_render_film_plan_production_render_job(): void {
  const final: IAutoMovieProductionRenderJobPlan = plan();
  TestValidator.equals(
    "a final plan partitions both moving deliverables into the same ranges",
    {
      totalFrames: final.totalFrames,
      chunks: final.chunks.map(
        (
          chunk: IAutoMovieProductionRenderJobPlan["chunks"][number],
        ): {
          slot: string;
          kind: typeof chunk.kind;
          pass: typeof chunk.pass;
          range: number[];
          frames: number;
        } => ({
          slot: chunk.slot,
          kind: chunk.kind,
          pass: chunk.pass,
          range: [chunk.frameStart, chunk.frameEndExclusive],
          frames: chunk.frames.length,
        }),
      ),
    },
    {
      totalFrames: 48,
      chunks: [
        chunk("feature", "feature", "beauty", 0, 0, 20),
        chunk("feature", "feature", "beauty", 1, 20, 40),
        chunk("feature", "feature", "beauty", 2, 40, 48),
        chunk("depth", "guide-pass", "depth", 0, 0, 20),
        chunk("depth", "guide-pass", "depth", 1, 20, 40),
        chunk("depth", "guide-pass", "depth", 2, 40, 48),
      ],
    },
  );
  TestValidator.equals(
    "every planned frame shows the fixture's one shot",
    final.chunks.every(
      (chunk: IAutoMovieProductionRenderJobPlan["chunks"][number]): boolean =>
        chunk.frames.every((frame: (typeof chunk.frames)[number]): boolean =>
          frame.layers.every(
            (layer: (typeof frame.layers)[number]): boolean =>
              layer.shot === "shot",
          ),
        ),
    ),
    true,
  );
  TestValidator.equals(
    "ids are distinct per deliverable and range and stable across plans",
    {
      distinct: new Set(
        final.chunks.map(
          (
            chunk: IAutoMovieProductionRenderJobPlan["chunks"][number],
          ): string => chunk.id,
        ),
      ).size,
      repeated: plan().chunks.map(
        (chunk: IAutoMovieProductionRenderJobPlan["chunks"][number]): string =>
          chunk.id,
      ),
    },
    {
      distinct: 6,
      repeated: final.chunks.map(
        (chunk: IAutoMovieProductionRenderJobPlan["chunks"][number]): string =>
          chunk.id,
      ),
    },
  );

  const proxy: IAutoMovieProductionRenderJobPlan = plan({
    tier: { kind: "proxy", resolutionScale: 0.5, frameStep: 2 },
  });
  TestValidator.equals(
    "a proxy decimates frames and halves the raster",
    {
      totalFrames: proxy.totalFrames,
      frameFormat: [
        proxy.frameFormat.width,
        proxy.frameFormat.height,
        proxy.frameFormat.fps,
      ],
      ranges: proxy.chunks
        .filter(
          (
            chunk: IAutoMovieProductionRenderJobPlan["chunks"][number],
          ): boolean => chunk.kind === "feature",
        )
        .map(
          (
            chunk: IAutoMovieProductionRenderJobPlan["chunks"][number],
          ): number[] => [chunk.frameStart, chunk.frameEndExclusive],
        ),
      timelineFrames: proxy.chunks[0]!.frames.slice(0, 3).map(
        (
          frame: IAutoMovieProductionRenderJobPlan["chunks"][number]["frames"][number],
        ): number[] => [frame.globalFrame, frame.timelineFrame],
      ),
      slot: proxy.chunks[0]!.slot,
    },
    {
      totalFrames: 24,
      frameFormat: [8, 8, 12],
      ranges: [
        [0, 20],
        [20, 24],
      ],
      timelineFrames: [
        [0, 0],
        [1, 2],
        [2, 4],
      ],
      slot: "production:proxy:feature:beauty:0",
    },
  );

  const legacy: IAutoMovieProductionDesign = production([
    { id: "guide", kind: "guide-pass", required: true },
  ]);
  TestValidator.equals(
    "a guide deliverable without a pass renders the legacy pass",
    {
      declared: plan({ production: legacy, guidePasses: ["normal"] }).chunks[0]!
        .pass,
      defaulted: plan({ production: legacy }).chunks[0]!.pass,
      twoPasses: throwsError(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({ production: legacy, guidePasses: ["normal", "mask"] }),
        "exactly one declared pass",
      ),
    },
    { declared: "normal", defaulted: "pose", twoPasses: true },
  );

  const film: IAutoMovieFilmTimeline = timeline();
  const effects: IAutoMovieCompiledFilmEffect[] = materializedFilmEffects(film);
  TestValidator.equals(
    "the effect runtimes must be the whole current population",
    {
      truncated: filmEffectRefusal(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({ effects: effects.slice(0, 1) }),
      ),
      foreign: filmEffectRefusal(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({
            effects: [
              effects[0]!,
              resealFilmEffect(
                effects[1]!,
                (
                  draft: Parameters<Parameters<typeof resealFilmEffect>[1]>[0],
                ): void => {
                  draft.production = "other";
                },
              ),
            ],
          }),
      ),
    },
    {
      truncated: "film-effect-runtime-invalid",
      foreign: "film-effect-runtime-stale",
    },
  );

  const scored: IAutoMovieFilmTimeline = timeline([CUE]);
  TestValidator.equals(
    "an audio cue must name its asset's exact sample count",
    {
      exact: plan({ timeline: scored, audioAssets: [stem(96_000)] }).tracks
        .audioAssets.length,
      short: throwsError(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({ timeline: scored, audioAssets: [stem(95_999)] }),
        'Audio cue "cue"',
      ),
      missing: throwsError(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({ timeline: scored, audioAssets: [] }),
        'Audio cue "cue"',
      ),
      unsourcedShot: throwsError(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({ sourceFingerprints: {} }),
        'shot "shot" without one current builder-owned source fingerprint',
      ),
    },
    { exact: 1, short: true, missing: true, unsourcedShot: true },
  );

  const sources: readonly IWaveFixture[] = [
    { codec: 1, channels: 1, extensible: false, sampleRate: 48_000 },
    { codec: 1, channels: 2, extensible: false, sampleRate: 24_000 },
    { codec: 3, channels: 1, extensible: false, sampleRate: 24_000 },
    { codec: 3, channels: 2, extensible: false, sampleRate: 48_000 },
    { codec: 1, channels: 1, extensible: true, sampleRate: 48_000 },
    { codec: 1, channels: 2, extensible: true, sampleRate: 24_000 },
    { codec: 3, channels: 1, extensible: true, sampleRate: 24_000 },
    { codec: 3, channels: 2, extensible: true, sampleRate: 48_000 },
  ];
  const waves: IWaveAsset[] = sources.map(wave);
  TestValidator.equals(
    "all admitted source declarations and processing modes survive planning",
    plan({ audioAssets: waves }).tracks.audioAssets,
    waves,
  );
  TestValidator.equals(
    "the input bytes determine the matrix shape and conversion",
    waves.slice(0, 4).map((asset: IWaveAsset) => asset.processing.kind),
    ["copy", "downmix-resample", "resample", "downmix"],
  );

  const mono: IWaveAsset = waves[0]!;
  const impossibleByteRate: number = 0x80000000;
  const badWires: readonly unknown[] = [
    { ...mono, sourceFormat: { ...mono.sourceFormat, containerBits: 32 } },
    {
      ...mono,
      sourceFormat: {
        ...mono.sourceFormat,
        layout: { ...mono.sourceFormat.layout, speakers: ["front-left"] },
      },
    },
    {
      ...mono,
      sourceFormat: {
        ...mono.sourceFormat,
        layout: { ...mono.sourceFormat.layout, mask: 0x4 },
      },
    },
    { ...mono, processing: { ...mono.processing, matrix: [[]] } },
    { ...mono, sourceFrames: 1.5, durationSeconds: 1.5 / mono.sampleRate },
    {
      ...mono,
      sampleRate: impossibleByteRate,
      durationSeconds: 1 / impossibleByteRate,
      sourceFormat: { ...mono.sourceFormat, sampleRate: impossibleByteRate },
      processing: { ...mono.processing, kind: "resample" },
    },
    stem(Number.MAX_SAFE_INTEGER + 1),
  ];
  TestValidator.predicate(
    "incompatible WAVE metadata and non-integral source extents are refused",
    badWires.every((asset: unknown): boolean =>
      throwsError(
        (): IAutoMovieProductionRenderJobPlan =>
          plan({
            audioAssets: [asset as IAutoMovieProductionAudioAssetIdentity],
          }),
        "has invalid identity",
      ),
    ),
  );
}

type IPlanProps = Parameters<typeof AutoMovieRenderFilm.planProductionJob>[0];

function plan(
  overrides: Partial<IPlanProps> = {},
): IAutoMovieProductionRenderJobPlan {
  const film: IAutoMovieFilmTimeline = overrides.timeline ?? timeline();
  return AutoMovieRenderFilm.planProductionJob({
    timeline: film,
    effects: materializedFilmEffects(film),
    production: production(),
    runtimeIdentity: runtimeIdentity(),
    sourceFingerprints: { shot: SHOT_DIGEST },
    audioAssets: [],
    chunkFrames: 20,
    ...overrides,
  });
}

interface IWaveFixture {
  codec: 1 | 3;
  channels: 1 | 2;
  extensible: boolean;
  sampleRate: number;
}

type IWaveAsset = Extract<
  IAutoMovieProductionAudioAssetIdentity,
  { kind: "wave" }
>;

function wave(fixture: IWaveFixture, index: number): IWaveAsset {
  const bits: number = fixture.codec === 1 ? 16 : 32;
  const stride: number = (fixture.channels * bits) / 8;
  const dataHeader: number = fixture.extensible ? 60 : 36;
  const bytes: Uint8Array = new Uint8Array(dataHeader + 8 + stride);
  const view: DataView = new DataView(bytes.buffer);
  const ascii: TextEncoder = new TextEncoder();
  bytes.set(ascii.encode("RIFF"), 0);
  view.setUint32(4, bytes.length - 8, true);
  bytes.set(ascii.encode("WAVEfmt "), 8);
  view.setUint32(16, fixture.extensible ? 40 : 16, true);
  view.setUint16(20, fixture.extensible ? 0xfffe : fixture.codec, true);
  view.setUint16(22, fixture.channels, true);
  view.setUint32(24, fixture.sampleRate, true);
  view.setUint32(28, fixture.sampleRate * stride, true);
  view.setUint16(32, stride, true);
  view.setUint16(34, bits, true);
  if (fixture.extensible) {
    view.setUint16(36, 22, true);
    view.setUint16(38, bits, true);
    view.setUint32(40, fixture.channels === 1 ? 0x4 : 0x3, true);
    bytes.set(
      [
        fixture.codec,
        0,
        0,
        0,
        0,
        0,
        0x10,
        0,
        0x80,
        0,
        0,
        0xaa,
        0,
        0x38,
        0x9b,
        0x71,
      ],
      44,
    );
  }
  bytes.set(ascii.encode("data"), dataHeader);
  view.setUint32(dataHeader + 4, stride, true);

  const path: string = `audio/source-${index}.wav`;
  const decoded: ReturnType<typeof AutoMovieIngestAudio.decodeAsset> =
    AutoMovieIngestAudio.decodeAsset({ bytes, path, sampleRate: 48_000 });
  return {
    kind: "wave",
    path,
    digest: `sha256:${"f".repeat(64)}`,
    durationSeconds: decoded.durationSeconds,
    sourceFrames: decoded.sourceFrames,
    sampleRate: decoded.sourceSampleRate,
    channels: decoded.sourceChannels,
    sourceFormat: decoded.sourceFormat,
    processing: decoded.processing,
  };
}

/** The expected summary of one planned chunk of `end - start` frames. */
function chunk(
  deliverable: string,
  kind: "feature" | "guide-pass",
  pass: "beauty" | "depth",
  index: number,
  start: number,
  end: number,
): {
  slot: string;
  kind: "feature" | "guide-pass";
  pass: "beauty" | "depth";
  range: number[];
  frames: number;
} {
  return {
    slot: `production:final:${deliverable}:${pass}:${index}`,
    kind,
    pass,
    range: [start, end],
    frames: end - start,
  };
}
