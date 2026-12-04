import type {
  IAutoMovieBeatCaption,
  IAutoMovieCaptionGraphemeRuntime,
  IAutoMovieCaptionLanguageIdentity,
  IAutoMovieCaptionReadabilityProfile,
  IAutoMovieCaptionReadabilityReport,
  IAutoMovieCaptionSidecar,
  IAutoMovieFilmTimeline,
  IAutoMoviePlanCaptionSidecarProps,
  IAutoMovieScript,
} from "@automovie/interface";
import { buildBeatCaptions } from "../internal/caption-text/buildBeatCaptions";
import { writeProductionWebVtt } from "../internal/caption-text/writeProductionWebVtt";
import { inspectCaptionReadability } from "../internal/caption-text/inspectCaptionReadability";
import { isWebVttIdentifier as isWebVttIdentifierImplementation } from "../internal/caption-text/isWebVttIdentifier";
import { parseCaptionLanguage } from "../internal/caption-text/parseCaptionLanguage";
import { serializeWebVttIdentifier as serializeWebVttIdentifierImplementation } from "../internal/caption-text/serializeWebVttIdentifier";
import { planCaptionSidecar } from "../internal/caption-text/planCaptionSidecar";
import { renderCaptionSidecar } from "../internal/caption-text/renderCaptionSidecar";
import { sliceCaptionSidecar } from "../internal/caption-text/sliceCaptionSidecar";

/** Caption planning, validation, measurement and serialization for Render. */
export namespace AutoMovieRenderCaption {
  /**
   * Index beat captions and their scene slugs by beat id.
   *
   * A script without a tree yields an empty map.
   */
  export function beatCaptions(
    script: IAutoMovieScript,
  ): Map<string, IAutoMovieBeatCaption> {
    return buildBeatCaptions(script);
  }

  /**
   * Write canonical WebVTT while preserving authored cue metadata.
   *
   * Refuse invalid identifiers, language tags, frame intervals or placement.
   */
  export function canonicalProductionWebVtt(
    timeline: IAutoMovieFilmTimeline,
  ): string {
    return writeProductionWebVtt(timeline);
  }

  /**
   * Measure caption readability in cue order.
   *
   * Report `not-run` for unsupported or missing language profiles.
   */
  export function inspectReadabilityWithRuntime(
    timeline: IAutoMovieFilmTimeline,
    profiles: readonly IAutoMovieCaptionReadabilityProfile[],
    runtime: IAutoMovieCaptionGraphemeRuntime,
  ): IAutoMovieCaptionReadabilityReport {
    return inspectCaptionReadability(timeline, profiles, runtime);
  }

  /** Accept nonempty WebVTT identifiers without line breaks or `-->`. */
  export function isWebVttIdentifier(value: string): boolean {
    return isWebVttIdentifierImplementation(value);
  }

  /**
   * Parse RFC 5646 syntax without registry lookup.
   *
   * Return null for malformed tags.
   */
  export function parseLanguage(
    value: string,
  ): IAutoMovieCaptionLanguageIdentity | null {
    return parseCaptionLanguage(value);
  }

  /** Return header text or a cue identifier verbatim. Throw if invalid. */
  export function serializeWebVttIdentifier(value: string): string {
    return serializeWebVttIdentifierImplementation(value);
  }

  /**
   * Plan one caption entry per continuous beat span on the output frame grid.
   *
   * Give transition frames to the dominant shot. Keep missing captions null.
   */
  export function planSidecar(
    props: IAutoMoviePlanCaptionSidecarProps,
  ): IAutoMovieCaptionSidecar {
    return planCaptionSidecar(props);
  }

  /** Write indented JSON with one terminal newline. */
  export function renderSidecar(
    sidecar: IAutoMovieCaptionSidecar,
  ): string {
    return renderCaptionSidecar(sidecar);
  }

  /**
   * Clip the sidecar to a half-open frame interval and rebase to frame zero.
   *
   * Refuse empty intervals or starts outside coverage. Clamp the end to coverage.
   */
  export function sliceSidecar(
    sidecar: IAutoMovieCaptionSidecar,
    frameStart: number,
    frameEnd: number,
  ): IAutoMovieCaptionSidecar {
    return sliceCaptionSidecar(sidecar, frameStart, frameEnd);
  }
}
