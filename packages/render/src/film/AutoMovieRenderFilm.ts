import {
  AutoMovieEngineCanonicalJson,
  AutoMovieEngineEditorial,
  AutoMovieEngineEffect,
  AutoMovieEngineFilmEffectRuntimeError,
  AutoMovieEnginePhysicalGeometry,
  AutoMovieEngineProduction,
  AutoMovieEngineRenderTarget,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieGuidePass,
  IAutoMovieCompiledFilmEffect,
  IAutoMovieDialogueMouths,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieFilmTimeline,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePlanProductionRenderJobProps,
  IAutoMoviePlaybackEvent,
  IAutoMovieProductionAudioAssetIdentity,
  IAutoMovieProductionDeliverable,
  IAutoMovieProductionDesign,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionRenderChunk,
  IAutoMovieProductionRenderFrame,
  IAutoMovieProductionRenderJobPlan,
  IAutoMovieProductionRenderTier,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderCaption } from "../caption/AutoMovieRenderCaption";
import { AutoMovieRenderDraw } from "../draw/AutoMovieRenderDraw";
import type { AutoMovieRenderDrawSubjects } from "../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawScene } from "../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../draw/IAutoMovieRenderDrawSubject";
import { stockDrawInspectors } from "../internal/draw-session/stockDrawInspectors";
import type { IAutoMovieRenderFilm } from "./IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";
import { assertSingleGuidePass } from "../internal/production-admission/assertSingleGuidePass";
import { clampProductionSeconds } from "../internal/production-scheduling/clampProductionSeconds";
import { inspectFilmProduction } from "../internal/production-admission/inspectFilmProduction";
import { normalizeAudioAssets } from "../internal/production-admission/normalizeAudioAssets";
import { normalizeRenderTier } from "../internal/production-scheduling/normalizeRenderTier";
import { prepareMarkFilmProduction } from "../internal/production-admission/prepareMarkFilmProduction";
import { resolveProductionRenderTierFrameFormat } from "../internal/production-scheduling/resolveProductionRenderTierFrameFormat";
import { traceFilmPath } from "../internal/production-scheduling/traceFilmPath";
import { validDigest } from "../internal/production-admission/validDigest";

