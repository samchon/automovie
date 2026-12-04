import {
  AutoMovieEngineEditorial,
  AutoMovieEnginePlayback,
  AutoMovieEngineProduction,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  IAutoMovieBeatCaption,
  IAutoMovieCaptionEntry,
  IAutoMovieCaptionGraphemeRuntime,
  IAutoMovieCaptionGraphemeSegmentationIdentity,
  IAutoMovieCaptionLanguageIdentity,
  IAutoMovieCaptionReadabilityBoundary,
  IAutoMovieCaptionReadabilityMeasurement,
  IAutoMovieCaptionReadabilityOutcome,
  IAutoMovieCaptionReadabilityOutcomeEvaluated,
  IAutoMovieCaptionReadabilityProfile,
  IAutoMovieCaptionReadabilityReport,
  IAutoMovieCaptionSidecar,
  IAutoMovieFilmTimeline,
  IAutoMoviePlanCaptionSidecarProps,
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionFrameRate,
  IAutoMovieScript,
  IAutoMovieScriptNode,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";

import { screenplaySceneSlug } from "../internal/screenplay-layout/screenplaySceneSlug";
import { shotBeat } from "../shotBeat";
import { AutoMovieRenderScrub } from "../timing/AutoMovieRenderScrub";
import { canonicalizeCaptionText } from "../internal/caption-text/canonicalizeCaptionText";
import { captionLanguageComparisonKey } from "../internal/caption-text/captionLanguageComparisonKey";
import { serializeWebVttCueTextImplementation } from "../internal/caption-text/serializeWebVttCueTextImplementation";
import { serializeWebVttSingleLineTextImplementation } from "../internal/caption-text/serializeWebVttSingleLineTextImplementation";
import { webVttCaptionLanguage } from "../internal/caption-text/webVttCaptionLanguage";
import { webVttTime } from "../internal/caption-text/webVttTime";

const GRANDFATHERED_LANGUAGE_TAGS: ReadonlySet<string> = new Set([
  "art-lojban",
  "cel-gaulish",
  "en-gb-oed",
  "i-ami",
  "i-bnn",
  "i-default",
  "i-enochian",
  "i-hak",
  "i-klingon",
  "i-lux",
  "i-mingo",
  "i-navajo",
  "i-pwn",
  "i-tao",
  "i-tay",
  "i-tsu",
  "no-bok",
  "no-nyn",
  "sgn-be-fr",
  "sgn-be-nl",
  "sgn-ch-de",
  "zh-guoyu",
  "zh-hakka",
  "zh-min",
  "zh-min-nan",
  "zh-xiang",
]);

const ALPHA: RegExp = /^[A-Za-z]+$/u;

const ALPHANUMERIC: RegExp = /^[A-Za-z0-9]+$/u;

const DIGIT: RegExp = /^[0-9]+$/u;

/** Caption planning, validation, measurement and serialization for Render. */
export namespace AutoMovieRenderCaption {
  /**
   * Index each beat's authored caption and enclosing scene slug by beat id.
   * Scripts without a tree yield an empty map.
   *
   * @param script The screenplay whose beat captions should be indexed.
   * @returns A map from beat id to its caption and scene slug.
   */
  export function beatCaptions(
    script: IAutoMovieScript,
  ): Map<string, IAutoMovieBeatCaption> {
    const map: Map<string, IAutoMovieBeatCaption> = new Map();
    const tree: IAutoMovieScriptNode[] | null | undefined = script.tree;
    if (tree === undefined || tree === null) return map;

    const children: Map<string | null, IAutoMovieScriptNode[]> = new Map();
    for (const node of tree) {
      const list: IAutoMovieScriptNode[] = children.get(node.parent) ?? [];
      list.push(node);
      children.set(node.parent, list);
    }

    function walk(node: IAutoMovieScriptNode, slug: string | null): void {
      const current: string | null =
        node.kind === "scene" ? screenplaySceneSlug(node.payload) : slug;
      if (node.kind === "beat")
        map.set(node.payload.beat, {
          caption: node.payload.caption,
          slug: current,
        });
      for (const child of children.get(node.id) ?? []) walk(child, current);
    }
    for (const root of children.get(null) ?? []) walk(root, null);
    return map;
  }

  /**
   * Serialize a film timeline's caption track to its canonical WebVTT text.
   * Cues keep authored text, identifiers, language tags, voice and placement;
   * invalid identifiers, tags, frame intervals or placement still throw.
   *
   * @param timeline The compiled film timeline.
   * @returns Canonical WebVTT text.
   */
  export function canonicalProductionWebVtt(
    timeline: IAutoMovieFilmTimeline,
  ): string {
    /*
     * Serialize a compiled timeline's caption track as the one canonical WebVTT
     * file its caption deliverable must equal byte for byte.
     *
     * The header carries the timeline id. Cues are ordered by start frame, then end
     * frame, then id in code-unit order, and each cue's frame interval maps to
     * whole milliseconds with nearest rounding on the exact production frame rate.
     * An authored top or bottom placement selects the first or last snapped line of
     * a horizontal cue. Omitted placement uses WebVTT automatic line placement. The
     * payload sits in a `<lang>` span, inside a `<v>` voice span when the cue names
     * a speaker, and every block ends with a blank line. Throws when an id is not a
     * WebVTT identifier, a language is not a well-formed RFC 5646 tag, the
     * timeline's `fps` disagrees with its exact frame rate, or a cue interval is
     * empty or collapses on the millisecond clock, or a placement is unsupported.
     */
    const frameRate: IAutoMovieProductionFrameRate =
      AutoMovieEngineProduction.resolveProductionFrameRate(timeline);
    const cues: ICaptionCue[] = [...timeline.tracks.captions].sort(
      (left: ICaptionCue, right: ICaptionCue): number =>
        left.startFrame - right.startFrame ||
        left.endFrame - right.endFrame ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    );
    return [
      `WEBVTT ${AutoMovieRenderCaption.serializeWebVttIdentifier(timeline.id)}`,
      "",
      ...cues.flatMap((cue: ICaptionCue): string[] => {
        const interval: ICanonicalProductionWebVttInterval =
          AutoMovieEngineProduction.productionFrameIntervalToGridTicks({
            startFrame: cue.startFrame,
            endFrame: cue.endFrame,
            frameRate,
            ticksPerSecond: 1_000,
            rounding: "nearest",
          });
        const payload: string = serializeWebVttCueTextImplementation(cue.text);
        return [
          AutoMovieRenderCaption.serializeWebVttIdentifier(cue.id),
          `${webVttTime(interval.start)} --> ${webVttTime(interval.end)}${lineSetting(cue)}`,
          `<lang ${webVttCaptionLanguage(cue.language)}>${
            cue.speaker === undefined
              ? payload
              : `<v ${serializeWebVttSingleLineTextImplementation(cue.speaker)}>${payload}</v>`
          }</lang>`,
          "",
        ];
      }),
    ].join("\n");
  }

  /**
   * Measure and judge every caption using the supplied grapheme runtime and
   * language profiles. Unsupported or missing profiles remain `not-run`.
   *
   * @param timeline The compiled film timeline.
   * @param profiles Readability profiles by language.
   * @param runtime The identity-bearing grapheme segmentation runtime.
   * @returns Measurements and outcomes in cue order.
   */
  export function inspectReadabilityWithRuntime(
    timeline: IAutoMovieFilmTimeline,
    profiles: readonly IAutoMovieCaptionReadabilityProfile[],
    runtime: IAutoMovieCaptionGraphemeRuntime,
  ): IAutoMovieCaptionReadabilityReport {
    const profilesByLanguage: Map<string, IAutoMovieCaptionReadabilityProfile> =
      new Map();
    for (const profile of profiles) {
      const languageIdentity: string | null = captionLanguageComparisonKey(
        profile.language,
      );
      if (languageIdentity !== null)
        profilesByLanguage.set(languageIdentity, profile);
    }
    const precedingEndByLanguage: Map<string, number> = new Map();
    return {
      version: 2,
      cues: timeline.tracks.captions.map(
        (
          cue: IAutoMovieFilmTimeline["tracks"]["captions"][number],
        ): IAutoMovieCaptionReadabilityReport["cues"][number] => {
          const lines: string[] = canonicalizeCaptionText(cue.text).split("\n");
          let graphemes: number = 0;
          let maxLineGraphemes: number = 0;
          for (const line of lines) {
            const count: number = countItems(runtime.segment(line));
            graphemes += count;
            if (count > maxLineGraphemes) maxLineGraphemes = count;
          }
          const durationFrames: number = cue.endFrame - cue.startFrame;
          const languageIdentity: string | null = captionLanguageComparisonKey(
            cue.language,
          );
          const precedingEnd: number | undefined =
            languageIdentity === null
              ? undefined
              : precedingEndByLanguage.get(languageIdentity);
          if (languageIdentity !== null)
            precedingEndByLanguage.set(languageIdentity, cue.endFrame);
          const measurement: IAutoMovieCaptionReadabilityMeasurement = {
            cue: cue.id,
            language: cue.language,
            segmentation: runtime.identity,
            graphemes,
            lines: lines.length,
            maxLineGraphemes,
            durationFrames,
            gapBeforeFrames:
              precedingEnd === undefined ? null : cue.startFrame - precedingEnd,
            graphemesPerSecond: (graphemes * timeline.fps) / durationFrames,
          };
          return {
            measurement,
            outcome: captionReadabilityOutcome(
              measurement,
              languageIdentity === null
                ? undefined
                : profilesByLanguage.get(languageIdentity),
              runtime.identity,
            ),
          };
        },
      ),
    };
  }

  /**
   * Check whether text can be written verbatim as a WebVTT identifier.
   *
   * @param value Candidate header text or cue identifier.
   * @returns `true` when nonempty and free of line breaks and `-->`.
   */
  export function isWebVttIdentifier(value: string): boolean {
    return (
      value.length > 0 &&
      /[\r\n]/u.test(value) === false &&
      value.includes("-->") === false
    );
  }

  /**
   * Parse a well-formed RFC 5646 language tag without registry lookup.
   *
   * @param value The authored language tag.
   * @returns Its display and comparison identity, or `null` when malformed.
   */
  export function parseLanguage(
    value: string,
  ): IAutoMovieCaptionLanguageIdentity | null {
    if (/^[A-Za-z0-9-]+$/u.test(value) === false) return null;
    const comparisonKey: string = value.toLowerCase();
    if (GRANDFATHERED_LANGUAGE_TAGS.has(comparisonKey))
      return { display: value, comparisonKey };

    const subtags: string[] = value.split("-");
    if (
      subtags.some(
        (subtag: string): boolean =>
          subtag.length === 0 ||
          subtag.length > 8 ||
          ALPHANUMERIC.test(subtag) === false,
      )
    )
      return null;

    if (subtags[0]!.toLowerCase() === "x")
      return subtags.length > 1 ? { display: value, comparisonKey } : null;

    let index: number = 0;
    const language: string = subtags[index++]!;
    if (ALPHA.test(language) === false || language.length < 2) return null;
    if (language.length <= 3) {
      for (
        let extlangCount: number = 0;
        extlangCount < 3 &&
        index < subtags.length &&
        subtags[index]!.length === 3 &&
        ALPHA.test(subtags[index]!);
        extlangCount += 1
      )
        index += 1;
    }

    if (
      index < subtags.length &&
      subtags[index]!.length === 4 &&
      ALPHA.test(subtags[index]!)
    )
      index += 1;
    if (
      index < subtags.length &&
      ((subtags[index]!.length === 2 && ALPHA.test(subtags[index]!)) ||
        (subtags[index]!.length === 3 && DIGIT.test(subtags[index]!)))
    )
      index += 1;

    const variants: Set<string> = new Set();
    while (index < subtags.length && isVariant(subtags[index]!)) {
      const variant: string = subtags[index]!.toLowerCase();
      if (variants.has(variant)) return null;
      variants.add(variant);
      index += 1;
    }

    const singletons: Set<string> = new Set();
    while (index < subtags.length && isExtensionSingleton(subtags[index]!)) {
      const singleton: string = subtags[index]!.toLowerCase();
      if (singletons.has(singleton)) return null;
      singletons.add(singleton);
      index += 1;
      const firstExtensionSubtag: number = index;
      while (
        index < subtags.length &&
        subtags[index]!.length >= 2 &&
        subtags[index]!.length <= 8
      )
        index += 1;
      if (index === firstExtensionSubtag) return null;
    }

    if (index < subtags.length && subtags[index]!.toLowerCase() === "x") {
      index += 1;
      if (index === subtags.length) return null;
      index = subtags.length;
    }

    return index === subtags.length ? { display: value, comparisonKey } : null;
  }

  /**
   * Return valid WebVTT header text or a cue identifier verbatim, or throw.
   *
   * @param value The authored identifier.
   * @returns The unchanged identifier.
   */
  export function serializeWebVttIdentifier(value: string): string {
    if (AutoMovieRenderCaption.isWebVttIdentifier(value) === false)
      throw new Error(
        "WebVTT header and cue identifiers must be non-empty and must not contain a line break or -->.",
      );
    return value;
  }

  /**
   * Plan caption spans on the sequence's exact output-frame clock. Transition
   * frames belong to the shot shown most; missing authored captions stay null.
   *
   * @param props The script, sequence, shots and output frame rate.
   * @returns One caption entry per continuous beat span.
   */
  export function planSidecar(
    props: IAutoMoviePlanCaptionSidecarProps,
  ): IAutoMovieCaptionSidecar {
    const script: IAutoMovieScript = props.script;
    const sequence: IAutoMovieSequence = props.sequence;
    const shots: IAutoMovieShot[] = props.shots;
    const fps: number = props.fps;
    if (fps <= 0) throw new Error(`fps must be > 0, but was ${fps}`);

    const timeline: IAutoMoviePlaybackTimeline =
      AutoMovieEngineEditorial.sequenceTimeline(sequence, shots);
    const times: number[] = AutoMovieRenderScrub.frameTimes(
      fps,
      timeline.runtime,
    );
    if (times.length === 0)
      throw new Error(
        `planCaptionSidecar requires at least one frame; fps ${fps} and duration ${timeline.runtime} produced zero frames`,
      );
    const captions: Map<string, IAutoMovieBeatCaption> = AutoMovieRenderCaption.beatCaptions(
      script,
    );
    const entries: IAutoMovieCaptionEntry[] = [];
    times.forEach((time: number, frame: number): void => {
      const beat: string = shotBeat(
        AutoMovieEnginePlayback.playbackShownLayer(
          AutoMovieEnginePlayback.playbackLayersAt(sequence, timeline, time),
        ).shot,
      );
      const last: IAutoMovieCaptionEntry | undefined =
        entries[entries.length - 1];
      if (last !== undefined && last.beat === beat) {
        last.frameEnd = frame + 1;
        return;
      }
      const authored: IAutoMovieBeatCaption | undefined = captions.get(beat);
      entries.push({
        frameStart: frame,
        frameEnd: frame + 1,
        beat,
        caption: authored?.caption ?? null,
        slug: authored?.slug ?? null,
      });
    });
    return { target: sequence.id, fps, frameCount: times.length, entries };
  }

  /**
   * Serialize a caption sidecar as indented JSON followed by one newline.
   *
   * @param sidecar The planned caption sidecar.
   * @returns Its stable JSON representation.
   */
  export function renderSidecar(
    sidecar: IAutoMovieCaptionSidecar,
  ): string {
    return `${JSON.stringify(sidecar, null, 2)}\n`;
  }

  /**
   * Clip a sidecar to a frame window and rebase its entries to chunk-local
   * frame indices. Invalid or uncovered starts still throw.
   *
   * @param sidecar The whole-render caption sidecar.
   * @param frameStart The inclusive start frame.
   * @param frameEnd The exclusive end frame.
   * @returns The clipped sidecar for that chunk.
   */
  export function sliceSidecar(
    sidecar: IAutoMovieCaptionSidecar,
    frameStart: number,
    frameEnd: number,
  ): IAutoMovieCaptionSidecar {
    if (frameStart < 0)
      throw new Error(
        `frameStart must be a non-negative integer, but was ${frameStart}`,
      );
    if (frameEnd <= frameStart)
      throw new Error(
        `frameEnd must be an integer > frameStart, but was ${frameEnd}`,
      );
    if (frameStart >= sidecar.frameCount)
      throw new Error(
        `frameStart ${frameStart} is at or beyond the sidecar's ${sidecar.frameCount} frames; the render window exceeds caption coverage`,
      );

    const end: number = clampWindowEnd(frameEnd, sidecar.frameCount);
    const entries: IAutoMovieCaptionEntry[] = [];
    for (
      let index: number = firstSpanEndingAfter(sidecar.entries, frameStart);
      index < sidecar.entries.length && sidecar.entries[index]!.frameStart < end;
      ++index
    ) {
      const entry: IAutoMovieCaptionEntry = sidecar.entries[index]!;
      entries.push({
        ...entry,
        frameStart: Math.max(entry.frameStart, frameStart) - frameStart,
        frameEnd: Math.min(entry.frameEnd, end) - frameStart,
      });
    }
    return {
      target: sidecar.target,
      fps: sidecar.fps,
      frameCount: end - frameStart,
      entries,
    };
  }
}

type ICaptionCue = IAutoMovieFilmTimeline["tracks"]["captions"][number];

/*
 * Map the authored edge to a snapped line, with automatic placement for legacy
 * cues.
 */
function lineSetting(cue: ICaptionCue): string {
  switch (cue.placement) {
    case undefined:
      return "";
    case "top":
      return " line:0";
    case "bottom":
      return " line:-1";
    default:
      throw new Error(`Caption cue "${cue.id}" has an unsupported placement.`);
  }
}

interface ICanonicalProductionWebVttInterval {
  start: number;
  end: number;
}

/*
 * Number of items an iterable yields, without materializing them.
 */
function countItems(items: Iterable<unknown>): number {
  let count: number = 0;
  for (const _ of items) count += 1;
  return count;
}

function captionReadabilityOutcome(
  measurement: IAutoMovieCaptionReadabilityMeasurement,
  profile: IAutoMovieCaptionReadabilityProfile | undefined,
  actualSegmentation: IAutoMovieCaptionGraphemeSegmentationIdentity,
): IAutoMovieCaptionReadabilityOutcome {
  if (profile === undefined)
    return {
      success: false,
      segmentation: null,
      reason: "caption-readability-profile-not-declared",
    };
  if (
    sameCaptionGraphemeSegmentationIdentity(
      profile.segmentation,
      actualSegmentation,
    ) === false
  )
    return {
      success: false,
      segmentation: profile.segmentation,
      reason: "caption-grapheme-segmentation-unsupported",
    };
  const breaches: IAutoMovieCaptionReadabilityOutcomeEvaluated["breaches"] = [];
  if (
    maximumBoundaryPassed(
      measurement.graphemesPerSecond,
      profile.maxGraphemesPerSecond,
    ) === false
  )
    breaches.push("graphemes-per-second");
  if (
    maximumBoundaryPassed(measurement.lines, profile.maxLinesPerCue) === false
  )
    breaches.push("lines-per-cue");
  if (
    maximumBoundaryPassed(
      measurement.maxLineGraphemes,
      profile.maxGraphemesPerLine,
    ) === false
  )
    breaches.push("graphemes-per-line");
  if (
    minimumBoundaryPassed(
      measurement.durationFrames,
      profile.minDurationFrames,
    ) === false
  )
    breaches.push("duration-frames");
  if (
    measurement.gapBeforeFrames !== null &&
    minimumBoundaryPassed(measurement.gapBeforeFrames, profile.minGapFrames) ===
      false
  )
    breaches.push("gap-frames");
  return {
    success: true,
    profile: profile.id,
    segmentation: profile.segmentation,
    passed: breaches.length === 0,
    breaches,
  };
}

function sameCaptionGraphemeSegmentationIdentity(
  left: IAutoMovieCaptionGraphemeSegmentationIdentity,
  right: IAutoMovieCaptionGraphemeSegmentationIdentity,
): boolean {
  return (
    left.algorithm === right.algorithm &&
    left.version === right.version &&
    left.granularity === right.granularity &&
    left.locale.kind === right.locale.kind &&
    (left.locale.kind === "locale-neutral" ||
      (right.locale.kind === "requested-resolved" &&
        left.locale.requested === right.locale.requested &&
        left.locale.resolved === right.locale.resolved))
  );
}

function maximumBoundaryPassed(
  value: number,
  boundary: IAutoMovieCaptionReadabilityBoundary,
): boolean {
  return boundary.inclusive ? value <= boundary.value : value < boundary.value;
}

function minimumBoundaryPassed(
  value: number,
  boundary: IAutoMovieCaptionReadabilityBoundary,
): boolean {
  return boundary.inclusive ? value >= boundary.value : value > boundary.value;
}

function isVariant(value: string): boolean {
  return (
    (value.length >= 5 && value.length <= 8) ||
    (value.length === 4 && DIGIT.test(value[0]!))
  );
}

function isExtensionSingleton(value: string): boolean {
  return value.length === 1 && /^[0-9A-WY-Za-wy-z]$/u.test(value);
}

/*
 * The window's exclusive end, clamped to the sidecar's frame count.
 */
function clampWindowEnd(frameEnd: number, frameCount: number): number {
  return frameEnd < frameCount ? frameEnd : frameCount;
}

/*
 * Index of the first span whose exclusive end exceeds `frame`, by bisection.
 */
function firstSpanEndingAfter(
  entries: readonly IAutoMovieCaptionEntry[],
  frame: number,
): number {
  let low: number = 0;
  let high: number = entries.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (entries[middle]!.frameEnd > frame) high = middle;
    else low = middle + 1;
  }
  return low;
}
