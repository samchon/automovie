import type {
  IAutoMovieAssertCaptureClockExpected,
  IAutoMovieAssertCaptureClockHost,
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureComparison,
  IAutoMovieCaptureComparisonProps,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRequestEntry,
  IAutoMovieCaptureRequestSource,
  IAutoMovieCaptureSubject,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMoviePlanVideoFramesProps,
  IAutoMoviePlaybackEvent,
  IAutoMovieResult,
  IAutoMovieRetainedRootError,
  IAutoMovieRetainedWorldRootComparison,
  IAutoMovieRunCaptureProps,
  IAutoMovieRunVideoCaptureProps,
} from "@automovie/interface";
import type * as THREE from "three";

import * as appendFindingsModule from "../internal/capture-findings/appendFindings";
import * as findingLinesModule from "../internal/capture-findings/findingLines";
import { assertCaptureClock } from "../internal/capture-host/assertCaptureClock";
import * as compareRoundsModule from "../internal/capture-host/compareRounds";
import * as compareWorldRootsModule from "../internal/capture-host/compareWorldRoots";
import { formatCaptureAddress } from "../internal/capture-host/formatCaptureAddress";
import { formatCapturePlanInspection } from "../internal/capture-host/formatCapturePlanInspection";
import { formatCapturePlanRequest } from "../internal/capture-host/formatCapturePlanRequest";
import { parseCaptureAddress } from "../internal/capture-host/parseCaptureAddress";
import { parseCapturePlanRequest } from "../internal/capture-host/parseCapturePlanRequest";
import { planCaptureArtifactUrl } from "../internal/capture-host/planCaptureArtifactUrl";
import { planCaptureReviewFrames } from "../internal/capture-host/planCaptureReviewFrames";
import { planCaptureVideoFrames } from "../internal/capture-host/planCaptureVideoFrames";
import { planRenderCapture } from "../internal/capture-host/planRenderCapture";
import { readCaptureArguments } from "../internal/capture-host/readCaptureArguments";
import { readCapturePart } from "../internal/capture-host/readCapturePart";
import * as readPicturePointsModule from "../internal/capture-host/readPicturePoints";
import { resolveCaptureCue } from "../internal/capture-host/resolveCaptureCue";
import * as runModule from "../internal/capture-host/run";
import * as runVideoModule from "../internal/capture-host/runVideo";

/** Plan, record and compare captures. */
export namespace AutoMovieRenderCapture {
  /** Keep the first label and original object of each finding, errors before warnings. */
  export function appendFindings<Finding>(
    previous: readonly { readonly label: string; readonly finding: Finding }[],
    label: string,
    result: {
      readonly success: boolean;
      readonly errors?: readonly Finding[];
      readonly warnings?: readonly Finding[];
    },
  ): { readonly label: string; readonly finding: Finding }[] {
    return appendFindingsModule.appendFindings(previous, label, result);
  }

  /** Distinguish capture findings that share a label, path and reason in input order. */
  export function findingLines(
    faults: readonly {
      readonly label: string;
      readonly finding: { readonly path: string; readonly reason: string };
    }[],
  ): string[] {
    return findingLinesModule.findingLines(faults);
  }