/** Public operations for Auto Movie Render Film. */
export namespace AutoMovieRenderFilm {
  /**
   * Wrap a named film for playback, capture and delivery through the same draw
   * subject. Each mount owns a fresh scene. Placement and film readers share
   * the film's closed time interval, and shot placement keeps the original
   * shot-local second. When supplied, `readVerdicts` reads a mounted human
   * performance once across capture and delivery samples.
   */
  export function subject<VerdictSource>(
    name: string,
    film: IAutoMovieRenderFilm<VerdictSource>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): IAutoMovieRenderDrawSubject {
    return {
      create: async (): Promise<IAutoMovieRenderDrawScene> => {
        const geometry: Awaited<
          ReturnType<typeof AutoMovieEnginePhysicalGeometry.prepare>
        > = await AutoMovieEnginePhysicalGeometry.prepare();
        const production: IAutoMovieRenderFilmProduction<VerdictSource> =
          await film.create();
        const playback: IAutoMovieRenderFilmProduction<VerdictSource>["playback"] =
          production.playback;
        let playedCues: IAutoMoviePlaybackEvent[] | undefined;
        if (playback?.shots !== undefined) {
          try {
            playedCues = AutoMovieEngineEditorial.sequenceEventTimeline(
              playback.sequence,
              [...playback.shots],
            );
          } catch (error) {
            try {
              production.dispose();
            } catch (disposeError) {
              throw new AggregateError(
                [error, disposeError],
                "Played cue projection and film disposal both failed",
              );
            }
            throw error;
          }
        }
        // One reader per mount: a capture or delivery run reads the whole
        // performance once, and the viewer never asks.
        const readPerformance: (() => VerdictSource) | undefined =
          production.humanPerformance?.bind(production);
        let packet: IAutoMovieRenderFilmProduction.IVerdicts | undefined;
        const verdicts:
          | (() => IAutoMovieRenderFilmProduction.IVerdicts)
          | undefined =
          readPerformance === undefined || readVerdicts === undefined
            ? undefined
            : (): IAutoMovieRenderFilmProduction.IVerdicts =>
                (packet ??= readVerdicts(readPerformance()));
        function clamp(seconds: number): number {
          return clampProductionSeconds(seconds, film.durationSeconds);
        }
        const prepareMarks = prepareMarkFilmProduction(production);
        const inspectPlaced = (
          sample: IAutoMovieRenderDrawScene.IPlacedSample,
        ): IAutoMovieInspectionDiagnostics =>
          inspectFilmProduction({
            name,
            production,
            geometry,
            fps: film.fps,
            ...(verdicts === undefined ? {} : { verdicts }),
            sample,
          });
        const subject: IAutoMovieRenderDrawScene = {
          scene: production.scene,
          camera: production.camera,
          durationSeconds: film.durationSeconds,
          fps: film.fps,
          width: film.width ?? 1280,
          ...(production.delivery === undefined
            ? {}
            : { delivery: production.delivery }),
          ...(production.sound === undefined ? {} : { sound: production.sound }),
          ...(production.speak === undefined
            ? {}
            : {
                speak: (mouths: IAutoMovieDialogueMouths): void =>
                  production.speak!(mouths),
              }),
          ...(playback === undefined
            ? {}
            : {
                cut: playback.timeline,
                sequence: playback.sequence,
                ...(playback.discontinuities === undefined
                  ? {}
                  : { trailDiscontinuities: playback.discontinuities }),
              }),
          ...(playedCues === undefined ? {} : { playedCues }),
          // Every film reads its trails through the source, so a selected trail
          // keeps its exact clocks and projection for retained comparison even
          // without path walks.
          inspectMotionTrail: traceFilmPath(production.pathWalks ?? []),
          height: film.height ?? 720,
          markKinds: [
            ...(production.markKinds ?? []),
            ...(production.performance === undefined
              ? []
              : ["joint", "bone", "contact"]),
            ...(production.performance?.maximumArrowLength === undefined
              ? []
              : ["contact/clamped"]),
            ...(production.performance?.supports === undefined
              ? []
              : ["support/allocated", "support/shortfall"]),
          ],
          ...(production.views === undefined ? {} : { views: production.views }),
          ...(production.optics === undefined
            ? {}
            : {
                optics: (seconds: number): IAutoMovieFilmOptics =>
                  production.optics!(clamp(seconds)),
              }),
          ...(production.shading === undefined
            ? {}
            : {
                shading: (seconds: number): IAutoMovieFilmShading =>
                  production.shading!(clamp(seconds)),
              }),
          ...(production.beforeDraw === undefined
            ? {}
            : {
                beforeDraw: (
                  renderer: THREE.WebGLRenderer,
                  seconds: number,
                ): void => production.beforeDraw!(renderer, clamp(seconds)),
              }),
          inspectPlaced,
          marks: (seconds) => prepareMarks(() => true)(seconds),
          prepareMarks,
          seek: async (seconds: number): Promise<void> =>
            production.seek(clamp(seconds)),
          place: (seconds: number): void => production.seek(clamp(seconds)),
          ...(production.seekShot === undefined
            ? {}
            : {
                seekShot: async (
                  shot: string,
                  time: number,
                  seconds: number,
                ): Promise<void> =>
                  production.seekShot!(shot, time, clamp(seconds)),
              }),
          dispose: (): void => production.dispose(),
        };
        const softPropsAt: IAutoMovieRenderFilmProduction<VerdictSource>["softPropsAt"] =
          production.softPropsAt?.bind(production);
        const mounted: IAutoMovieRenderDrawScene =
          softPropsAt === undefined
            ? subject
            : AutoMovieRenderDraw.bindAutoMovieDrawSceneSoftProps(
                subject,
                (seconds: number): readonly IAutoMovieRenderSoftPropFrame[] =>
                  softPropsAt(clamp(seconds)),
              );
        // Only the stock observer with its automatic layers and checks may
        // serve a second draw from the same settled placement.
        if (
          production.inspectPlaced === undefined &&
          production.inspectionLayers === undefined &&
          production.inspectionChecks === undefined
        )
          stockDrawInspectors.set(mounted, inspectPlaced);
        return mounted;
      },
    };
  }

