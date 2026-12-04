import {
  AutoMovieEngineBuildup,
  AutoMovieEngineCaptureRecord,
  AutoMovieEnginePicture,
} from "@automovie/engine";
import type {
  AutoMovieCaptureStages,
  AutoMovieInspectionShade,
  IAutoMovieAssertCaptureClockExpected,
  IAutoMovieAssertCaptureClockHost,
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparison,
  IAutoMovieCaptureComparisonProps,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCaptureFolder,
  IAutoMovieCaptureInstant,
  IAutoMovieCaptureLayout,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanProps,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRequestEntry,
  IAutoMovieCaptureRequestSource,
  IAutoMovieCaptureSampling,
  IAutoMovieCaptureSelection,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
  IAutoMovieCaptureVideoSource,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionColorAssignment,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionDrawable,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionView,
  IAutoMoviePlanVideoFramesProps,
  IAutoMoviePlaybackEvent,
  IAutoMovieRasterComparison,
  IAutoMovieRasterImage,
  IAutoMovieResult,
  IAutoMovieRetainedWorldRootComparison,
  IAutoMovieRetainedWorldRootComparisonIncomparable,
  IAutoMovieRetainedWorldRootComparisonMissing,
  IAutoMovieRetainedWorldRootComparisonStale,
  IAutoMovieRetainedWorldRootComparisonUnsupported,
  IAutoMovieRunCaptureProps,
  IAutoMovieRunVideoCaptureProps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieRenderPicture } from "../picture/AutoMovieRenderPicture";
import { AutoMovieRenderRasterSheet } from "../picture/AutoMovieRenderRasterSheet";
import { AutoMovieRenderInspectionCamera } from "../scene/AutoMovieRenderInspectionCamera";
import { AutoMovieRenderInspectionMarks } from "../scene/AutoMovieRenderInspectionMarks";
import { AutoMovieRenderInspectionPalette } from "../scene/AutoMovieRenderInspectionPalette";
import { AutoMovieRenderInspectionRequest } from "../scene/AutoMovieRenderInspectionRequest";
import { expandInspectionSweep } from "../internal/collision-inspection/expandInspectionSweep";
import { matchInspectionPath } from "../internal/inspection-identity/matchInspectionPath";
import { AutoMovieRenderCaptureFolder } from "./AutoMovieRenderCaptureFolder";
import { AutoMovieRenderCapturePlanKeys } from "./AutoMovieRenderCapturePlanKeys";
import { diffCaptureFindings } from "../internal/capture-evidence/diffCaptureFindings";
import { markCaptureCell } from "../internal/capture-layout/markCaptureCell";
import { openCaptureJournal } from "../internal/capture-evidence/openCaptureJournal";
import type { CaptureJournalDrawnRow } from "../internal/capture-evidence/CaptureJournalDrawnRow";
import type { ICaptureJournal } from "../internal/capture-evidence/ICaptureJournal";
import type { ICaptureJournalReuse } from "../internal/capture-evidence/ICaptureJournalReuse";
import { planCaptureFrames } from "../internal/capture-layout/planCaptureFrames";
import { planCaptureLayout } from "../internal/capture-layout/planCaptureLayout";
import { planVideoSceneCuts } from "../internal/encoded-media/planVideoSceneCuts";
import { readVideoSceneCuts } from "../internal/encoded-media/readVideoSceneCuts";
import { scaleCaptureLabels } from "../internal/capture-layout/scaleCaptureLabels";
import { videoStreamMap } from "../internal/encoded-media/videoStreamMap";

/*
 * The view name a file's cells are drawn through: the file itself.
 */
const FILE_VIEW: string = "file";

/*
 * The report the scene-cut detection writes, deleted once read.
 */
const REPORT: string = "scenecut.txt";

/*
 * The renderer a file's still is recorded as coming from: FFmpeg decoded it.
 */
const BACKEND: string = "ffmpeg";

/*
 * Every key the reader admits, for constant-time lookup.
 */
const KNOWN: ReadonlySet<string> = new Set(AutoMovieRenderCapturePlanKeys);

/*
 * Stills per second of an even sampling when none is asked: five, the sparser
 * end of the five to ten stills per second
 * `.agents/skills/visual-debugging/capture.md` asks for a moving picture.
 */
const RATE: number = 5;

/*
 * Frames drawn on each side of an event when none is asked: three, so an event
 * shows seven consecutive frames of the output, the approach, the instant and
 * the release, as `capture.md` asks around every contact, cut and join.
 */
const WINDOW: number = 3;

/*
 * The scene-cut score when none is asked: 10, the default of FFmpeg's `scdet`
 * filter.
 */
const THRESHOLD: number = 10;

/*
 * The reader's longest edge when none is asked, in pixels: the size the Claude
 * vision guide downsizes above on older models.
 */
const LONGEST: number = 1568;

/*
 * The smallest legible cell edge when none is asked, in pixels: the size under
 * which the Claude vision guide reads an image unreliably.
 */
const SMALLEST: number = 200;

/*
 * The view drawn when none is asked: the subject's own camera, which shows the
 * delivered framing.
 */
const VIEW: string = "film";

/*
 * Separator of view texts, which may themselves hold commas and colons.
 */
const VIEW_SEPARATOR: string = ";";

/*
 * A round name: letters, digits, dots, underscores and hyphens, starting with a
 * letter or digit, so it is one folder name.
 */
const ROUND: RegExp = /^[a-z0-9][a-z0-9._-]*$/iu;

/*
 * A decimal number's grammar: digits with an optional point and exponent.
 */
const DECIMAL: RegExp = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/u;

/*
 * A whole number's grammar: digits with an optional sign.
 */
const WHOLE: RegExp = /^[+-]?\d+$/u;

const MAXIMUM_INPUT_FILES: number = 256;

const SHA256: RegExp = /^[a-f0-9]{64}$/u;

/** Public operations for Auto Movie Render Capture. */
export namespace AutoMovieRenderCapture {
  /**
   * Compare the cells a capture just wrote against an earlier round's, write a
   * difference image for every changed pair, and lay every pair on comparison
   * sheets.
   *
   * Under `cell`, two cells pair when their selection, second, view and pass
   * agree; when both state a resolved camera and the cameras differ, the cells
   * stay unmatched, because a view that fits itself to its subject can resolve
   * to another camera. Under `time`, cells pair by second, pass and selection.
   * A unique pair may have different views, as when an encoded file is compared
   * with its drawn source. Where a key repeats, only unique equal views pair.
   * Surplus, incompatible or ambiguous rows are reported as unmatched. A pair
   * whose stills name the same backend is measured by
   * `AutoMovieRenderPicture.compareRasters` at `tolerance`, and a changed pair
   * gets `diff-<name>.png`, the newer picture dimmed with every changed pixel
   * in magenta. A pair drawn by different or unstated backends is laid side by
   * side without a difference image. A cell either capture failed to draw, a
   * cell only one capture holds and a measured pair whose rasters differ are
   * unmatched, each with the cause.
   *
   * The findings of the two rounds are compared by diffCaptureFindings, from
   * the earlier record's diagnostics and this round's, which the caller reduces
   * first.
   *
   * Each entry takes three consecutive cells of the comparison sheets, the
   * earlier still, this capture's still and the difference image, with a marked
   * cell where a side or the difference is missing; rows and sheets hold whole
   * entries, laid out for `budget` and named `comparison-001.png` onwards.
   */
  export async function compareRounds(
    props: IAutoMovieCaptureComparisonProps,
  ): Promise<IAutoMovieCaptureComparison> {
    /*
     * Compare the cells a capture just wrote against an earlier round's, write a
     * difference image for every changed pair, and lay every pair on comparison
     * sheets.
     *
     * Under `cell`, two cells pair when their selection, build-up stage, exact
     * clock, view and pass agree; when both state a resolved camera and the cameras
     * differ, the cells stay unmatched, because a view that fits itself to its
     * subject can resolve to another camera. Under `time`, cells pair by exact
     * second, clock role, pass, selection and stage. A
     * unique pair may have different views, as when an encoded file is compared
     * with its drawn source. Where a key repeats, only unique equal views pair.
     * Surplus, incompatible or ambiguous rows are reported as unmatched. A pair
     * whose stills name the same backend is measured by
     * `AutoMovieRenderPicture.compareRasters` at `tolerance`, and a changed pair
     * gets `diff-<name>.png`, the newer picture dimmed with every changed pixel in
     * magenta. A pair drawn by different or unstated backends is laid side by side
     * without a difference image. A cell either capture failed to draw, a cell only
     * one capture holds and a measured pair whose rasters differ are unmatched,
     * each with the cause.
     *
     * The findings of the two rounds are compared by diffCaptureFindings,
     * from the earlier record's diagnostics and this round's, which the caller
     * reduces first.
     *
     * Each entry takes three consecutive cells of the comparison sheets, the
     * earlier still, this capture's still and the difference image, with a marked
     * cell where a side or the difference is missing; rows and sheets hold whole
     * entries, laid out for `budget` and named `comparison-001.png` onwards.
     */
    const { folder, match } = props;
    const earlier: IAutoMovieCaptureRecord.IComparison | null = folder.earlier;
    if (earlier === null)
      throw new Error(
        "A capture compares only with a folder opened against a round",
      );

    // Select counterparts without losing repeated or incompatible rows.
    const pairs: IRowPair[] = pairRows(
      props.round,
      match,
      earlier.rows,
      props.rows,
    );

    // Claim every file the comparison may write before writing any.
    const layout: IAutoMovieCaptureLayout = planCaptureLayout({
      width: props.raster.width,
      height: props.raster.height,
      count: Math.max(1, pairs.length * 3),
      group: 3,
      budget: props.budget,
      // Every caption a comparison row can carry: each side's name, and the longest third caption.
      captions: pairs.flatMap(
        ({ earlier: old, current: now }: IRowPair): string[] => [
          `${props.round} ${old?.name ?? "missing"}`,
          `now ${now?.name ?? "missing"}`,
          `changed ${props.raster.width * props.raster.height}`,
          "side by side",
        ],
      ),
    });
    const sheetNames: string[] = Array.from(
      { length: layout.sheets },
      (_: unknown, index: number): string =>
        `comparison-${String(index + 1).padStart(3, "0")}.png`,
    );
    await folder.claim([
      ...props.rows.map(
        (row: IAutoMovieCaptureCellRecord): string => `diff-${row.name}.png`,
      ),
      ...sheetNames,
    ]);

    // Measure each pair and lay it on the sheets.
    const entries: IAutoMovieCaptureCellComparison[] = [];
    const sheets: string[] = [];
    let sheet: AutoMovieRenderRasterSheet | null = null;
    let filled: number = 0;
    async function flush(): Promise<void> {
      if (sheet === null) return;
      const name: string = sheetNames[sheets.length]!;
      const picture: IAutoMovieRasterImage = sheet.finish();
      sheet = null;
      await folder.write(
        name,
        await AutoMovieRenderPicture.encodeRasterPng(picture),
      );
      sheets.push(name);
    }
    async function lay(
      picture: IAutoMovieRasterImage | null,
      caption: string,
    ): Promise<void> {
      sheet ??= new AutoMovieRenderRasterSheet(
        layout.perSheet,
        layout.columns,
        layout.cell.width,
        layout.cell.height,
        layout.reduction,
        layout.lines,
      );
      sheet.add(picture ?? markCaptureCell(layout.cell), caption);
      filled++;
      if (filled % layout.perSheet === 0) await flush();
    }
    for (const { earlier: old, current: now, cause } of pairs) {
      const entry: IAutoMovieCaptureCellComparison = decide(
        props.round,
        old,
        now,
        cause,
      );
      const oldPicture: IAutoMovieRasterImage | null =
        old?.success === true
          ? await AutoMovieRenderPicture.decodeRasterPng(
              await folder.read(old.file, true),
            )
          : null;
      const nowPicture: IAutoMovieRasterImage | null =
        now?.success === true
          ? await AutoMovieRenderPicture.decodeRasterPng(
              await folder.read(now.file),
            )
          : null;
      let difference: IAutoMovieRasterImage | null = null;
      let final: IAutoMovieCaptureCellComparison = entry;
      if (
        entry.state === "paired" &&
        entry.mode === "difference" &&
        oldPicture !== null &&
        nowPicture !== null
      ) {
        if (
          oldPicture.width !== nowPicture.width ||
          oldPicture.height !== nowPicture.height
        )
          final = {
            state: "unmatched",
            current: entry.current,
            earlier: entry.earlier,
            cause: `the rasters differ: ${oldPicture.width}x${oldPicture.height} in round ${props.round} against ${nowPicture.width}x${nowPicture.height}`,
          };
        else {
          const measured: IAutoMovieRasterComparison =
            AutoMovieRenderPicture.compareRasters(
              oldPicture,
              nowPicture,
              props.tolerance,
            );
          const file: string | null =
            measured.changed > 0 ? `diff-${entry.current}.png` : null;
          if (file !== null) {
            await folder.write(
              file,
              await AutoMovieRenderPicture.encodeRasterPng(measured.image),
            );
            difference = measured.image;
          }
          final = {
            ...entry,
            changed: measured.changed,
            ratio: measured.ratio,
            maximum: measured.maximum,
            bounds: measured.bounds,
            difference: file,
          };
        }
      }
      entries.push(final);
      await lay(oldPicture, `${props.round} ${old?.name ?? "missing"}`);
      await lay(nowPicture, `now ${now?.name ?? "missing"}`);
      await lay(
        difference,
        final.state === "unmatched"
          ? "unmatched"
          : final.mode === "side-by-side"
            ? "side by side"
            : `changed ${final.changed}`,
      );
    }
    if (filled % layout.perSheet !== 0) await flush();
    return {
      round: props.round,
      match,
      tolerance: props.tolerance,
      entries,
      sheets,
      findings: diffCaptureFindings({
        earlier: earlier.diagnostics,
        current: props.diagnostics,
      }),
    };
  }

