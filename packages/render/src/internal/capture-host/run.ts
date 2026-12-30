import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionTrail,
  IAutoMovieRasterImage,
  IAutoMovieResult,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import type { CaptureJournalDrawnRow } from "../capture-evidence/CaptureJournalDrawnRow";
import type { ICaptureJournal } from "../capture-evidence/ICaptureJournal";
import type { ICaptureJournalReuse } from "../capture-evidence/ICaptureJournalReuse";
import { openCaptureJournal } from "../capture-evidence/openCaptureJournal";
import { describeFrames } from "../capture-guides/describeFrames";
import { framePath } from "../capture-guides/framePath";
import { markCaptureCell } from "../capture-layout/markCaptureCell";
import { scaleCaptureLabels } from "../capture-layout/scaleCaptureLabels";
import { readSha256Hex } from "../delivery-verification/readSha256Hex";
import { reduceInspectionEpisodes } from "../diagnostic-overlays/reduceInspectionEpisodes";
import { DRAW_AHEAD_BYTES } from "../draw-session/DRAW_AHEAD_BYTES";
import type { IDrawAhead } from "../draw-session/IDrawAhead";
import type { IInstanceInspection } from "../draw-session/IInstanceInspection";
import { createDrawAhead } from "../draw-session/createDrawAhead";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import type { IRasterSheet } from "../raster-processing/IRasterSheet";
import { addRasterSheetFrame } from "../raster-processing/addRasterSheetFrame";
import { createRasterSheet } from "../raster-processing/createRasterSheet";
import { digestRasterBytes } from "../raster-processing/digestRasterBytes";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { hashRasterImage } from "../raster-processing/hashRasterImage";
import { stampRasterLabel } from "../raster-processing/stampRasterLabel";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import type { ICaptureCellRequest } from "./ICaptureCellRequest";
import { compareRounds } from "./compareRounds";
import { flushFullCaptureSheet } from "./flushFullCaptureSheet";
import { formatCapturePlanRequest } from "./formatCapturePlanRequest";