  /**
   * Build the subject factory a production's `src/subjects.ts` exports. Each
   * key selects that film in any host. The optional verdict reader applies to
   * every film that supplies a human performance.
   */
  export function subjects<VerdictSource>(
    films: Readonly<Record<string, IAutoMovieRenderFilm<VerdictSource>>>,
    readVerdicts?: (
      source: VerdictSource,
    ) => IAutoMovieRenderFilmProduction.IVerdicts,
  ): AutoMovieRenderDrawSubjects {
    return (): Readonly<Record<string, IAutoMovieRenderDrawSubject>> =>
      Object.fromEntries(
        Object.entries(films).map(
          ([name, film]: [string, IAutoMovieRenderFilm<VerdictSource>]): [
            string,
            IAutoMovieRenderDrawSubject,
          ] => [name, subject(name, film, readVerdicts)],
        ),
      );
  }

  /** A film with no scene objects and a neutral background and camera. */
  export function empty(
    timing: Omit<IAutoMovieRenderFilm, "create">,
  ): IAutoMovieRenderFilm {
    return {
      ...timing,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => {
        const scene: THREE.Scene = new THREE.Scene();
        scene.background = new THREE.Color(0x17202c);
        const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
          45,
          (timing.width ?? 1280) / (timing.height ?? 720),
          0.1,
          100,
        );
        camera.position.set(0, 1.5, 5);
        camera.lookAt(0, 1, 0);
        return {
          scene,
          camera,
          seek: (): void => scene.updateMatrixWorld(true),
          dispose: (): void => {
            scene.clear();
          },
        };
      },
    };
  }

  /** Name one timeline segment occurrence for visual delivery identity. */
  export function productionVisualDeliveryOccurrence(
    segment: IAutoMovieFilmTimeline["segments"][number],
    index: number,
  ): string {
    return `occurrence:${index}:${segment.startFrame}-${segment.endFrame}:${segment.shot}`;
  }

  /**
   * Plan the content-addressed render chunks and publication tracks of one
   * production edit at one tier.
   *
   * The tier, which defaults to final, decimates the timeline by `frameStep`
   * and projects the raster; output frames are partitioned into ranges of at
   * most `chunkFrames`, and every feature and guide-pass deliverable gets one
   * chunk per range, in declaration order. A feature renders `beauty`; a
   * guide-pass deliverable renders its declared `pass`, or, for a legacy record
   * without one, the single pass in `guidePasses`, which defaults to `pose`.
   * Each chunk id digests the edit, effect digests, tier, frame formats, range,
   * pass, runtime identity and the source digest of every shot the range
   * shows.
   *
   * Throws when `chunkFrames` is not a positive safe integer; a runtime,
   * compile or source digest is malformed or missing; the tier is inadmissible
   * or its raster is odd; the timeline's id, frame rate or runtime differs from
   * the production's, or its length is not a multiple of `frameStep`; the
   * effect runtimes are not exactly the timeline's current population for this
   * production, as an `AutoMovieEngineFilmEffectRuntimeError`; an audio asset
   * is invalid or a cue's asset is missing or holds another sample count; or a
   * guide pass is unknown or not single. The inputs are not changed.
   *
   * Current maintained callers are planner tests. This function does not
   * execute a render, authenticate supplied runtime or source digests, or
   * establish stored-plan currentness for an application scheduler.
   */
  export function planProductionJob(
    props: IAutoMoviePlanProductionRenderJobProps,
  ): IAutoMovieProductionRenderJobPlan {
    if (props.chunkFrames <= 0)
      throw new Error(
        `chunkFrames must be a positive safe integer, but was ${props.chunkFrames}.`,
      );
    if (validDigest(props.runtimeIdentity.sourceDigest) === false)
      throw new Error(
        "Render runtime sourceDigest must be one current SHA-256 content identity.",
      );
    if (
      props.runtimeIdentity.dialogueRuntimeIdentity !== null &&
      validDigest(props.runtimeIdentity.dialogueRuntimeIdentity) === false
    )
      throw new Error(
        "Render runtime dialogueRuntimeIdentity must be null or one current SHA-256 content identity.",
      );
    const tier: IAutoMovieProductionRenderTier = normalizeRenderTier(
      props.tier,
    );
    const frameFormat: IAutoMovieProductionDesign["frameFormat"] =
      resolveProductionRenderTierFrameFormat(
        props.production.frameFormat,
        tier,
      );
    const outputRate: IAutoMovieProductionFrameRate =
      AutoMovieEngineProduction.resolveProductionFrameRate(frameFormat);
    if (frameFormat.width % 2 !== 0 || frameFormat.height % 2 !== 0)
      throw new Error(
        "The production H.264 render adapter requires even width and height.",
      );
    const timelineRate: IAutoMovieProductionFrameRate =
      AutoMovieEngineProduction.resolveProductionFrameRate(props.timeline);
    const productionRate: IAutoMovieProductionFrameRate =
      AutoMovieEngineProduction.resolveProductionFrameRate(
        props.production.frameFormat,
      );
    if (
      props.production.id.trim().length === 0 ||
      props.timeline.id !== props.production.id ||
      validDigest(props.timeline.inputFingerprint) === false ||
      AutoMovieEngineProduction.equalProductionFrameRates(
        timelineRate,
        productionRate,
      ) === false ||
      props.production.targetRuntimeSeconds !==
        (props.timeline.totalFrames * productionRate.denominator) /
          productionRate.numerator
    )
      throw new Error(
        "The film edit differs from the production identity, frame clock, or runtime. Recompile before planning.",
      );
    if (props.timeline.totalFrames % tier.frameStep !== 0)
      throw new Error(
        `Render tier "${tier.kind}" frameStep ${tier.frameStep} does not divide the ${props.timeline.totalFrames}-frame edit. Choose a divisor so proxy and final have the same exact runtime.`,
      );
    const audioAssets: IAutoMovieProductionAudioAssetIdentity[] =
      normalizeAudioAssets(props.audioAssets);
    const assetsByPath: Map<string, IAutoMovieProductionAudioAssetIdentity> =
      new Map(
        audioAssets.map(
          (
            asset: IAutoMovieProductionAudioAssetIdentity,
          ): [string, IAutoMovieProductionAudioAssetIdentity] => [
            asset.path,
            asset,
          ],
        ),
      );
    for (const cue of props.timeline.tracks.audio) {
      // `sourceDurationFrames` is the cue's claim about the complete asset, so
      // it must land on exactly the asset's sample count at the asset's own rate;
      // the trim inside that duration is the mix's own refusal.
      const asset: IAutoMovieProductionAudioAssetIdentity | undefined =
        assetsByPath.get(cue.asset);
      if (
        asset === undefined ||
        asset.sourceFrames !==
          AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
            frame: cue.sourceDurationFrames,
            frameRate: timelineRate,
            ticksPerSecond: asset.sampleRate,
            rounding: "nearest",
          })
      )
        throw new Error(
          `Audio cue "${cue.id}" lacks one digest-, format-, and duration-verified source asset.`,
        );
    }
    const legacyGuidePass: Exclude<AutoMovieGuidePass, "beauty"> =
      assertSingleGuidePass(props.guidePasses ?? ["pose"]);
    const editFingerprint: string =
      AutoMovieEngineEffect.productionFilmEffectEditFingerprint(props.timeline);
    AutoMovieEngineEffect.verifyProductionFilmEffectPopulation({
      timeline: props.timeline,
      effects: props.effects,
    });
    for (const effect of props.effects)
      if (effect.production !== props.production.id)
        throw new AutoMovieEngineFilmEffectRuntimeError(
          "film-effect-runtime-stale",
          `Film effect runtime "${effect.effect.id}" belongs to production "${effect.production}", not "${props.production.id}".`,
        );
    const effectDigests: string[] = props.effects.map(
      (effect: IAutoMovieCompiledFilmEffect): string => effect.digest,
    );
    const frames: IAutoMovieProductionRenderFrame[] = Array.from(
      { length: props.timeline.totalFrames / tier.frameStep },
      (_: unknown, outputFrame: number): IAutoMovieProductionRenderFrame => {
        const timelineFrame: number = outputFrame * tier.frameStep;
        return {
          ...AutoMovieEngineProduction.sampleProductionRenderFrame(
            props.timeline,
            timelineFrame,
          ),
          globalFrame: outputFrame,
          timelineFrame,
          timeSeconds:
            (outputFrame * outputRate.denominator) / outputRate.numerator,
        };
      },
    );
    const moving: IMovingDeliverable[] = props.production.deliverables.filter(
      (
        deliverable: IAutoMovieProductionDeliverable,
      ): deliverable is IMovingDeliverable =>
        deliverable.kind === "feature" || deliverable.kind === "guide-pass",
    );
    const ranges: IRange[] = moving.length === 0
      ? []
      : partition(frames, props);
    const chunks: IAutoMovieProductionRenderChunk[] = [];
    for (const deliverable of moving) {
      const pass: AutoMovieGuidePass =
        deliverable.kind === "feature"
          ? "beauty"
          : deliverable.pass === undefined
            ? legacyGuidePass
            : assertSingleGuidePass([deliverable.pass]);
      ranges.forEach((range: IRange, index: number): void => {
        chunks.push({
          slot: `${props.production.id}:${tier.kind}:${deliverable.id}:${pass}:${index}`,
          id: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
            AutoMovieEngineCanonicalJson.canonicalize({
              protocol: "automovie.production-render-chunk.v4",
              production: props.production.id,
              tier,
              deliverable: deliverable.id,
              kind: deliverable.kind,
              editFingerprint,
              effects: effectDigests,
              sourceFrameFormat: props.production.frameFormat,
              frameFormat,
              frameStart: range.frameStart,
              frameEndExclusive: range.frameEndExclusive,
              pass,
              runtimeIdentity: props.runtimeIdentity,
              sources: range.sources,
            }),
          ),
          deliverable: deliverable.id,
          kind: deliverable.kind,
          pass,
          frameStart: range.frameStart,
          frameEndExclusive: range.frameEndExclusive,
          frames: range.frames,
        });
      });
    }
    return {
      version: 4,
      productionId: props.production.id,
      compileFingerprint: props.timeline.inputFingerprint,
      editFingerprint,
      runtimeIdentity: props.runtimeIdentity,
      tier,
      sourceFrameFormat: structuredClone(props.production.frameFormat),
      frameFormat,
      totalFrames: frames.length,
      chunkFrames: props.chunkFrames,
      chunks,
      tracks: {
        captions: AutoMovieRenderCaption.canonicalProductionWebVtt(
          props.timeline,
        ),
        audio: structuredClone(props.timeline.tracks.audio),
        audioAssets,
        effects: props.effects.map(
          (effect: IAutoMovieCompiledFilmEffect): IAutoMovieCompiledFilmEffect =>
            structuredClone(effect),
        ),
      },
    };
  }
}