  /**
   * Compare one source-authorized world root across two retained captures
   * without drawing.
   *
   * Each side is admitted from its sealed manifest, its complete record, the
   * manifest's source inputs and the cell's still before any position is read.
   * Cells pair by equal native presentation time, by a named played cue on each
   * side, or by the same phase of declared corresponding intervals. The result
   * is the world-metre displacement of the two root samples with both
   * witnesses, or the first missing, stale, unsupported or incomparable input.
   *
   * @param props Both retained sides and their correspondence.
   * @returns The comparison or the reason it could not be made.
   */
  export async function compareWorldRoots(
    props: IAutoMovieRetainedWorldRootComparison.IProps,
  ): Promise<IAutoMovieRetainedWorldRootComparison.IResult> {
    const matched: IAutoMovieRetainedWorldRootComparison.IMatch = props.match;
    const earlier: IAdmission = await admitSide(
      props.earlier,
      "earlier",
      matched.type === "played-cue" ? matched.earlier : undefined,
    );
    if (!earlier.success) return earlier;
    const current: IAdmission = await admitSide(
      props.current,
      "current",
      matched.type === "played-cue" ? matched.current : undefined,
    );
    if (!current.success) return current;

    const left: IAutoMovieRetainedWorldRootComparison.IWitness = earlier.witness;
    const right: IAutoMovieRetainedWorldRootComparison.IWitness = current.witness;
    if (left.source.role !== right.source.role)
      return { success: false, type: "incomparable", reason: "role" };
    if (left.source.worldFrameSha256 !== right.source.worldFrameSha256)
      return { success: false, type: "incomparable", reason: "world-frame" };
    if (
      matched.type === "native-time" &&
      left.time.seconds !== right.time.seconds
    )
      return { success: false, type: "incomparable", reason: "clock" };
    if (
      matched.type === "played-cue" &&
      (left.cue?.kind !== right.cue?.kind ||
        left.cue?.source !== right.cue?.source)
    )
      return { success: false, type: "incomparable", reason: "cue" };
    let phase: IAutoMovieRetainedWorldRootComparison.IComparedPhase | undefined;
    if (matched.type === "phase") {
      // A phase runs forward across a nonempty interval on each side.
      const span: number = matched.current.to - matched.current.from;
      if (matched.earlier.to <= matched.earlier.from || span <= 0)
        return { success: false, type: "incomparable", reason: "phase" };
      phase = {
        earlier: phaseOf(matched.earlier, left.time.seconds),
        current: phaseOf(matched.current, right.time.seconds),
      };
      // Native cells can meet a phase only to within half a frame of the later
      // interval, so a wider difference names two different moments.
      if (
        [phase.earlier, phase.current].some(
          (value: number): boolean => value < 0 || value > 1,
        ) ||
        Math.abs(phase.earlier - phase.current) > 0.5 / (current.fps * span)
      )
        return { success: false, type: "incomparable", reason: "phase" };
    }

    const displacement: IAutoMovieVector3 = {
      x: right.root.x - left.root.x,
      y: right.root.y - left.root.y,
      z: right.root.z - left.root.z,
    };
    return {
      success: true,
      match: matched.type,
      basis: "world-metres",
      displacement,
      distance: Math.hypot(displacement.x, displacement.y, displacement.z),
      ...(phase === undefined ? {} : { phase }),
      projection:
        earlier.projection === null || current.projection === null
          ? "unavailable"
          : earlier.projection === current.projection
            ? "same"
            : "different",
      earlier: left,
      current: right,
    };
  }

  /**
   * Write a capture plan request as the named text values
   * `parseCapturePlanRequest` reads, so a request worked out in one host
   * repeats in another as an address, a command line or props.
   *
   * Keys come in the order of `AutoMovieRenderCapturePlanKeys`, and a key whose
   * value is the reader's absent value is left out, so the request that asks
   * for nothing is the empty list. Numbers are written in JavaScript's shortest
   * form that reads back to the same number, lists joined by commas and views
   * by `;`. One pass is written through the inspection's `shade`, several
   * through `passes` with `shade` left out. The inspection keys come last,
   * written by `formatInspectionRequest`. For every request the reader returns,
   * reading the written values gives an equal request.
   *
   * ```ts
   * const address = new URLSearchParams(formatCapturePlanRequest(request));
   * const command = formatCapturePlanRequest(request).flatMap(
   *   ([key, value]) => [`--${key}`, value],
   * );
   * ```
   */
  export function formatPlanRequest(
    request: IAutoMovieCapturePlanRequest,
  ): IAutoMovieCaptureRequestEntry[] {
    const absent: IAutoMovieCapturePlanRequest = AutoMovieRenderCapture.parsePlanRequest(
      new Map<string, string>(),
    );
    const values: IAutoMovieCaptureRequestEntry[] = [];
    if (request.subject !== null) values.push(["subject", request.subject]);

    // Seconds: explicit, or an even sampling against the reader's own defaults.
    if (request.cue !== undefined) {
      values.push(["cue", request.cue.id]);
      if (request.cue.entry !== undefined)
        values.push(["entry", String(request.cue.entry)]);
    } else {
      if (request.sampling.kind === "at")
        values.push(["at", request.sampling.seconds.map(String).join(",")]);
      else {
        const fallback: IAutoMovieCaptureSampling = absent.sampling;
        if (fallback.kind !== "even" || request.sampling.from !== fallback.from)
          values.push(["from", String(request.sampling.from)]);
        if (request.sampling.to !== null)
          values.push(["to", String(request.sampling.to)]);
        if (fallback.kind !== "even" || request.sampling.rate !== fallback.rate)
          values.push(["rate", String(request.sampling.rate)]);
      }
      if (request.events.length !== 0)
        values.push(["events", request.events.map(String).join(",")]);
    }
    if (request.window !== absent.window)
      values.push(["window", String(request.window)]);
    if (request.threshold !== absent.threshold)
      values.push(["threshold", String(request.threshold)]);
    if (request.views.join(";") !== absent.views.join(";"))
      values.push(["views", request.views.join(";")]);

    // Several passes replace the inspection's shade; one pass is that shade.
    const several: boolean = request.passes.length > 1;
    if (several) values.push(["passes", request.passes.join(",")]);
    if (request.sweep !== null) values.push(["sweep", request.sweep]);
    if (request.sweep !== null && request.margin !== absent.margin)
      values.push(["margin", String(request.margin)]);
    if (request.stages !== undefined) values.push(["stages", request.stages]);
    if (request.budget.longest !== absent.budget.longest)
      values.push(["longest", String(request.budget.longest)]);
    if (request.budget.smallest !== absent.budget.smallest)
      values.push(["smallest", String(request.budget.smallest)]);
    if (request.budget.reduction !== absent.budget.reduction)
      values.push(["reduction", request.budget.reduction]);
    if (request.round !== null) values.push(["round", request.round]);
    if (request.compare !== null) values.push(["compare", request.compare]);
    if (request.compare !== null && request.tolerance !== absent.tolerance)
      values.push(["tolerance", String(request.tolerance)]);

    // The inspection keys, with the shade the passes decide.
    const inspection: IAutoMovieInspectionRequest = {
      ...request.inspection,
      shade: several ? absent.inspection.shade : request.passes[0]!,
    };
    values.push(
      ...AutoMovieRenderInspectionRequest.formatRequest(inspection).filter(
        ([key]: [key: string, value: string]): boolean =>
          !(several && key === "shade"),
      ),
    );
    return values;
  }