  /**
   * Compare current and earlier stills on comparison sheets.
   *
   * Cell matching requires equal selection, time, view and pass. Compare
   * resolved cameras when both are supplied. Time matching pairs by selection,
   * time and pass, using equal views to disambiguate repeated keys.
   *
   * Write a difference image for changed pairs on the same named backend.
   * Report failed, ambiguous, unmatched or changed cells with their causes.
   * Compare diagnostics from the reduced findings of both rounds.
   */
  export function compareRounds(
    props: IAutoMovieCaptureComparisonProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieCaptureComparison,
      IAutoMovieCaptureAdmissionError,
      null
    >
  > {
    return compareRoundsModule.compareRounds(props);
  }

  /**
   * Read one part's inputs, findings and coverage from either original record.
   *
   * @param record Original complete capture or its admitted comparison rows.
   * @param name Exact earlier or current cell name from the comparison entry.
   * @param path Stable part path in the source inspection scope.
   * @returns The borrowed evidence, or null for missing, failed or ambiguous cells.
   */
  export function inspectPart(
    record: IAutoMovieCaptureRecord.IComparison,
    name: string,
    path: string,
  ): IAutoMovieCaptureComparison.IDetail | null {
    return readCapturePart(record, name, path);
  }

  /**
   * Compare world-root positions in two retained captures.
   *
   * Verify each sealed manifest, complete record, source inputs and still.
   * Pair by native presentation time, played cue or phase of corresponding
   * intervals. Return displacement in world metres with both witnesses.
   * Report the first input that prevents comparison.
   *
   * @param props Both retained sides and their correspondence.
   * @returns The comparison or the reason it could not be made.
   */
  export function compareWorldRoots(
    props: IAutoMovieRetainedWorldRootComparison.IProps,
  ): Promise<IAutoMovieResult<IAutoMovieRetainedWorldRootComparison.ICompared, IAutoMovieRetainedRootError, null>> {
    return compareWorldRootsModule.compareWorldRoots(props);
  }

  /**
   * Write canonical capture request values for `parsePlanRequest`.
   *
   * Omit default values and preserve numeric round trips. Write one pass as
   * `shade` and multiple passes as `passes`.
   */
  export function formatPlanRequest(
    request: IAutoMovieCapturePlanRequest,
  ): IAutoMovieCaptureRequestEntry[] {
    return formatCapturePlanRequest(request);
  }

  /**
   * Parse the shared capture grammar for the inspector and CLI.
   *
   * See `docs/capture-requests.md` for keys and defaults. Bare switches are
   * enabled. Refuse duplicate, unknown, invalid or conflicting keys by name.
   * Subject-specific time and view admission belongs to `plan`.
   */
  export function parsePlanRequest(
    source: IAutoMovieCaptureRequestSource,
  ): IAutoMovieCapturePlanRequest {
    return parseCapturePlanRequest(source);
  }

  /**
   * Write a request as the query of an address, without a leading `?`. The
   * grammar's own marks stay readable, and `parsePlanAddress` reads the text
   * back to an equal request.
   */
  export function formatPlanAddress(
    request: IAutoMovieCapturePlanRequest,
  ): string {
    return formatCaptureAddress(request);
  }

  /**
   * Read a request from the query of an address, with or without its leading
   * `?`, refusing what `parsePlanRequest` refuses.
   */
  export function parsePlanAddress(
    text: string,
  ): IAutoMovieCapturePlanRequest {
    return parseCaptureAddress(text);
  }

  /**
   * Admit a capture request and assign its sheet cells before drawing.
   *
   * Order cells by stage, selection, time, view and pass. Name a time
   * by its frame, or by its exact second between frames, and refuse name
   * collisions. Refuse unavailable views, unmatched
   * marks or sweeps, out-of-bounds times and invalid build-up stages.
   *
   * Hide absent parts at each stage. Stage colours affect beauty and clay.
   * Authored colour overrides take precedence.
   */
  export function plan(
    props: IAutoMovieCapturePlanProps,
  ): IAutoMovieResult<IAutoMovieCapturePlan, IAutoMovieCaptureAdmissionError | IAutoMovieConstraintError | IAutoMovieInspectionViewError, null> {
    return planRenderCapture(props);
  }

  /**
   * Resolve a played cue on the shot and output clocks.
   *
   * Provide a zero-based sequence entry when the cue plays more than once.
   * Refuse missing, ambiguous or out-of-range occurrences by subject and cue.
   *
   * @param subject Named source and its played occurrences, ending at its
   *   duration.
   * @param cue Exact source identifier with an optional zero-based sequence
   *   entry.
   * @returns A copy of the selected occurrence, including actor and action
   *   identity.
   */
  export function resolveCue(
    subject: Pick<
      IAutoMovieCaptureSubject,
      "name" | "durationSeconds" | "playedCues"
    >,
    cue: IAutoMovieCapturePlanRequest.ICue,
  ): IAutoMovieResult<Readonly<IAutoMoviePlaybackEvent>, IAutoMovieCaptureAdmissionError, null> {
    return resolveCaptureCue(subject, cue);
  }

  /** An exact uniform native frame grid and the interval to review. */
  export interface INativeReviewFramePlanProps {
    /** Positive numerator and denominator in frames per second. */
    frameRate: readonly [number, number];
    /** First and last native indices, both included. */
    frames: readonly [number, number];
    /**
     * Keep every native frame in these inclusive decisive intervals: the frames
     * beside a cut, a contact, a cue, and a change of light or material, which
     * no movement shows.
     */
    decisive?: readonly (readonly [number, number])[];
    /**
     * Longest time between two chosen frames, in seconds as a fraction. By
     * default two seconds with {@link movement} and a tenth without it.
     */
    largestGap?: readonly [number, number];
    /** Choose the frames by the way the drawn objects go on the picture. */
    movement?: IReviewMovement;
  }

  /** What stands where on one picture, by an object's own name. */
  export type IPicturePoints = ReadonlyMap<
    string,
    readonly (readonly [number, number])[]
  >;

  /** The movement a review must not miss. */
  export interface IReviewMovement {
    /**
     * Points of each object on the picture of a native frame, in parts of the
     * picture's height; {@link readPicturePoints} reads them from a placed
     * scene. Asked in ascending order.
     */
    picture: (frame: number) => IPicturePoints;
    /**
     * Longest way of a point between two chosen frames, as a part of the
     * picture's height; a fiftieth by default.
     */
    share?: number;
    /** Most pictures wanted; the share is raised until the plan has no more. */
    most?: number;
  }

  /** Native indices and planned cadence for the requested interval. */
  export interface INativeReviewFramePlan {
    /** Whether the source has frames enough for a gap its caller stated. */
    type: "planned" | "source-rate-below-review";
    /** Endpoints and selected native indices in strictly ascending order. */
    frames: readonly number[];
    /** Largest gap in seconds as an exact fraction, or null for a single frame. */
    largestGap: readonly [number, number] | null;
    /**
     * The share of the picture's height the plan was made with, and the longest
     * way of a point between two neighbouring native frames, which no choice of
     * frames can divide.
     */
    movement?: { share: number; largestStep: number };
  }

  /**
   * Choose the native frames a review looks at.
   *
   * Keep both endpoints and all decisive frames. With the movement of the
   * picture given, choose the others so that nothing moves farther than a share
   * of its height unseen; without it, at a constant gap. A stated gap shorter
   * than one frame retains every sample and is reported.
   */
  export function planReviewFrames(
    props: AutoMovieRenderCapture.INativeReviewFramePlanProps,
  ): AutoMovieRenderCapture.INativeReviewFramePlan {
    return planCaptureReviewFrames(props);
  }

  /**
   * Read where the drawn objects of a placed scene stand on the picture, for
   * {@link IReviewMovement.picture}. Nothing is drawn.
   *
   * @param scene The scene at the frame's time, its matrices current.
   * @param camera The camera at that time.
   * @param aspect Width of the picture over its height.
   */
  export function readPicturePoints(
    scene: THREE.Object3D,
    camera: THREE.Camera,
    aspect: number,
  ): IPicturePoints {
    return readPicturePointsModule.readPicturePoints(scene, camera, aspect);
  }

  /**
   * Plan exact FFmpeg frame selection without constant-rate resampling.
   *
   * Write stills of the stream's own depth under the file names the plan
   * returns: 8 bits a sample, or 16 for a deeper stream. Write the plan's
   * `script`, when it has one, before the run.
   * Default to the first video stream. With `presentation`, report each selected
   * frame's original PTS. Refuse an empty list or invalid frame or stream index.
   */
  export function planVideoFrames(
    props: IAutoMoviePlanVideoFramesProps,
  ): AutoMovieRenderCapture.IVideoFramesPlan {
    return planCaptureVideoFrames(props);
  }

  /** An FFmpeg extraction and the stills it writes. */
  export interface IVideoFramesPlan {
    /** The arguments FFmpeg runs with. */
    arguments: string[];

    /**
     * File name of each distinct requested frame's still inside the folder, by
     * native frame index in ascending order.
     */
    files: ReadonlyMap<number, string>;

    /**
     * The filter file the arguments name, to be written before FFmpeg runs and
     * removed after. Absent when the filter is among the arguments.
     */
    script?: { path: string; text: string };
  }

  /**
   * Write what a request inspects besides the pass of each still, as the keys
   * of the inspection grammar.
   */
  export function formatPlanInspection(
    request: IAutoMovieCapturePlanRequest,
  ): [key: string, value: string][] {
    return formatCapturePlanInspection(request);
  }

  /**
   * Read capture options from CLI arguments.
   *
   * Accept `--key value`, `--key=value` and bare `--key`. A following argument
   * starting with `--` begins the next option. Refuse duplicate keys or stray
   * arguments.
   */
  export function readArguments(
    argv: readonly string[],
  ): Map<string, string> {
    return readCaptureArguments(argv);
  }

  /**
   * Draw and write planned stills, sheets and the capture record.
   *
   * Ask for draws in plan order, up to two cells ahead of the one being
   * written, and write every still, sheet and journal entry in plan order.
   * Record a failed cell and continue if drawing fails or returns the wrong
   * raster. Preserve straight alpha in graphics stills.
   *
   * Under resume and reuse, reuse only cells with verified seals and stills.
   * Claim files in the running record before writing them. Remove resume
   * entries before writing the complete record.
   */
  export function run(
    props: IAutoMovieRunCaptureProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieCaptureCompleteRecord,
      IAutoMovieCaptureAdmissionError
    >
  > {
    return runModule.run(props);
  }

  /**
   * Capture native stills around requested times and detected cuts.
   *
   * Admit the request before touching the folder. Reject played cues, views,
   * passes, sweeps, inspection and explicit times between video frames.
   * Record the source clock when provided by extraction. Missing frames become
   * failed cells.
   */
  export function runVideo(
    props: IAutoMovieRunVideoCaptureProps,
  ): Promise<
    IAutoMovieResult<
      IAutoMovieCaptureCompleteRecord,
      | IAutoMovieCaptureAdmissionError
      | IAutoMovieConstraintError
      | IAutoMovieInspectionViewError,
      IAutoMovieCaptureCompleteRecord | null
    >
  > {
    return runVideoModule.runVideo(props);
  }

  /**
   * Require a ready page with the commissioned duration and frame rate.
   *
   * The frame count must be that of the encoded grid at the exact rate, where
   * a shortened last interval has a frame of its own.
   *
   * @param host Values read from the capture page.
   * @param expected The commissioned duration and rate.
   */
  export function assertClock(
    host: IAutoMovieAssertCaptureClockHost,
    expected: IAutoMovieAssertCaptureClockExpected,
  ): void {
    assertCaptureClock(host, expected);
  }

  /**
   * Set capture parameters and remove autoplay from a local review URL.
   *
   * Accept HTTP loopback hosts. Preserve the path and unrelated options.
   *
   * @param requested The review page URL.
   * @param parameters Capture parameters to set, such as raster and range.
   * @returns The capture URL.
   */
  export function planUrl(
    requested: string,
    parameters: Readonly<Record<string, string>>,
  ): string {
    return planCaptureArtifactUrl(requested, parameters);
  }
}