/*
 * A deliverable that renders moving images, the only kind with chunks.
 */
type IMovingDeliverable = IAutoMovieProductionDeliverable & {
  kind: "feature" | "guide-pass";
};

/*
 * One output-frame range shared by every moving deliverable's chunk.
 */
interface IRange {
  frameStart: number;
  frameEndExclusive: number;
  frames: IAutoMovieProductionRenderFrame[];
  sources: Array<IRange.ISource>;
}

/** Named shapes of `IRange`. */
namespace IRange {
  export interface ISource {
    shot: string;
    digest: string;
  }
}

/*
 * Split the output frames into consecutive ranges of at most `chunkFrames` and
 * attach the code-unit-sorted source digest of every shot each range shows,
 * throwing for a shot without a valid digest.
 */
function partition(
  frames: IAutoMovieProductionRenderFrame[],
  props: IPartitionProps,
): IRange[] {
  const ranges: IRange[] = [];
  for (
    let frameStart: number = 0;
    frameStart < frames.length;
    frameStart += props.chunkFrames
  ) {
    const frameEndExclusive: number = Math.min(
      frameStart + props.chunkFrames,
      frames.length,
    );
    const range: IAutoMovieProductionRenderFrame[] = frames.slice(
      frameStart,
      frameEndExclusive,
    );
    const shots: Set<string> = new Set();
    for (const frame of range)
      for (const layer of frame.layers) shots.add(layer.shot);
    ranges.push({
      frameStart,
      frameEndExclusive,
      frames: range,
      sources: [...shots]
        .sort(AutoMovieEngineText.compareCodeUnits)
        .map((shot: string): { shot: string; digest: string } => {
          const digest: string | undefined = props.sourceFingerprints[shot];
          if (digest === undefined || validDigest(digest) === false)
            throw new Error(
              `Render range references shot "${shot}" without one current builder-owned source fingerprint.`,
            );
          return { shot, digest };
        }),
    });
  }
  return ranges;
}

interface IPartitionProps {
  chunkFrames: number;
  sourceFingerprints: Readonly<Record<string, string>>;
}