/**
 * Draw a planned capture through the host's draw function and write its
 * stills, contact sheets and record into its opened folder, so every rule of
 * a capture runs the same in a Node host, a page and a test.
 *
 * Cells are asked for in plan order, ahead of the one the run writes, as many
 * as `aheadBytes` holds and time gains from, so the host draws the next cells
 * while one is stamped, encoded and written, and the page places one while it
 * reads another back. Every
 * still, row, sheet and journal entry is still written in plan order, so the
 * folder is the one a run drawing a cell at a time leaves. A drawn still gets
 * its labels stamped at their anchors, at a scale that keeps a label's font
 * pixel at least one sheet pixel after the still is reduced into its cell, and
 * is written as `<cell name>.png` with its content hash, RGB except in a pass
 * that is transparent, whose straight alpha is kept as RGBA. A deeper file the
 * drawing carries becomes the still as it is, or `<cell name>.source.png` beside
 * a still that is a view of it for a normal screen. A cell whose draw
 * throws, or returns a picture that is not the subject's raster, is recorded
 * with the cause and stands on the sheet as a marked cell, and the run
 * continues. Sheets are written as `sheet-1.png` onwards as each fills.
 * Diagnostics supplied by the drawn cells are reduced in film time for the
 * record. A drawn cell can also retain its selected source-backed trail
 * samples with their own exact clocks. With a `compare` round,
 * `compareCaptureRounds` follows at `match` and diffs those findings against
 * the earlier record's. The record comes last.
 *
 * With `resume`, each drawn still gets a sealed `<cell>.resume.json` entry
 * naming the capture's identity. With `reuse` and a folder opened with
 * `resume`, a cell whose entry and still prove the same capture is not drawn:
 * each cell's entry is checked, in plan order, before its draw is asked for.
 * Any other cell is drawn. The entries are removed before the record, so a
 * resumed folder is byte-identical to an uninterrupted one.
 *
 * Files are touched in the order `AutoMovieRenderCaptureFolder` states: the
 * host opens the folder for the plan's round and compared round, which checks
 * both before anything is deleted; every still and sheet is claimed in a
 * `running` record before the first is written, the comparison's files are
 * claimed before it writes, and the `complete` record is written last. It
 * rejects a folder opened for another round, a failed journal check and a
 * storage failure, leaving a record that owns every file written so far. It
 * asks for no draw once it has failed, and the draws already asked for settle
 * before it rejects, so nothing draws after the failure is reported.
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
): Promise<IAutoMovieResult<IAutoMovieCaptureCompleteRecord, IAutoMovieCaptureAdmissionError>> {
  const { plan } = props;
  const { layout, subject, request } = plan;
  const { folder } = props;
  if (folder.round !== request.round || folder.compare !== request.compare)
    throw new Error(
      `The capture folder was opened for round ${folder.round ?? "none"} compared with ${folder.compare ?? "none"}, but the plan asks for ${request.round ?? "none"} compared with ${request.compare ?? "none"}`,
    );

  // Claim every still, sheet and journal entry before the first is written.
  const journal: ICaptureJournal | null =
    props.resume === undefined ? null : openCaptureJournal(props, props.resume);
  const sheetFiles: IAutoMovieRenderFrameSequence = describeFrames({
    prefix: "sheet-",
    first: 1,
    count: layout.sheets,
  });
  const sheetNames: string[] = Array.from(
    { length: layout.sheets },
    (_: unknown, index: number): string => framePath(sheetFiles, index),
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

  // A pass that is transparent by itself keeps its straight alpha as a matte.
  const mattes: ReadonlySet<string> = new Set<string>(
    (subject.passes ?? describeRenderPasses())
      .filter(
        ({ transparent }: IAutoMovieInspectionPass): boolean =>
          transparent === true,
      )
      .map(({ id }: IAutoMovieInspectionPass): string => id),
  );

  // Each cell's journal check and draw request follow the previous cell's
  // request, so reuse and draws keep plan order while the draws overlap. A
  // failed journal check fails every later request, which the run reports
  // when it reaches the cell.
  let previous: Promise<unknown> = Promise.resolve();
  let failed: boolean = false;
  function ask(cell: IAutoMovieCaptureCell): Promise<ICaptureCellRequest> {
    const asked: Promise<ICaptureCellRequest> = previous.then(
      async (): Promise<ICaptureCellRequest> => {
        const reused: ICaptureJournalReuse | null = failed
          ? null
          : ((await journal?.reuse(cell)) ?? null);
        if (reused !== null) return { type: "reused", reused };
        if (failed)
          throw new Error(`The capture failed before cell ${cell.name}`);
        // Asked before this request resolves, so before the next cell's.
        const drawing: Promise<IAutoMovieCaptureDrawing> = (async (): Promise<
          IAutoMovieCaptureDrawing
        > => props.draw(cell))();
        // The run reads a refusal when it reaches the cell.
        void drawing.catch((): undefined => undefined);
        return { type: "drawn", drawing };
      },
    );
    void asked.catch((): undefined => undefined);
    previous = asked;
    return asked;
  }

  // Stamp, write and lay each cell in plan order, its draw asked for ahead.
  const rows: IAutoMovieCaptureCellRecord[] = [];
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const sheets: string[] = [];
  let sheet: IRasterSheet | null = null;
  const ahead: IDrawAhead = createDrawAhead(
    subject.width * subject.height * 4,
    props.aheadBytes ?? DRAW_AHEAD_BYTES,
    (): number => performance.now(),
  );
  const asking: Promise<ICaptureCellRequest>[] = [];
  let next: number = 0;
  function fill(): void {
    while (next < plan.cells.length && asking.length < ahead.depth)
      asking.push(ask(plan.cells[next++]!));
  }
  fill();
  try {
    for (const cell of plan.cells) {
      // This cell's request, then the ones beyond it, which the host draws
      // while this one is waited on and written.
      const asked: ICaptureCellRequest = await asking.shift()!;
      fill();
      const place: Pick<
        IAutoMovieCaptureCellRecord,
        "sheet" | "row" | "column"
      > = {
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
      sheet ??= createRasterSheet(
        layout.perSheet,
        layout.columns,
        layout.cell.width,
        layout.cell.height,
        layout.reduction,
        layout.lines,
        subject.labelFont,
      );

      // A proven still stands in for its draw. Writing its own bytes back
      // keeps the folder's write order, and so the record's file list, as an
      // uninterrupted run leaves it.
      if (asked.type === "reused") {
        const reused: ICaptureJournalReuse = asked.reused;
        await folder.write(reused.row.file, reused.bytes);
        if (reused.diagnostics !== undefined) packets.push(reused.diagnostics);
        rows.push(reused.row);
        addRasterSheetFrame(sheet, reused.picture, cell.caption);
        sheet = await flushFullCaptureSheet(
          sheet,
          cell,
          folder,
          sheets,
          sheetNames,
          plan,
        );
        continue;
      }

      let drawing: IAutoMovieCaptureDrawing & IInstanceInspection;
      let packet: IAutoMovieInspectionDiagnostics | undefined;
      let model: IAutoMovieInspectionDiagnostics.IModel | undefined;
      try {
        drawing = await asked.drawing;
        if (
          drawing.picture.width !== subject.width ||
          drawing.picture.height !== subject.height
        )
          throw new Error(
            `the draw returned ${drawing.picture.width}x${drawing.picture.height} pixels where the subject is ${subject.width}x${subject.height}`,
          );
        let { diagnostics } = drawing;
        // View-local inputs belong to the still. Keep them out of the repeated
        // sample audit and avoid serializing them twice in the resume journal.
        if (diagnostics?.model !== undefined) {
          const { model: observed, ...sample } = diagnostics;
          model = structuredClone(observed);
          diagnostics = sample;
        } else if (drawing.instanceInspection !== undefined && (
          diagnostics === undefined ||
            diagnostics.scope === drawing.instanceInspection.scope
        )) model = structuredClone(drawing.instanceInspection.model);
        if (diagnostics !== undefined) {
          const outputFrame: number | undefined =
            cell.time.frame ?? undefined;
          const { time } = diagnostics;
          if (
            time.filmTime !== cell.time.seconds ||
            (time.outputFrame !== undefined &&
              time.outputFrame !== outputFrame)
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
        addRasterSheetFrame(
          sheet,
          markCaptureCell(layout.cell),
          `${cell.caption} not drawn`,
        );
        sheet = await flushFullCaptureSheet(
          sheet,
          cell,
          folder,
          sheets,
          sheetNames,
          plan,
        );
        continue;
      }
      const picture: IAutoMovieRasterImage = drawing.picture;
      for (const label of drawing.labels)
        stampRasterLabel(picture, label.text, labelScale, label, subject.labelFont);
      // A deeper file is the still itself, or stays beside the view made of it.
      const file: string = `${cell.name}.png`;
      const { source } = drawing;
      const bytes: Uint8Array =
        source !== undefined &&
        source.curve === null &&
        drawing.labels.length === 0
          ? source.bytes
          : await encodeRasterPng(picture, { alpha: mattes.has(cell.pass) });
      await folder.write(file, bytes);
      let kept: IAutoMovieCaptureCellRecord.ISource | undefined;
      if (source !== undefined && source.curve !== null) {
        kept = {
          file: `${cell.name}.source.png`,
          fileSha256: readSha256Hex(digestRasterBytes(source.bytes)),
          curve: source.curve,
        };
        await folder.claim([kept.file]);
        await folder.write(kept.file, source.bytes);
      }
      const selects: ReturnType<typeof prepareInspectionPatterns> =
        prepareInspectionPatterns(cell.request.trail);
      const motionTrails: IAutoMovieInspectionTrail[] | undefined =
        cell.request.trail.length === 0
          ? undefined
          : drawing.motionTrails?.filter(
              (trail: IAutoMovieInspectionTrail): boolean =>
                trail.samples !== undefined && selects(trail.path),
            );
      const scope: string | undefined = packet?.scope ??
        drawing.instanceInspection?.scope;
      const row: CaptureJournalDrawnRow = {
        ...fixed,
        ...place,
        success: true,
        file,
        hash: hashRasterImage(picture),
        fileSha256: readSha256Hex(digestRasterBytes(bytes)),
        ...(kept === undefined ? {} : { source: kept }),
        backend: drawing.backend ?? null,
        camera: drawing.camera ?? null,
        repeat: drawing.repeat ?? null,
        resolved: drawing.resolved ?? null,
        ...(scope === undefined
          ? {}
          : { inspection: { scope, ...(model === undefined ? {} : { model }) } }),
        ...(motionTrails !== undefined && motionTrails.length !== 0
          ? { motionTrails }
          : {}),
        ...(drawing.droppedLabels === undefined
          ? {}
          : { droppedLabels: drawing.droppedLabels }),
        ...(drawing.undrawn === undefined ? {} : { undrawn: drawing.undrawn }),
        ...(drawing.picks === undefined ? {} : { picks: drawing.picks }),
      };
      rows.push(row);
      // The entry follows its still, so a kill between them leaves a still no
      // entry vouches for. An entry proves one file, so a cell with a second is
      // drawn again.
      if (kept === undefined) await journal?.record(cell, row, packet);
      addRasterSheetFrame(
        sheet,
        picture,
        kept === undefined ? cell.caption : `${cell.caption} SDR view`,
      );
      sheet = await flushFullCaptureSheet(
        sheet,
        cell,
        folder,
        sheets,
        sheetNames,
        plan,
      );
      ahead.finished();
    }
  } catch (error) {
    // No further draw is asked for, and the draws already asked for settle
    // first; their own refusals are not the cause.
    failed = true;
    await Promise.allSettled(
      asking.map((pending: Promise<ICaptureCellRequest>): Promise<unknown> =>
        pending.then(
          (settled: ICaptureCellRequest): Promise<unknown> | undefined =>
            settled.type === "drawn" ? settled.drawing : undefined,
        ),
      ),
    );
    throw error;
  }

  // The findings, which the comparison diffs, then the comparison, then the record.
  const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | undefined =
    packets.length === 0
      ? undefined
      : reduceInspectionEpisodes(
          packets.sort(
            (
              left: IAutoMovieInspectionDiagnostics,
              right: IAutoMovieInspectionDiagnostics,
            ): number => left.time.filmTime - right.time.filmTime,
          ),
        );
  const comparison: Awaited<ReturnType<typeof compareRounds>> | null =
    request.compare === null
      ? null
      : await compareRounds({
          folder,
          round: request.compare,
          revision: props.revision,
          rows,
          match: props.match,
          tolerance: request.tolerance,
          budget: request.budget,
          raster: { width: subject.width, height: subject.height },
          ...(subject.labelFont === undefined ? {} : { labelFont: subject.labelFont }),
          ...(diagnostics === undefined ? {} : { diagnostics }),
        });
  // A complete folder holds what an unjournaled capture writes, nothing more.
  await journal?.clear();
  const value: IAutoMovieCaptureCompleteRecord = await folder.close({
    ...(subject.scheduleFindings?.length && {
      scheduleFindings: structuredClone(subject.scheduleFindings),
    }),
    subject: {
      name: subject.name,
      durationSeconds: subject.durationSeconds,
      fps: subject.fps,
      width: subject.width,
      height: subject.height,
    },
    revision: props.revision,
    request: formatCapturePlanRequest(request),
    budget: request.budget,
    layout,
    times: plan.times,
    windows: plan.windows,
    ...(plan.playedCue === undefined ? {} : { playedCue: plan.playedCue }),
    rows,
    sheets,
    comparison: comparison?.value ?? null,
    ...(comparison !== null && !comparison.success ? { comparisonErrors: comparison.errors } : {}),
    video: props.video ?? null,
    section: props.section ?? null,
    ...(diagnostics === undefined ? {} : { diagnostics }),
  });
  return comparison === null
    ? { success: true, value }
    : { ...comparison, value };
}