  /**
   * Read a capture plan request from named text values, the one reader every
   * host maps its source onto: the page passes its address's `URLSearchParams`,
   * the command passes the map of `readCaptureArguments`, and a component
   * passes its props as text.
   *
   * A key given without a value reads as the empty string, which turns a switch
   * on. `AutoMovieRenderCapturePlanKeys` lists every key and
   * `formatCapturePlanRequest` writes a request back. The inspection keys are
   * read by `parseInspectionRequest`.
   *
   * | Key          | Text                                                                             | Absent                   |
   * | ------------ | -------------------------------------------------------------------------------- | ------------------------ |
   * | `subject`    | The name of the subject to load                                                  | The host's only subject  |
   * | `from`, `to` | Subject seconds of an even sampling, `0 <= from < to`                            | 0 and the subject's end  |
   * | `rate`       | Stills per second of an even sampling, positive                                  | 5                        |
   * | `at`         | Exact seconds separated by commas, instead of `from`, `to` and `rate`            | Even sampling            |
   * | `events`     | Seconds separated by commas whose surrounding frames are drawn                   | None                     |
   * | `cue`        | Exact id of a played source event, captured with its native neighborhood         | None                     |
   * | `entry`      | Zero-based sequence entry selecting one repeated play of `cue`                   | A unique play            |
   * | `window`     | Frames drawn on each side of an event or cut, a whole number                     | 3                        |
   * | `threshold`  | The `scdet` score from 0 to 100 at which a video file's frame starts a new scene | 10                       |
   * | `views`      | View texts of the inspection view grammar separated by `;`                       | `film`                   |
   * | `passes`     | Shades separated by commas, instead of `shade`                                   | The inspection's `shade` |
   * | `sweep`      | A path pattern of the units drawn alone and with their neighbours                | No sweep                 |
   * | `margin`     | Metres between two units' boxes that still make them neighbours, with `sweep`    | 0                        |
   * | `stages`     | `plain` or `color`: each selection drawn once per build-up stage                 | No stages                |
   * | `longest`    | The reader's longest edge in pixels                                              | 1568                     |
   * | `smallest`   | The smallest legible cell edge in pixels, at most `longest`                      | 200                      |
   * | `reduction`  | `area` or `nearest`                                                              | `area`                   |
   * | `round`      | A round name: letters, digits, `.`, `_`, `-`                                     | The unnamed capture      |
   * | `compare`    | An earlier round's name, not `round`                                             | No comparison            |
   * | `tolerance`  | Bytes 0 to 255 of channel difference counted as unchanged, with `compare`        | 0                        |
   *
   * It throws an `Error` naming the key for a key it does not know, a key given
   * twice, `at` beside `from`, `to` or `rate`, `passes` beside `shade`,
   * `margin` without `sweep`, `tolerance` without `compare`, and a round
   * compared against itself; and naming the key, the text and what is accepted
   * for a value it cannot read. A view text is checked by
   * `parseInspectionView`; whether the subject offers that view, and whether
   * times lie within it, is `planCapture`'s check.
   *
   * ```ts
   * const request = parseCapturePlanRequest(
   *   new URL(location.href).searchParams,
   * );
   * ```
   */
  export function parsePlanRequest(
    source: IAutoMovieCaptureRequestSource,
  ): IAutoMovieCapturePlanRequest {
    // Admit every name before reading any value.
    const given: Set<string> = new Set();
    for (const key of source.keys()) {
      if (!KNOWN.has(key))
        throw new Error(
          `Capture key "${key}" is not one of ${AutoMovieRenderCapturePlanKeys.join(", ")}`,
        );
      if (given.has(key)) throw new Error(`Capture key "${key}" is given twice`);
      given.add(key);
    }
    function read(key: string): string | null {
      return source.get(key) ?? null;
    }

    // The inspection core reads its own keys; passes are its shades.
    const inspection: IAutoMovieInspectionRequest = AutoMovieRenderInspectionRequest.parseRequest(
      read,
    );
    if (given.has("passes") && given.has("shade"))
      throw new Error("Capture passes and shade name one thing; give only one");
    const passes: AutoMovieInspectionShade[] = given.has("passes")
      ? distinct("passes", read("passes")!, items(read("passes")!)).map(
          (text: string): AutoMovieInspectionShade => shadeOf(text),
        )
      : [inspection.shade];
    if (passes.length === 0)
      refuse("passes", read("passes")!, "one or more shades");

    // Seconds: explicit, or an even sampling.
    if (
      given.has("at") &&
      (given.has("from") || given.has("to") || given.has("rate"))
    )
      throw new Error("Capture at excludes from, to and rate");
    const sampling: IAutoMovieCaptureSampling = given.has("at")
      ? {
          kind: "at",
          seconds: parseCapturePlanRequestSeconds("at", read("at")!, true),
        }
      : even(read);
    const cue: string | null = read("cue");
    const entry: number | null = whole("entry", read("entry"), 0);
    if (cue === null && entry !== null)
      throw new Error("Capture entry requires cue");
    if (cue !== null) {
      if (cue.trim().length === 0) refuse("cue", cue, "an exact source event id");
      if (
        ["at", "from", "to", "rate", "events"].some((key: string): boolean =>
          given.has(key),
        )
      )
        throw new Error("Capture cue excludes at, from, to, rate and events");
    }

    // Views, each checked by the view grammar.
    const views: string[] =
      read("views") === null
        ? [VIEW]
        : distinct(
            "views",
            read("views")!,
            read("views")!
              .split(VIEW_SEPARATOR)
              .map((view: string): string => view.trim())
              .filter((view: string): boolean => view !== ""),
          );
    if (views.length === 0)
      refuse(
        "views",
        read("views")!,
        `view texts separated by ${VIEW_SEPARATOR}`,
      );
    for (const view of views)
      try {
        AutoMovieRenderInspectionRequest.parseView(view);
      } catch (error) {
        throw new Error(
          `Capture views "${view}" is not a view: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }

    // Sweep and its margin.
    const sweep: string | null = read("sweep");
    if (sweep !== null && sweep.trim() === "")
      refuse("sweep", sweep, "a path pattern");
    if (given.has("margin") && sweep === null)
      throw new Error("Capture margin applies only with sweep");

    // Build-up stages.
    const staging: string | null = read("stages");
    const stages: AutoMovieCaptureStages | null =
      staging === null || staging === "plain" || staging === "color"
        ? staging
        : refuse("stages", staging, "plain or color");

    // The reader budget.
    const longest: number = whole("longest", read("longest"), 1) ?? LONGEST;
    const smallest: number = whole("smallest", read("smallest"), 1) ?? SMALLEST;
    if (smallest > longest)
      refuse("smallest", String(smallest), `at most longest (${longest})`);
    const reduction: string = read("reduction") ?? "area";
    if (reduction !== "area" && reduction !== "nearest")
      refuse("reduction", reduction, "area or nearest");

    // Rounds.
    const round: string | null = roundName("round", read("round"));
    const compare: string | null = roundName("compare", read("compare"));
    if (compare !== null && compare === round)
      throw new Error(
        `Capture round "${round}" cannot be compared against itself`,
      );
    if (given.has("tolerance") && compare === null)
      throw new Error("Capture tolerance applies only with compare");
    const tolerance: number =
      bounded("tolerance", read("tolerance"), 0, 255) ?? 0;

    return {
      subject: parseCapturePlanRequestSubject(read("subject")),
      sampling,
      events:
        read("events") === null ? [] : parseCapturePlanRequestSeconds("events", read("events")!, false),
      ...(cue === null
        ? {}
        : { cue: { id: cue, ...(entry === null ? {} : { entry }) } }),
      window: whole("window", read("window"), 0) ?? WINDOW,
      threshold: bounded("threshold", read("threshold"), 0, 100) ?? THRESHOLD,
      views,
      passes,
      sweep: sweep === null ? null : sweep.trim(),
      margin: bounded("margin", read("margin"), 0, Infinity) ?? 0,
      ...(stages === null ? {} : { stages }),
      budget: { longest, smallest, reduction },
      round,
      compare,
      tolerance,
      inspection: { ...inspection, shade: passes[0]! },
    };
  }

  /**
   * Plan a capture as data before anything is drawn: check the request against
   * what the subject offers, then list every cell, fixed by selection, time,
   * view and pass, and lay them out for the reader budget.
   *
   * Cells are ordered by stage when stages are drawn, then selection, then
   * time, then view, then pass, so the views and passes of one instant sit
   * together and every pass of a view shares its camera. A cell's name is its
   * second written to the millisecond (`t002.000`), its view and pass, and for
   * a swept selection its kind and unit, with every character other than
   * letters, digits, `_` and `-` written `_`; a cell's caption names the frame,
   * when the second lies on one, and the second to the millisecond, as the name
   * writes it, then the label of the subject's named instant written the same
   * to the millisecond, which the cell also carries as label, then whichever of
   * view, pass and selection vary in the plan, so a caption fits its cell
   * whatever the second's digits. Times come from `planCaptureFrames` and the
   * sheet layout from `planCaptureLayout`, with a row's group being the views
   * times the passes.
   *
   * Frames around cuts are planned like those around events, for a video file
   * whose cuts were detected before planning.
   *
   * With `stages`, every cell above is planned once per stage of the subject's
   * build-up, stage first, as `AutoMovieEngineBuildup.resolve` answers it: the
   * cell carries its stage, its name ends in `stage-` and the stage id, its
   * caption ends in `stage` and the stage label, and its request adds every
   * part absent at the stage to `hide`, so absent parts are neither drawn nor
   * measured. Under `color` each present part that entered at a stage also
   * takes that stage's `AutoMovieRenderInspectionPalette.stage` colour, before
   * the request's own `color` entries so those still win; a part standing
   * before the first stage keeps its shade. Stage colours apply in the beauty
   * and clay passes only, where the caption then ends with the legend of every
   * stage so far, as label and colour name: `stage frame - foundation blue /
   * frame orange`. A part's pattern matches a drawable by its path or by one of
   * its `identities`, so a model or part with a display name still matches the
   * id a lineage names it by.
   *
   * It throws, before anything is drawn and naming what it refuses: a subject
   * without a name or with a raster that is not a positive whole number of
   * pixels; a view the subject does not offer, listing those it does; a `marks`
   * pattern that matches none of the subject's mark kinds; a sweep that matches
   * no drawn object; times outside the subject; and two cells that would take
   * one name. Every view text is read by `parseInspectionView`, which refuses
   * malformed text; `film` and a fixed camera need no name. With `stages` it
   * also throws for a subject without a build-up or without stages, for
   * build-up parts whose patterns match no drawable path, listing them, for
   * `color` with more stages than the palette has stage colours, and for the
   * build-up refusals of `AutoMovieEngineBuildup.resolve`.
   */
  export function plan(
    props: IAutoMovieCapturePlanProps,
  ): IAutoMovieCapturePlan {
    const { request, subject } = props;
    if (subject.name.trim() === "")
      throw new Error("A capture subject has no name");
    if (
      ![subject.width, subject.height].every((size: number): boolean => size > 0)
    )
      throw new Error(
        `Subject ${subject.name}'s raster ${subject.width}x${subject.height} is not a positive whole number of pixels`,
      );

    // Views: well-formed, and a named one offered by the subject.
    for (const view of request.views) {
      const parsed: IAutoMovieInspectionView = AutoMovieRenderInspectionRequest.parseView(
        view,
      );
      if (parsed.type === "named" && !subject.views.includes(parsed.name))
        throw new Error(
          `Subject ${subject.name} has no view "${parsed.name}"; it offers ${subject.views.join(", ")}, film, or a camera by coordinates`,
        );
    }

    // Marks: every kind pattern matches a kind the subject supplies.
    for (const pattern of request.inspection.marks)
      if (
        !subject.marks.some((kind: string): boolean =>
          matchInspectionPath(kind, pattern),
        )
      )
        throw new Error(
          `Mark pattern "${pattern}" matches none of subject ${subject.name}'s mark kinds: ${subject.marks.join(", ") || "none"}`,
        );

    // Selections: the request's own, or each swept unit alone and with its neighbours.
    const selections: IAutoMovieCaptureSelection[] =
      request.sweep === null
        ? [{ kind: "whole", parts: request.inspection.parts }]
        : planCaptureSweep(request, subject);

    // Stages: each completed stage of the subject's build-up, or one unstaged pass.
    const stages: (IStaged | null)[] =
      request.stages === undefined
        ? [null]
        : planCaptureStage(
            request.stages,
            subject,
            request.inspection,
            request.passes.some(colors),
          );

    // Times, then every cell.
    const playedCue: Readonly<IAutoMoviePlaybackEvent> | undefined =
      request.cue === undefined
        ? undefined
        : AutoMovieRenderCapture.resolveCue(subject, request.cue);
    const frames: ReturnType<typeof planCaptureFrames> = planCaptureFrames({
      durationSeconds: subject.durationSeconds,
      fps: subject.fps,
      sampling:
        playedCue === undefined ? request.sampling : { kind: "at", seconds: [] },
      events: playedCue === undefined ? request.events : [playedCue.globalTime],
      cuts: props.cuts,
      window: request.window,
    });
    const { times, windows } = frames;
    if (
      playedCue !== undefined &&
      !times.some(
        (time: IAutoMovieCaptureTime): boolean =>
          time.seconds === playedCue.globalTime,
      )
    ) {
      // The neighboring native frame never stands in for an exact played pose.
      times.push({ seconds: playedCue.globalTime, frame: null });
      times.sort(
        (left: IAutoMovieCaptureTime, right: IAutoMovieCaptureTime): number =>
          left.seconds - right.seconds,
      );
    }
    const cells: IAutoMovieCaptureCell[] = [];
    const names: Map<string, string> = new Map();

    // Named instants by their second to the millisecond, the resolution a cell is named at.
    const labels: Map<string, string> = new Map(
      (subject.instants ?? []).map(
        (instant: IAutoMovieCaptureInstant): [string, string] => [
          instant.seconds.toFixed(3),
          instant.label,
        ],
      ),
    );
    for (const staged of stages)
      for (const selection of selections)
        for (const time of times)
          for (const view of request.views)
            for (const pass of request.passes) {
              const atCue: boolean =
                playedCue !== undefined && playedCue.globalTime === time.seconds;
              const name: string = [
                `t${time.seconds.toFixed(3).padStart(7, "0")}`,
                ...(atCue && time.frame === null ? ["pose"] : []),
                slug(view),
                pass,
                ...(selection.kind === "whole"
                  ? []
                  : [selection.kind, slug(selection.unit)]),
                ...(staged === null
                  ? []
                  : ["stage", slug(staged.state.stage.id)]),
              ].join("-");
              const key: string = name.toLowerCase();
              const previous: string | undefined = names.get(key);
              if (previous !== undefined)
                throw new Error(
                  `Capture cells "${previous}" and "${name}" would write the same PNG on a case-insensitive file system. Choose times, views, swept units or stage ids that give distinct file names.`,
                );
              names.set(key, name);
              const label: string | null = atCue
                ? playedCue!.id
                : (labels.get(time.seconds.toFixed(3)) ?? null);
              cells.push({
                index: cells.length,
                name,
                selection,
                time,
                view,
                pass,
                ...(staged === null ? {} : { stage: staged.state.stage }),
                request: inspect(request.inspection, pass, selection, staged),
                label,
                caption: planCaptureCaption(
                  request,
                  selections.length,
                  time,
                  label,
                  view,
                  pass,
                  selection,
                  staged,
                ),
              });
            }

    return {
      subject,
      request,
      times,
      windows,
      ...(playedCue === undefined ? {} : { playedCue }),
      cells,
      layout: planCaptureLayout({
        width: subject.width,
        height: subject.height,
        count: cells.length,
        group: request.views.length * request.passes.length,
        budget: request.budget,
        // A cell the draw fails is captioned with " not drawn" after its caption.
        captions: cells.map(
          (cell: IAutoMovieCaptureCell): string => `${cell.caption} not drawn`,
        ),
      }),
    };
  }

  /**
   * Resolve a played source event on both the shot and output clocks. The
   * subject supplies admitted occurrences from its sequence. Select an entry
   * when the same source event plays several times. Missing, ambiguous or
   * out-of-range occurrences throw with the subject and cue in the message.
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
  ): Readonly<IAutoMoviePlaybackEvent> {
    const matching: readonly IAutoMoviePlaybackEvent[] = (
      subject.playedCues ?? []
    ).filter((event: IAutoMoviePlaybackEvent): boolean => event.id === cue.id);
    const candidates: readonly IAutoMoviePlaybackEvent[] =
      cue.entry === undefined
        ? matching
        : matching.filter(
            (event: IAutoMoviePlaybackEvent): boolean =>
              event.entry === cue.entry,
          );
    if (candidates.length !== 1) {
      const listed: string = matching
        .map(
          (event: IAutoMoviePlaybackEvent): string =>
            `entry ${event.entry} at ${event.globalTime} s`,
        )
        .join(", ");
      if (candidates.length === 0)
        throw new Error(
          `Subject ${subject.name} has no played cue "${cue.id}"${cue.entry === undefined ? "" : ` at entry ${cue.entry}`}.${listed.length === 0 ? "" : ` Available: ${listed}.`}`,
        );
      throw new Error(
        `Subject ${subject.name} plays cue "${cue.id}" more than once: ${listed}. Supply entry to choose one occurrence.`,
      );
    }
    const selected: IAutoMoviePlaybackEvent = candidates[0]!;
    // The played clock must land on the subject, and the copied source time
    // must be the event the shot authored.
    if (
      selected.time !== selected.shotTime ||
      selected.globalTime < 0 ||
      selected.globalTime > subject.durationSeconds
    )
      throw new Error(
        `Subject ${subject.name} has invalid source timing for played cue "${cue.id}".`,
      );
    return structuredClone(selected);
  }

  /** An exact uniform native frame grid and the interval to review. */
  export interface INativeReviewFramePlanProps {
    /** Positive numerator and denominator in frames per second. */
    frameRate: readonly [number, number];
    /** First and last native indices, both included. */
    frames: readonly [number, number];
    /** Keep every native frame in these inclusive decisive intervals. */
    decisive?: readonly (readonly [number, number])[];
  }

  /** Native indices and planned cadence for the requested interval. */
  export interface INativeReviewFramePlan {
    /** A source below ten frames per second cannot meet the review cadence. */
    type: "planned" | "source-rate-below-review";
    /** Endpoints and selected native indices in strictly ascending order. */
    frames: readonly number[];
    /** Largest gap in seconds as an exact fraction, or null for a single frame. */
    largestGap: readonly [number, number] | null;
  }

  /**
   * Plan representative stills at native addresses on an exact uniform grid.
   * Keep both endpoints and all frames in decisive intervals. Use the longest
   * native stride at most one tenth of a second. A slower grid keeps all of its
   * samples and reports the cadence shortfall. The plan does not certify that
   * the caller has retained any requested image.
   */
  export function planReviewFrames(
    props: AutoMovieRenderCapture.INativeReviewFramePlanProps,
  ): AutoMovieRenderCapture.INativeReviewFramePlan {
    const [numerator, denominator] = props.frameRate;
    if (numerator < 1 || denominator < 1)
      throw new Error("A review frame grid needs a positive rational rate");
    const [first, last] = props.frames;
    // The bound keeps one plan a reviewable size and its loops finite.
    if (first < 0 || last < first || last - first >= 1_000_000)
      throw new Error(
        "A review needs one to one million consecutive native frame addresses",
      );
    const intervals: [number, number][] = (props.decisive ?? []).map(
      ([start, end]) => {
        if (start < first || end < start || end > last)
          throw new Error(
            "A decisive interval must be within the requested native frame addresses",
          );
        return [start, end];
      },
    );
    intervals.sort((left, right) => left[0] - right[0]);

    // The exact maximum gap is one tenth of a second. Keep the comparison in
    // integers so three frames at 30000/1001 never pass as 0.1 seconds.
    const stride: number = Number(
      BigInt(numerator) / (10n * BigInt(denominator)),
    );
    const frames = new Set<number>([first, last]);
    const step: number = Math.max(1, stride);
    for (let frame: number = first; frame < last; ) {
      frames.add(frame);
      if (last - frame <= step) break;
      frame += step;
    }
    let visitedThrough: number = first - 1;
    for (const [start, end] of intervals) {
      for (
        let frame: number = Math.max(start, visitedThrough + 1);
        frame <= end;
        frame++
      )
        frames.add(frame);
      visitedThrough = Math.max(visitedThrough, end);
    }

    const ordered: number[] = [...frames].sort((left, right) => left - right);
    let gap: number = 0;
    for (let index: number = 1; index < ordered.length; index++)
      gap = Math.max(gap, ordered[index]! - ordered[index - 1]!);
    return {
      type: stride === 0 ? "source-rate-below-review" : "planned",
      frames: ordered,
      largestGap: gap === 0 ? null : [gap * denominator, numerator],
    };
  }

  /**
   * Plan the FFmpeg arguments that extract exactly the given frames of a video
   * file, the file's own pixels, as numbered PNG stills.
   *
   * One `select` expression names every index: a run of consecutive indices as
   * `between(n,first,last)` and a lone index as `eq(n,index)`, joined by `+`.
   * `-fps_mode passthrough` keeps each selected frame once with its own
   * timestamp instead of duplicating or dropping frames to a constant rate. The
   * k-th selected frame, counting from zero in ascending index order, is
   * written as `<directory>/s<k>.png` with `k` padded to five digits, in 8-bit
   * RGB.
   *
   * The caller may select an absolute stream index. Omitting it selects the
   * first video stream. Enable `presentation` to retain input PTS and emit
   * `showinfo` for the actual selected frames, in PNG order. An empty list or a
   * frame or stream index outside the nonnegative safe integers throws.
   *
   * ```ts
   * planVideoFrames({
   *   file: "delivery.mp4",
   *   frames: [57, 58, 59, 90],
   *   directory: "out",
   * });
   * // [..., "-vf", "select='between(n,57,59)+eq(n,90)'", "-fps_mode", "passthrough", ...]
   * ```
   */
  export function planVideoFrames(
    props: IAutoMoviePlanVideoFramesProps,
  ): string[] {
    if (props.frames.length === 0)
      throw new Error("A video extraction needs at least one frame");
    for (const frame of props.frames)
      if (frame < 0)
        throw new Error(
          `Video frame ${frame} is not a whole number of zero or more`,
        );

    // Runs of consecutive indices, in ascending order.
    const sorted: number[] = [...new Set(props.frames)].sort(
      (a: number, b: number): number => a - b,
    );
    const terms: string[] = [];
    for (let start: number = 0; start < sorted.length; ) {
      let end: number = start;
      while (end + 1 < sorted.length && sorted[end + 1] === sorted[end]! + 1)
        end++;
      terms.push(
        start === end
          ? `eq(n,${sorted[start]})`
          : `between(n,${sorted[start]},${sorted[end]})`,
      );
      start = end + 1;
    }
    return [
      "-hide_banner",
      "-nostats",
      "-y",
      ...(props.presentation === true ? ["-copyts"] : []),
      "-i",
      props.file,
      "-map",
      videoStreamMap(props.streamIndex),
      "-an",
      "-vf",
      `select='${terms.join("+")}'${props.presentation === true ? ",showinfo=checksum=0" : ""}`,
      "-fps_mode",
      "passthrough",
      "-pix_fmt",
      "rgb24",
      "-start_number",
      "0",
      `${props.directory}/s%05d.png`,
    ];
  }

  /**
   * Map a command line onto the named text values `parseCapturePlanRequest`
   * reads, the command's whole share of reading a request.
   *
   * Each option is `--<key> <value>`, `--<key>=<value>`, or `--<key>` alone,
   * which reads as the empty string and turns a switch on, as `?<key>` does in
   * an address. An option takes the next argument as its value unless that
   * argument starts with `--`, so a negative number or an axis cut such as
   * `-x:0.2` is a value. Which keys exist is the reader's to decide.
   *
   * It throws for an argument that is not an option where one is expected, and
   * for an option given twice, naming it.
   *
   * ```ts
   * const request = parseCapturePlanRequest(
   *   readCaptureArguments(process.argv.slice(2)),
   * );
   * ```
   */
  export function readArguments(
    argv: readonly string[],
  ): Map<string, string> {
    const values: Map<string, string> = new Map();
    for (let index: number = 0; index < argv.length; index++) {
      const argument: string = argv[index]!;
      if (!argument.startsWith("--") || argument.length === 2)
        throw new Error(
          `Capture argument "${argument}" is not an option --<key>`,
        );

      // The value is after `=`, the next argument that is not an option, or empty.
      const equals: number = argument.indexOf("=");
      const key: string =
        equals === -1 ? argument.slice(2) : argument.slice(2, equals);
      const next: string | undefined = argv[index + 1];
      let value: string = "";
      if (equals !== -1) value = argument.slice(equals + 1);
      else if (next !== undefined && !next.startsWith("--")) {
        value = next;
        index++;
      }
      if (values.has(key))
        throw new Error(`Capture option --${key} is given twice`);
      values.set(key, value);
    }
    return values;
  }

  /**
   * Draw a planned capture through the host's draw function and write its
   * stills, contact sheets and record into its opened folder, so every rule of
   * a capture runs the same in a Node host, a page and a test.
   *
   * Each cell is drawn in plan order, one at a time. A drawn still gets its
   * labels stamped at their anchors, at a scale that keeps a label's font pixel
   * at least one sheet pixel after the still is reduced into its cell, and is
   * written as `<cell name>.png` with its content hash, RGB except a `graphics`
   * still, which keeps its straight alpha as RGBA. A cell whose draw throws, or
   * returns a picture that is not the subject's raster, is recorded with the
   * cause and stands on the sheet as a marked cell, and the run continues.
   * Sheets are written as `sheet-001.png` onwards as each fills. Diagnostics
   * supplied by the drawn cells are reduced in film time for the record. A
   * drawn cell can also retain its selected source-backed trail samples with
   * their own exact clocks. With a `compare` round, `compareCaptureRounds`
   * follows at `match` and diffs those findings against the earlier record's.
   * The record comes last.
   *
   * With `resume`, each drawn still gets a sealed `<cell>.resume.json` entry
   * naming the capture's identity. With `reuse` and a folder opened with
   * `resume`, a cell whose entry and still prove the same capture is not drawn.
   * Any other cell is drawn. The entries are removed before the record, so a
   * resumed folder is byte-identical to an uninterrupted one.
   *
   * Files are touched in the order `AutoMovieRenderCaptureFolder` states: the
   * host opens the folder for the plan's round and compared round, which checks
   * both before anything is deleted; every still and sheet is claimed in a
   * `running` record before the first is written, the comparison's files are
   * claimed before it writes, and the `complete` record is written last. It
   * rejects a folder opened for another round, and a storage failure, leaving a
   * record that owns every file written so far.
   *
   * ```ts
   * const plan = planCapture({ request, subject, cuts: [] });
   * const folder = await AutoMovieRenderCaptureFolder.open({
   *   storage: fs,
   *   root: "media/capture",
   *   round: request.round,
   *   compare: request.compare,
   * });
   * const record = await runCapture({
   *   plan,
   *   draw,
   *   folder,
   *   revision,
   *   match: "cell",
   * });
   * ```
   */
  export async function run(
    props: IAutoMovieRunCaptureProps,
  ): Promise<IAutoMovieCaptureCompleteRecord> {
    const { plan } = props;
    const { layout, subject, request } = plan;
    const { folder } = props;
    if (folder.round !== request.round || folder.compare !== request.compare)
      throw new Error(
        `The capture folder was opened for round ${folder.round ?? "none"} compared with ${folder.compare ?? "none"}, but the plan asks for ${request.round ?? "none"} compared with ${request.compare ?? "none"}`,
      );

    // Claim every still, sheet and journal entry before the first is written.
    const journal: ICaptureJournal | null =
      props.resume === undefined
        ? null
        : openCaptureJournal(props, props.resume);
    const sheetNames: string[] = Array.from(
      { length: layout.sheets },
      (_: unknown, index: number): string =>
        `sheet-${String(index + 1).padStart(3, "0")}.png`,
    );
    await folder.claim([
      ...plan.cells.map(
        (cell: IAutoMovieCaptureCell): string => `${cell.name}.png`,
      ),
      ...sheetNames,
      ...(journal?.names ?? []),
    ]);

    // A label's font pixel stays at least one sheet pixel once the still is reduced into its cell.
    const labelScale: number = scaleCaptureLabels(subject, layout);

    // Draw, stamp, write and lay each cell in plan order.
    const rows: IAutoMovieCaptureCellRecord[] = [];
    const packets: IAutoMovieInspectionDiagnostics[] = [];
    const sheets: string[] = [];
    let sheet: AutoMovieRenderRasterSheet | null = null;
    for (const cell of plan.cells) {
      const place: Pick<IAutoMovieCaptureCellRecord, "sheet" | "row" | "column"> =
        {
          sheet: sheetNames[Math.floor(cell.index / layout.perSheet)]!,
          row: Math.floor((cell.index % layout.perSheet) / layout.columns),
          column: (cell.index % layout.perSheet) % layout.columns,
        };
      const fixed: Pick<
        IAutoMovieCaptureCellRecord,
        | "index"
        | "name"
        | "selection"
        | "time"
        | "view"
        | "pass"
        | "label"
        | "stage"
      > = {
        index: cell.index,
        name: cell.name,
        selection: cell.selection,
        time: cell.time,
        view: cell.view,
        pass: cell.pass,
        label: cell.label,
        ...(cell.stage === undefined ? {} : { stage: cell.stage.id }),
      };
      sheet ??= new AutoMovieRenderRasterSheet(
        layout.perSheet,
        layout.columns,
        layout.cell.width,
        layout.cell.height,
        layout.reduction,
        layout.lines,
      );

      // A proven still stands in for its draw. Writing its own bytes back keeps
      // the folder's write order, and so the record's file list, as an
      // uninterrupted run leaves it.
      const reused: ICaptureJournalReuse | null =
        (await journal?.reuse(cell)) ?? null;
      if (reused !== null) {
        await folder.write(reused.row.file, reused.bytes);
        if (reused.diagnostics !== undefined) packets.push(reused.diagnostics);
        rows.push(reused.row);
        sheet.add(reused.picture, cell.caption);
        sheet = await full(sheet, cell, folder, sheets, sheetNames, plan);
        continue;
      }

      let drawing: IAutoMovieCaptureDrawing;
      let packet: IAutoMovieInspectionDiagnostics | undefined;
      try {
        drawing = await props.draw(cell);
        if (
          drawing.picture.width !== subject.width ||
          drawing.picture.height !== subject.height
        )
          throw new Error(
            `the draw returned ${drawing.picture.width}x${drawing.picture.height} pixels where the subject is ${subject.width}x${subject.height}`,
          );
        const { diagnostics } = drawing;
        if (diagnostics !== undefined) {
          const outputFrame: number | undefined = cell.time.frame ?? undefined;
          const { time } = diagnostics;
          if (
            time.filmTime !== cell.time.seconds ||
            (time.outputFrame !== undefined && time.outputFrame !== outputFrame)
          )
            throw new Error(
              `Inspection diagnostics do not match cell ${cell.name} at ${cell.time.seconds} s.`,
            );
          packet =
            outputFrame === undefined
              ? diagnostics
              : {
                  ...diagnostics,
                  time: { ...time, outputFrame },
                };
          packets.push(packet);
        }
      } catch (error) {
        const cause: string =
          error instanceof Error ? error.message : String(error);
        rows.push({ ...fixed, ...place, success: false, cause });
        sheet.add(markCaptureCell(layout.cell), `${cell.caption} not drawn`);
        sheet = await full(sheet, cell, folder, sheets, sheetNames, plan);
        continue;
      }
      const picture: IAutoMovieRasterImage = drawing.picture;
      for (const label of drawing.labels)
        AutoMovieRenderPicture.stampRasterLabel(
          picture,
          label.text,
          labelScale,
          label,
        );
      const file: string = `${cell.name}.png`;
      // The graphics plate keeps its straight alpha as the compositing matte.
      const bytes: Uint8Array = await AutoMovieRenderPicture.encodeRasterPng(
        picture,
        {
          alpha: cell.pass === "graphics",
        },
      );
      await folder.write(file, bytes);
      const patterns: readonly string[] = cell.request.trail;
      const motionTrails: IAutoMovieInspectionTrail[] | undefined =
        patterns.length === 0
          ? undefined
          : drawing.motionTrails?.filter(
              (trail: IAutoMovieInspectionTrail): boolean =>
                trail.motion !== undefined &&
                patterns.some((pattern: string): boolean =>
                  matchInspectionPath(trail.path, pattern),
                ),
            );
      const row: CaptureJournalDrawnRow = {
        ...fixed,
        ...place,
        success: true,
        file,
        hash: AutoMovieRenderPicture.hashRasterImage(picture),
        fileSha256: AutoMovieEnginePicture.digestAutoMovieBytes(bytes).slice(
          "sha256:".length,
        ),
        backend: drawing.backend ?? null,
        camera: drawing.camera ?? null,
        repeat: drawing.repeat ?? null,
        resolved: drawing.resolved ?? null,
        ...(motionTrails !== undefined && motionTrails.length !== 0
          ? { motionTrails }
          : {}),
        ...(drawing.droppedLabels === undefined
          ? {}
          : { droppedLabels: drawing.droppedLabels }),
        ...(drawing.picks === undefined ? {} : { picks: drawing.picks }),
      };
      rows.push(row);
      // The entry follows its still, so a kill between them leaves a still no
      // entry vouches for.
      await journal?.record(cell, row, packet);
      sheet.add(picture, cell.caption);
      sheet = await full(sheet, cell, folder, sheets, sheetNames, plan);
    }

    // The findings, which the comparison diffs, then the comparison, then the record.
    const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | undefined =
      packets.length === 0
        ? undefined
        : AutoMovieRenderInspectionMarks.reduceEpisodes(
            packets.sort(
              (
                left: IAutoMovieInspectionDiagnostics,
                right: IAutoMovieInspectionDiagnostics,
              ): number => left.time.filmTime - right.time.filmTime,
            ),
          );
    const comparison: IAutoMovieCaptureComparison | null =
      request.compare === null
        ? null
        : await AutoMovieRenderCapture.compareRounds({
            folder,
            round: request.compare,
            rows,
            match: props.match,
            tolerance: request.tolerance,
            budget: request.budget,
            raster: { width: subject.width, height: subject.height },
            ...(diagnostics === undefined ? {} : { diagnostics }),
          });
    // A complete folder holds what an unjournaled capture writes, nothing more.
    await journal?.clear();
    return folder.close({
      subject: {
        name: subject.name,
        durationSeconds: subject.durationSeconds,
        fps: subject.fps,
        width: subject.width,
        height: subject.height,
      },
      revision: props.revision,
      request: AutoMovieRenderCapture.formatPlanRequest(request),
      budget: request.budget,
      layout,
      times: plan.times,
      windows: plan.windows,
      ...(plan.playedCue === undefined ? {} : { playedCue: plan.playedCue }),
      rows,
      sheets,
      comparison,
      video: props.video ?? null,
      section: props.section ?? null,
      ...(diagnostics === undefined ? {} : { diagnostics }),
    });
  }

  /**
   * Capture an encoded or generated video file as stills of its own frames: the
   * frames around every cut the file holds and every event the request names,
   * beside an even sampling, through the same folder, sheets, record and
   * comparison as a drawn capture.
   *
   * The steps, each through the injected storage and process runner:
   *
   * 1. Plan the request against the file's clock with no cuts, refusing what the
   *    file cannot give before the folder is touched.
   * 2. Open the folder, run `planVideoSceneCuts` at `request.threshold`, read the
   *    report with `readVideoSceneCuts` and delete it.
   * 3. Plan again with the cuts, so every frame within `request.window` frames of
   *    a cut is planned as an event's are.
   * 4. Run `planVideoFrames` for the planned frames, then let `runCapture` read
   *    each extracted still as its cell's picture, delete the extracted file
   *    and write the still under the cell's name.
   *
   * Each still is captioned by its frame index and estimated sampling second.
   * The exact decoder clock, when `extract` supplies one, keeps the source
   * stream and rational PTS beside the estimated sampling addresses. A planned
   * frame the file does not hold, as when the file is shorter than its stated
   * duration, is a failed cell with the cause, and a comparison against the
   * source's round at `time` matching reports it unmatched. The record lists
   * the file, the threshold and every detected cut with its score, so a file
   * with no cut records zero cuts at the threshold used.
   *
   * It rejects a request for played cues, views, passes, a sweep or an
   * inspection, since a file's pixels are drawn already, and explicit seconds
   * that fall between the file's frames.
   */
  export async function runVideo(
    props: IAutoMovieRunVideoCaptureProps,
  ): Promise<IAutoMovieCaptureCompleteRecord> {
    // 1. What a file cannot give is refused before the folder is touched.
    const { request } = props;
    if (request.cue !== undefined)
      throw new Error(
        "A video file has no played source cues. Capture its frames by number or time.",
      );
    if (
      request.views.join(";") !== "film" ||
      request.passes.length !== 1 ||
      request.sweep !== null ||
      AutoMovieRenderInspectionRequest.formatRequest(request.inspection).length !== 0
    )
      throw new Error(
        "A video file's capture takes no views, passes, sweep or inspection: its pixels are drawn already",
      );
    const subject: IAutoMovieCaptureSubject = {
      ...props.subject,
      views: [FILE_VIEW],
      drawables: [],
      marks: [],
    };
    const fileRequest: IAutoMovieCapturePlanRequest = {
      ...request,
      views: [FILE_VIEW],
    };
    function plan(cuts: readonly number[]): IAutoMovieCapturePlan {
      const planned: IAutoMovieCapturePlan = AutoMovieRenderCapture.plan({
        request: fileRequest,
        subject,
        cuts,
      });
      const between: IAutoMovieCaptureCell | undefined = planned.cells.find(
        (cell: IAutoMovieCaptureCell): boolean => cell.time.frame === null,
      );
      if (between !== undefined)
        throw new Error(
          `Second ${between.time.seconds} falls between the frames of ${props.file}`,
        );
      return planned;
    }
    plan([]);

    // 2. Detect the cuts.
    const folder: AutoMovieRenderCaptureFolder =
      await AutoMovieRenderCaptureFolder.open({
        storage: props.storage,
        root: props.root,
        round: request.round,
        compare: request.compare,
      });
    await folder.claim([REPORT]);
    await props.run(
      planVideoSceneCuts({
        file: props.file,
        report: `${folder.directory}/${REPORT}`,
        threshold: request.threshold,
        ...(props.streamIndex === undefined
          ? {}
          : { streamIndex: props.streamIndex }),
      }),
    );
    const cuts: IRunVideoCaptureCut[] = readVideoSceneCuts(
      new TextDecoder().decode(await folder.read(REPORT)),
    );
    await folder.remove(REPORT);

    // 3. Plan with the cuts, keeping only those within the file's stated duration.
    const planned: IAutoMovieCapturePlan = plan(
      cuts
        .map((cut: { seconds: number; score: number }): number => cut.seconds)
        .filter((seconds: number): boolean => seconds <= subject.durationSeconds),
    );

    // 4. Extract the planned frames, then capture them as cells.
    const extracted: Map<number, string> = new Map(
      planned.times.map(
        (time: { frame: number | null }, index: number): [number, string] => [
          time.frame!,
          `s${String(index).padStart(5, "0")}.png`,
        ],
      ),
    );
    await folder.claim([...extracted.values()]);
    const selectedFrames: number[] = [...extracted.keys()];
    const extraction: string[] = AutoMovieRenderCapture.planVideoFrames({
      file: props.file,
      frames: selectedFrames,
      directory: folder.directory,
      ...(props.streamIndex === undefined
        ? {}
        : { streamIndex: props.streamIndex }),
      presentation: props.extract !== undefined,
    });
    let presentation: IAutoMovieCaptureVideoSource.IPresentation | undefined;
    if (props.extract === undefined) await props.run(extraction);
    else presentation = await props.extract(extraction, selectedFrames);
    return AutoMovieRenderCapture.run({
      plan: planned,
      folder,
      revision: props.revision,
      match: "time",
      video: {
        file: props.file,
        threshold: request.threshold,
        cuts,
        ...(presentation === undefined ? {} : { presentation }),
      },
      draw: async (
        cell: IAutoMovieCaptureCell,
      ): Promise<IAutoMovieCaptureDrawing> => {
        const name: string = extracted.get(cell.time.frame!)!;
        let bytes: Uint8Array;
        try {
          bytes = await folder.read(name);
        } catch (error) {
          throw new Error(
            `${props.file} has no frame ${cell.time.frame}: ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
          );
        }
        await folder.remove(name);
        return {
          picture: await AutoMovieRenderPicture.decodeRasterPng(bytes),
          labels: [],
          backend: BACKEND,
        };
      },
    });
  }

  /**
   * Refuse a capture page that is not ready or does not expose the commissioned
   * clock, before any sound is prepared or pixel captured: the page must be
   * ready, report the commissioned duration and frame rate, and count exactly
   * `durationSeconds * fps` frames, an integer. Readiness is no visual or
   * physical acceptance.
   *
   * @param host Values read from the capture page.
   * @param expected The commissioned duration and rate.
   */
  export function assertClock(
    host: IAutoMovieAssertCaptureClockHost,
    expected: IAutoMovieAssertCaptureClockExpected,
  ): void {
    if (
      host.ready !== true ||
      host.durationSeconds !== expected.durationSeconds ||
      host.fps !== expected.fps ||
      host.frameCount !== host.durationSeconds * host.fps
    )
      throw new Error(
        "The capture page does not expose the complete commissioned clock",
      );
  }

  /**
   * The capture URL of a local review page: the requested URL with its path and
   * unrelated options kept, the given capture parameters set, and autoplay
   * (`play`) removed because capture seeks each frame. Only an HTTP loopback
   * host is admitted, so capture never drives a remote page.
   *
   * @param requested The review page URL.
   * @param parameters Capture parameters to set, such as raster and range.
   * @returns The capture URL.
   */
  export function planUrl(
    requested: string,
    parameters: Readonly<Record<string, string>>,
  ): string {
    const result: URL = new URL(requested);
    if (
      result.protocol !== "http:" ||
      !["127.0.0.1", "localhost", "[::1]"].includes(result.hostname)
    )
      throw new Error("Capture requires a local HTTP review page");
    for (const [key, value] of Object.entries(parameters))
      result.searchParams.set(key, value);
    result.searchParams.delete("play");
    return result.href;
  }
}

/*
 * The sides shown on one comparison row and any reason they could not pair.
 */
interface IRowPair {
  /*
   * The earlier still, if this entry represents one.
   */
  earlier: IAutoMovieCaptureCellRecord | null;

  /*
   * This capture's still, if this entry represents one.
   */
  current: IAutoMovieCaptureCellRecord | null;

  /*
   * Why a row with no counterpart stayed unmatched, if known.
   */
  cause?: string;
}

/*
 * Every row from both captures at one matching key.
 */
interface IRowGroup {
  /*
   * The earlier capture rows, in plan order.
   */
  earlier: IAutoMovieCaptureCellRecord[];

  /*
   * The current capture rows, in plan order.
   */
  current: IAutoMovieCaptureCellRecord[];
}

/*
 * Index every occurrence of a row key, keeping the two captures distinct.
 */
function groupRows(
  rows: Readonly<IGroupRows>,
  key: (row: IAutoMovieCaptureCellRecord) => string,
): Map<string, IRowGroup> {
  const groups: Map<string, IRowGroup> = new Map();
  for (const side of ["earlier", "current"] as const)
    for (const row of rows[side]) {
      const name: string = key(row);
      let group: IRowGroup | undefined = groups.get(name);
      if (group === undefined) {
        group = { earlier: [], current: [] };
        groups.set(name, group);
      }
      group[side].push(row);
    }
  return groups;
}

/*
 * The exact sample clock. Cell matching also requires the native index.
 */
function clockAddress(
  row: IAutoMovieCaptureCellRecord,
  match: IAutoMovieCaptureComparisonProps["match"],
): string {
  const { seconds, frame } = row.time;
  return JSON.stringify([
    seconds,
    frame === null ? "continuous" : "native",
    match === "cell" ? frame : null,
  ]);
}

/*
 * Pair uniquely comparable rows and keep every other row in its plan order.
 */
function pairRows(
  round: string,
  match: IAutoMovieCaptureComparisonProps["match"],
  earlier: readonly IAutoMovieCaptureCellRecord[],
  current: readonly IAutoMovieCaptureCellRecord[],
): IRowPair[] {
  const groups: Map<string, IRowGroup> = groupRows(
    { earlier, current },
    (row: IAutoMovieCaptureCellRecord): string =>
      JSON.stringify([
        clockAddress(row, match),
        row.pass,
        row.selection.kind,
        row.selection.kind === "whole"
          ? row.selection.parts
          : row.selection.unit,
        row.stage ?? null,
        match === "cell" ? row.view : null,
      ]),
  );
  const earlierSeconds: Set<string> | null =
    match === "time"
      ? new Set(earlier.map((row) => clockAddress(row, match)))
      : null;
  const currentSeconds: Set<string> | null =
    match === "time"
      ? new Set(current.map((row) => clockAddress(row, match)))
      : null;
  const matched: Set<IAutoMovieCaptureCellRecord> = new Set();
  const counterparts: Map<
    IAutoMovieCaptureCellRecord,
    IAutoMovieCaptureCellRecord
  > = new Map();
  const causes: Map<IAutoMovieCaptureCellRecord, string> = new Map();

  /*
   * A repeated key has no one-to-one match until another known field
   * distinguishes it.
   */
  function pairUnique(group: IRowGroup): boolean {
    if (group.earlier.length !== 1 || group.current.length !== 1) return false;
    matched.add(group.earlier[0]!);
    counterparts.set(group.current[0]!, group.earlier[0]!);
    return true;
  }
  for (const group of groups.values()) {
    if (pairUnique(group)) continue;
    if (
      match === "time" &&
      group.earlier.length > 0 &&
      group.current.length > 0
    )
      for (const views of groupRows(
        group,
        (row: IAutoMovieCaptureCellRecord): string => row.view,
      ).values())
        pairUnique(views);

    const oldOnly: IAutoMovieCaptureCellRecord[] = group.earlier.filter(
      (row: IAutoMovieCaptureCellRecord): boolean => !matched.has(row),
    );
    const currentOnly: IAutoMovieCaptureCellRecord[] = group.current.filter(
      (row: IAutoMovieCaptureCellRecord): boolean => !counterparts.has(row),
    );
    if (oldOnly.length > 0 && currentOnly.length > 0) {
      for (const row of [...oldOnly, ...currentOnly])
        causes.set(row, "the comparison is ambiguous at this second");
      continue;
    }
    for (const row of oldOnly)
      if (currentSeconds?.has(clockAddress(row, match)))
        causes.set(
          row,
          "this capture has no remaining cell with the same pass and selection at this second",
        );
    for (const row of currentOnly)
      if (earlierSeconds?.has(clockAddress(row, match)))
        causes.set(
          row,
          `round ${round} has no remaining cell with the same pass and selection at this second`,
        );
  }
  return [
    ...current.map(
      (row: IAutoMovieCaptureCellRecord): IRowPair => ({
        earlier: counterparts.get(row) ?? null,
        current: row,
        cause: causes.get(row),
      }),
    ),
    ...earlier
      .filter((row: IAutoMovieCaptureCellRecord): boolean => !matched.has(row))
      .map(
        (row: IAutoMovieCaptureCellRecord): IRowPair => ({
          earlier: row,
          current: null,
          cause: causes.get(row),
        }),
      ),
  ];
}

/*
 * Whether two rows pair, and in which mode, before any pixel is read.
 */
function decide(
  round: string,
  old: IAutoMovieCaptureCellRecord | null,
  now: IAutoMovieCaptureCellRecord | null,
  cause: string | undefined,
): IAutoMovieCaptureCellComparison {
  function unmatched(cause: string): IAutoMovieCaptureCellComparison {
    return {
      state: "unmatched",
      current: now?.name ?? null,
      earlier: old?.name ?? null,
      cause,
    };
  }
  if (cause !== undefined) return unmatched(cause);
  if (old === null) return unmatched(`round ${round} has no such cell`);
  if (now === null) return unmatched("this capture has no such cell");
  if (!old.success)
    return unmatched(`round ${round} did not draw it: ${old.cause}`);
  if (!now.success)
    return unmatched(`this capture did not draw it: ${now.cause}`);
  if (
    old.camera !== null &&
    now.camera !== null &&
    !sameResolvedCamera(old.camera, now.camera)
  )
    return unmatched(
      `the resolved cameras differ: ${old.camera} in round ${round} against ${now.camera}`,
    );
  return old.backend !== null && old.backend === now.backend
    ? {
        state: "paired",
        mode: "difference",
        current: now.name,
        earlier: old.name,
        changed: 0,
        ratio: 0,
        maximum: 0,
        bounds: null,
        difference: null,
      }
    : {
        state: "paired",
        mode: "side-by-side",
        current: now.name,
        earlier: old.name,
      };
}

function sameResolvedCamera(earlier: string, current: string): boolean {
  if (earlier === current) return true;
  const settings: string | null = inspectionCameraSettings(earlier);
  return settings !== null && settings === inspectionCameraSettings(current);
}

/*
 * The settings that decide a recorded camera's picture, without the view text
 * that named it, or null when the text is not a recorded camera.
 */
function inspectionCameraSettings(text: string): string | null {
  const decoded: IAutoMovieResult<IAutoMovieInspectionCamera> =
    AutoMovieRenderInspectionCamera.decodeRecorded(text);
  if (!decoded.success) return null;
  const {
    projection,
    position,
    target,
    up,
    fovDeg,
    metresPerPixel,
    near,
    far,
    projectionIdentity,
  }: IAutoMovieInspectionCamera = decoded.value;
  return JSON.stringify([
    projection,
    [position.x, position.y, position.z],
    [target.x, target.y, target.z],
    [up.x, up.y, up.z],
    fovDeg,
    metresPerPixel,
    near,
    far,
    AutoMovieRenderInspectionCamera.projectionKey(projectionIdentity),
  ]);
}

interface IGroupRows {
  earlier: readonly IAutoMovieCaptureCellRecord[];
  current: readonly IAutoMovieCaptureCellRecord[];
}

type Fields = Readonly<Record<string, unknown>>;

type AdmissionSide = NonNullable<IAutoMovieRetainedWorldRootComparison.ISided["side"]>;

type IAdmission =
  | IAdmitted
  | IAutoMovieRetainedWorldRootComparisonMissing
  | IAutoMovieRetainedWorldRootComparisonStale
  | IAutoMovieRetainedWorldRootComparisonUnsupported
  | IAutoMovieRetainedWorldRootComparisonIncomparable;

type IDrawnRow = IAutoMovieCaptureCellRecord &
  IAutoMovieCaptureCellRecord.IDrawn;

interface IAdmitted {
  readonly success: true;
  readonly fps: number;
  readonly witness: IAutoMovieRetainedWorldRootComparison.IWitness;
  readonly projection: string | null;
}

interface ISample {
  readonly detail: IAutoMovieInspectionTrail.ISample;
  readonly root: IAutoMovieVector3;
}

async function admitSide(
  input: IAutoMovieRetainedWorldRootComparison.IInput,
  side: AdmissionSide,
  occurrence: IAutoMovieRetainedWorldRootComparison.IOccurrence | undefined,
): Promise<IAdmission> {
  if (input.record === null)
    return { success: false, type: "missing", side, reason: "record" };
  if (input.manifest === null)
    return { success: false, type: "missing", side, reason: "manifest" };
  if (sha256(input.manifest) !== input.manifestSha256)
    return { success: false, type: "stale", side, reason: "manifest" };

  const manifest: Fields | null = readObject(input.manifest);
  if (manifest?.version !== 1 || !isDigest(manifest.recordSha256))
    return { success: false, type: "unsupported", side, reason: "manifest" };
  if (sha256(input.record) !== manifest.recordSha256)
    return { success: false, type: "stale", side, reason: "record" };

  const record: IAutoMovieRetainedWorldRootComparison.IAdmittedRecord | null =
    AutoMovieEngineCaptureRecord.worldRoot(readObject(input.record));
  if (record === null)
    return { success: false, type: "unsupported", side, reason: "record" };
  const source: IAutoMovieRetainedWorldRootComparison.ISource | undefined = record.source;
  if (source === undefined)
    return { success: false, type: "unsupported", side, reason: "source" };
  if (!sameSource(source, manifest.source))
    return { success: false, type: "stale", side, reason: "source" };

  // A metric uses one unambiguous still and one exact source-authorized root.
  const rows: readonly IAutoMovieCaptureCellRecord[] = record.rows.filter(
    (row: IAutoMovieCaptureCellRecord): boolean =>
      row.index === input.cellIndex,
  );
  if (rows.length === 0)
    return { success: false, type: "missing", side, reason: "cell" };
  if (rows.length !== 1 || !rows[0]!.success)
    return { success: false, type: "incomparable", side, reason: "cell" };
  const row: IDrawnRow = rows[0]!;
  const frame: number | null = row.time.frame;
  const seconds: number = row.time.seconds;
  const cue: IAutoMovieRetainedWorldRootComparison.ICue | undefined =
    occurrence === undefined ? undefined : record.cue;
  if (occurrence !== undefined) {
    if (cue === undefined)
      return { success: false, type: "unsupported", side, reason: "cue" };
    if (
      cue.id !== occurrence.id ||
      cue.shot !== occurrence.shot ||
      cue.entry !== occurrence.entry ||
      cue.actor !== source.entity ||
      cue.globalTime !== seconds
    )
      return { success: false, type: "incomparable", side, reason: "cue" };
  } else if (frame === null)
    return { success: false, type: "incomparable", side, reason: "clock" };
  if (
    frame !== null &&
    (seconds >= record.durationSeconds || seconds !== frame / record.fps)
  )
    return { success: false, type: "incomparable", side, reason: "clock" };

  const found: readonly ISample[] = samplesAt(
    row.motionTrails ?? [],
    source.rootPath,
    seconds,
  );
  if (found.length === 0)
    return { success: false, type: "missing", side, reason: "sample" };
  if (found.length !== 1)
    return { success: false, type: "incomparable", side, reason: "sample" };
  const sample: ISample = found[0]!;
  const time: IAutoMovieInspectionDiagnostics.ITime = sample.detail.time;
  if (time.outputFrame !== (frame ?? undefined))
    return { success: false, type: "incomparable", side, reason: "clock" };
  if (
    cue !== undefined &&
    (sample.detail.entry !== cue.entry ||
      time.shot?.path !== cue.shot ||
      time.shot.time !== cue.shotTime)
  )
    return { success: false, type: "incomparable", side, reason: "cue" };

  // Producer snapshots bind the record to the source it actually measured.
  const inputs: readonly IAutoMovieRetainedWorldRootComparison.IInputFile[] | null = readInputs(
    manifest.inputs,
  );
  if (inputs === null)
    return { success: false, type: "unsupported", side, reason: "source" };
  if (
    inputs.some(
      (file: IAutoMovieRetainedWorldRootComparison.IInputFile): boolean =>
        file.beforeSha256 !== file.afterSha256,
    ) ||
    hashValue(
      inputs.map((file: IAutoMovieRetainedWorldRootComparison.IInputFile): readonly [string, string] => [
        file.file,
        file.beforeSha256,
      ]),
    ) !== source.manifestSha256
  )
    return { success: false, type: "stale", side, reason: "source" };
  for (const file of inputs) {
    const bytes: Uint8Array | null = await input.readSource(file.file);
    if (bytes === null)
      return { success: false, type: "missing", side, reason: "source" };
    if (sha256(bytes) !== file.beforeSha256)
      return { success: false, type: "stale", side, reason: "source" };
  }

  const fileSha256: string | undefined = row.fileSha256;
  if (!isDigest(fileSha256) || !record.files.includes(row.file))
    return { success: false, type: "unsupported", side, reason: "record" };
  const still: Uint8Array | null = await input.readStill(row.file);
  if (still === null)
    return { success: false, type: "missing", side, reason: "still" };
  if (sha256(still) !== fileSha256)
    return { success: false, type: "stale", side, reason: "still" };

  const witness: IAutoMovieRetainedWorldRootComparison.IWitness = {
    subject: record.subject,
    cellIndex: row.index,
    source,
    recordSha256: manifest.recordSha256,
    file: row.file,
    fileSha256,
    time: row.time,
    sampleTime: time,
    ...(cue === undefined ? {} : { cue }),
    root: sample.root,
    sampleSha256: hashValue([
      manifest.recordSha256,
      source.manifestSha256,
      source.role,
      source.entity,
      source.rootPath,
      source.worldFrameSha256,
      row.index,
      row.file,
      fileSha256,
      seconds,
      frame,
      sample.detail.entry,
      time.shot?.path ?? null,
      time.shot?.time ?? null,
      cue?.id ?? null,
      cue?.source ?? null,
      cue?.kind ?? null,
      sample.root.x,
      sample.root.y,
      sample.root.z,
    ]),
  };
  return {
    success: true,
    fps: record.fps,
    witness,
    projection: AutoMovieRenderInspectionCamera.recordedProjectionKey(
      row.camera,
    ),
  };
}

function samplesAt(
  trails: readonly IAutoMovieInspectionTrail[],
  path: string,
  seconds: number,
): readonly ISample[] {
  const matches: ISample[] = [];
  for (const trail of trails) {
    if (trail.path !== path || trail.motion === undefined) continue;
    for (const [index, detail] of trail.motion.samples.entries()) {
      if (detail.time.filmTime !== seconds) continue;
      const at: number = index * 3;
      matches.push({
        detail,
        root: {
          x: trail.positions[at]!,
          y: trail.positions[at + 1]!,
          z: trail.positions[at + 2]!,
        },
      });
      if (matches.length > 1) return matches;
    }
  }
  return matches;
}

function readInputs(value: unknown): readonly IAutoMovieRetainedWorldRootComparison.IInputFile[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAXIMUM_INPUT_FILES
  )
    return null;
  const inputs: IAutoMovieRetainedWorldRootComparison.IInputFile[] = [];
  const names: Set<string> = new Set();
  for (const item of value) {
    const fields: Fields | undefined = objectFields(item);
    if (
      fields === undefined ||
      typeof fields.file !== "string" ||
      !fields.file.split("/").every(AutoMovieEngineCaptureRecord.isFileName) ||
      !isDigest(fields.beforeSha256) ||
      !isDigest(fields.afterSha256) ||
      names.has(fields.file.toLowerCase())
    )
      return null;
    names.add(fields.file.toLowerCase());
    inputs.push({
      file: fields.file,
      beforeSha256: fields.beforeSha256,
      afterSha256: fields.afterSha256,
    });
  }
  return inputs;
}

function sameSource(recorded: IAutoMovieRetainedWorldRootComparison.ISource, sealed: unknown): boolean {
  const source: Fields | undefined = objectFields(sealed);
  return (
    source !== undefined &&
    source.role === recorded.role &&
    source.entity === recorded.entity &&
    source.rootPath === recorded.rootPath &&
    source.worldFrameSha256 === recorded.worldFrameSha256 &&
    source.manifestSha256 === recorded.manifestSha256
  );
}

/* The fraction of a declared interval an output second lies at. */
function phaseOf(interval: IAutoMovieRetainedWorldRootComparison.IPhaseInterval, seconds: number): number {
  return (seconds - interval.from) / (interval.to - interval.from);
}

/*
 * A JSON object read from UTF-8 bytes, or null when the bytes are not UTF-8,
 * not JSON or not an object. Only those decode failures, the strict decoder's
 * `TypeError` and the parser's `SyntaxError`, are taken as null.
 */
function readObject(bytes: Uint8Array): Fields | null {
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) return null;
    throw error;
  }
  return objectFields(value) ?? null;
}

function objectFields(value: unknown): Fields | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Fields)
    : undefined;
}

function isDigest(value: unknown): value is string {
  return typeof value === "string" && SHA256.test(value);
}

function hashValue(value: unknown): string {
  return sha256(new TextEncoder().encode(JSON.stringify(value)));
}

function sha256(bytes: Uint8Array): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(bytes).slice(
    "sha256:".length,
  );
}

/*
 * Throw the refusal of a value: the key, the text and what is accepted.
 */
function refuse(key: string, text: string, accepted: string): never {
  throw new Error(`Capture ${key} "${text}" is not ${accepted}`);
}

/*
 * The trimmed non-empty items of a comma-separated text.
 */
function items(text: string): string[] {
  return text
    .split(",")
    .map((item: string): string => item.trim())
    .filter((item: string): boolean => item !== "");
}

/*
 * The items of a key's text, refusing one given twice.
 */
function distinct(key: string, text: string, values: string[]): string[] {
  const seen: Set<string> = new Set();
  for (const value of values) {
    if (seen.has(value))
      throw new Error(`Capture ${key} "${text}" names "${value}" twice`);
    seen.add(value);
  }
  return values;
}

/*
 * A shade, read by the inspection core so the shade list has one owner.
 */
function shadeOf(text: string): AutoMovieInspectionShade {
  try {
    return AutoMovieRenderInspectionRequest.parseRequest(
      (key: string): string | undefined => key === "shade" ? text : undefined,
    ).shade;
  } catch (error) {
    throw new Error(
      `Capture passes "${text}" is not a shade: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

/*
 * The number a text spells in `grammar`, or null when it spells none.
 */
function spelled(text: string, grammar: RegExp): number | null {
  const trimmed: string = text.trim();
  return grammar.test(trimmed) ? Number(trimmed) : null;
}

/*
 * A number in `[minimum, maximum]`, or null when the key is absent.
 */
function bounded(
  key: string,
  text: string | null,
  minimum: number,
  maximum: number,
): number | null {
  if (text === null) return null;
  const value: number | null = spelled(text, DECIMAL);
  if (value === null || value < minimum || value > maximum)
    refuse(
      key,
      text,
      maximum === Infinity
        ? `a number of at least ${minimum}`
        : `a number from ${minimum} to ${maximum}`,
    );
  return value;
}

/*
 * A whole number of at least `minimum`, or null when the key is absent.
 */
function whole(
  key: string,
  text: string | null,
  minimum: number,
): number | null {
  if (text === null) return null;
  const value: number | null = spelled(text, WHOLE);
  if (value === null || value < minimum)
    refuse(key, text, `a whole number of at least ${minimum}`);
  return value;
}

/*
 * Seconds separated by commas, each zero or more; at least one when `required`.
 */
function parseCapturePlanRequestSeconds(key: string, text: string, required: boolean): number[] {
  const values: number[] = items(text).map((item: string): number => {
    const value: number | null = spelled(item, DECIMAL);
    if (value === null || value < 0)
      refuse(key, text, "seconds of zero or more separated by commas");
    return value;
  });
  if (required && values.length === 0)
    refuse(key, text, "one or more seconds separated by commas");
  return values;
}

/*
 * An even sampling from `from`, `to` and `rate`.
 */
function even(read: (key: string) => string | null): IAutoMovieCaptureSampling {
  const from: number = bounded("from", read("from"), 0, Infinity) ?? 0;
  const to: number | null = bounded("to", read("to"), 0, Infinity);
  if (to !== null && to <= from)
    refuse("to", read("to")!, `a second after from (${from})`);
  const rate: number | null = bounded("rate", read("rate"), 0, Infinity);
  if (rate !== null && rate <= 0)
    refuse("rate", read("rate")!, "a positive number of stills per second");
  return { kind: "even", from, to, rate: rate ?? RATE };
}

/*
 * A round name, or null when the key is absent.
 */
function roundName(key: string, text: string | null): string | null {
  if (text === null) return null;
  if (!ROUND.test(text))
    refuse(
      key,
      text,
      "a name of letters, digits, dots, underscores and hyphens",
    );
  return text;
}

/*
 * A subject name, or null when the key is absent.
 */
function parseCapturePlanRequestSubject(text: string | null): string | null {
  if (text === null) return null;
  if (text.trim() === "") refuse("subject", text, "a subject name");
  return text;
}

/*
 * Each unit the sweep pattern matches, alone and with its neighbours.
 */
function planCaptureSweep(
  request: IAutoMovieCapturePlanRequest,
  subject: IAutoMovieCaptureSubject,
): IAutoMovieCaptureSelection[] {
  const units: ReturnType<typeof expandInspectionSweep> = expandInspectionSweep(
    {
      objects: subject.drawables,
      pattern: request.sweep!,
      margin: request.margin,
    },
  );

  // A unit with no neighbour draws once, since its neighbour cell would equal its alone cell.
  return units.flatMap(
    (
      unit: ReturnType<typeof expandInspectionSweep>[number],
    ): IAutoMovieCaptureSelection[] => {
      const self: string[] = unit.unit === "" ? ["**"] : [...unit.alone];
      return [
        { kind: "alone", unit: unit.unit, parts: self },
        ...(unit.neighbours.length === 0
          ? []
          : [
              {
                kind: "neighbours",
                unit: unit.unit,
                parts: [...self, ...unit.neighbours],
              } satisfies IAutoMovieCaptureSelection,
            ]),
      ];
    },
  );
}

/*
 * One completed stage of a build-up, with the colours its present parts take
 * and the legend that names them.
 */
interface IStaged {
  state: IAutoMovieBuildupState;
  hide: string[];
  color: IAutoMovieInspectionColorAssignment[];

  /*
   * The stage labels and colour names, ready for a coloured cell's caption.
   */
  legend: string;
}

/*
 * Every stage of the subject's build-up as the engine resolves it.
 *
 * A part pattern must match a drawable by its path or by one of its identity
 * paths, because a staged part the scene does not draw is the "missing part"
 * this capture exists to catch, and catching it here refuses before any cell
 * is drawn instead of failing every cell. A stage colour is the palette entry
 * at the index of the stage the part enters at; the palette is never cycled,
 * since two stages sharing a colour would make a part landing in the wrong one
 * of them invisible, so `color` refuses a build-up with more stages than the
 * palette has colours.
 *
 * The legend runs from the first stage to the cell's own: every part standing
 * at a stage entered at or before it, so no later stage's colour can appear in
 * its picture, and the caption stays as short as the picture allows.
 */
function planCaptureStage(
  stages: AutoMovieCaptureStages,
  subject: IAutoMovieCaptureSubject,
  inspection: IAutoMovieInspectionRequest,
  drawColors: boolean,
): IStaged[] {
  const buildup: IAutoMovieBuildup | undefined = subject.buildup;
  if (buildup === undefined)
    throw new Error(
      `Capture stages=${stages} needs a build-up, and subject ${subject.name} declares none`,
    );
  if (buildup.stages.length === 0)
    throw new Error(`Subject ${subject.name}'s build-up declares no stage`);
  const palette: readonly AutoMovieRenderInspectionPalette.IStageColor[] =
    AutoMovieRenderInspectionPalette.stage;
  if (stages === "color" && buildup.stages.length > palette.length)
    throw new Error(
      `Subject ${subject.name}'s build-up has ${buildup.stages.length} stages, but stages=color has ${palette.length} distinct stage colours; group stages or use stages=plain`,
    );
  const missing: string[] = buildup.parts
    .map((part: IAutoMovieBuildup.IPart): string => part.pattern)
    .filter(
      (pattern: string): boolean =>
        !subject.drawables.some(
          (drawable: IAutoMovieInspectionDrawable): boolean =>
            matchInspectionPath(drawable.path, pattern) ||
            (drawable.identities ?? []).some((identity: string): boolean =>
              matchInspectionPath(identity, pattern),
            ),
        ),
    );
  if (missing.length !== 0)
    throw new Error(
      `Build-up parts of subject ${subject.name} match no drawn object: ${missing.join(", ")}`,
    );
  const positions: Map<string, number> = new Map(
    buildup.stages.map(
      (entry: IAutoMovieBuildup.IStage, index: number): [string, number] => [
        entry.id,
        index,
      ],
    ),
  );
  return buildup.stages.map((entry: IAutoMovieBuildup.IStage): IStaged => {
    const state: IAutoMovieBuildupState = AutoMovieEngineBuildup.resolve(
      buildup,
      entry.id,
    );
    const hide: string[] = [
      ...inspection.hide,
      ...state.absent.map((part: IAutoMovieBuildup.IPart): string => part.pattern),
    ];
    if (stages === "plain" || !drawColors)
      return { state, hide, color: inspection.color, legend: "" };
    return {
      state,
      hide,
      color: [
        ...state.present
          .filter(
            (part: IAutoMovieBuildup.IPart): boolean => part.enters !== null,
          )
          .map(
            (
              part: IAutoMovieBuildup.IPart,
            ): IAutoMovieInspectionColorAssignment => ({
              pattern: part.pattern,
              color: palette[positions.get(part.enters!)!]!.color,
            }),
          ),
        ...inspection.color,
      ],
      legend: buildup.stages
        .slice(0, state.index + 1)
        .map(
          (completed: IAutoMovieBuildup.IStage, index: number): string =>
            `${completed.label} ${palette[index]!.name}`,
        )
        .join(" / "),
    };
  });
}

/*
 * Whether a pass draws `color` assignments: only the beauty and clay shades
 * do, because every other shade encodes a quantity in colour and the
 * inspection refuses a colour assignment there.
 */
function colors(pass: AutoMovieInspectionShade): boolean {
  return pass === "beauty" || pass === "clay";
}

/*
 * The plan's inspection with a cell's pass, selection and stage.
 *
 * A stage hides its absent parts after the request's own hides, and its stage
 * colours come before the request's own colours, so an explicit assignment
 * still wins where both match. A pass that draws no colour assignment takes no
 * stage colour, so `stages=color` over a `faces` or `normal` pass hides as
 * `plain` does instead of failing every such cell.
 */
function inspect(
  inspection: IAutoMovieInspectionRequest,
  pass: AutoMovieInspectionShade,
  selection: IAutoMovieCaptureSelection,
  staged: IStaged | null,
): IAutoMovieInspectionRequest {
  return {
    ...inspection,
    shade: pass,
    parts: [...selection.parts],
    ...(staged === null
      ? {}
      : {
          hide: staged.hide.slice(),
          color: colors(pass) ? staged.color.slice() : inspection.color,
        }),
  };
}

/*
 * A view text as a file-name part: runs of other characters than letters,
 * digits, `_` and `-` become `_`.
 */
function slug(text: string): string {
  return text.replace(/[^A-Za-z0-9_-]+/gu, "_");
}

/*
 * What a sheet cell says: frame and second, the named instant's label, then
 * whatever varies in the plan.
 */
function planCaptureCaption(
  request: IAutoMovieCapturePlanRequest,
  selections: number,
  time: IAutoMovieCaptureTime,
  label: string | null,
  view: string,
  pass: AutoMovieInspectionShade,
  selection: IAutoMovieCaptureSelection,
  staged: IStaged | null,
): string {
  return [
    ...(time.frame === null ? [] : [`f${time.frame}`]),
    `${time.seconds.toFixed(3)}s`,
    ...(label === null ? [] : [label]),
    ...(request.views.length > 1 ? [view] : []),
    ...(request.passes.length > 1 ? [pass] : []),
    ...(selections > 1
      ? [
          selection.kind === "whole"
            ? "whole"
            : `${selection.kind} ${selection.unit}`,
        ]
      : []),
    ...(staged === null ? [] : [`stage ${staged.state.stage.label}`]),
    ...(staged === null || staged.legend === "" || !colors(pass)
      ? []
      : ["-", staged.legend]),
  ].join(" ");
}

/*
 * Write the sheet when this cell filled it or was the plan's last, and hand
 * back the sheet still being filled.
 */
async function full(
  sheet: AutoMovieRenderRasterSheet,
  cell: IAutoMovieCaptureCell,
  folder: IAutoMovieCaptureFolder,
  sheets: string[],
  names: readonly string[],
  plan: IAutoMovieCapturePlan,
): Promise<AutoMovieRenderRasterSheet | null> {
  const last: boolean = cell.index === plan.cells.length - 1;
  if ((cell.index + 1) % plan.layout.perSheet !== 0 && !last) return sheet;
  const name: string = names[sheets.length]!;
  await folder.write(
    name,
    await AutoMovieRenderPicture.encodeRasterPng(sheet.finish()),
  );
  sheets.push(name);
  return null;
}

interface IRunVideoCaptureCut {
  seconds: number;
  score: number;
}
