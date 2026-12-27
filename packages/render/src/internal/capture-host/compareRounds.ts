import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparison,
  IAutoMovieCaptureComparisonProps,
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureRecord,
  IAutoMovieRasterComparison,
  IAutoMovieRasterImage,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { diffCaptureFindings } from "../capture-evidence/diffCaptureFindings";
import { describeFrames } from "../capture-guides/describeFrames";
import { framePath } from "../capture-guides/framePath";
import { markCaptureCell } from "../capture-layout/markCaptureCell";
import { planCaptureLayout } from "../capture-layout/planCaptureLayout";
import type { IRasterSheet } from "../raster-processing/IRasterSheet";
import { addRasterSheetFrame } from "../raster-processing/addRasterSheetFrame";
import { compareRasters } from "../raster-processing/compareRasters";
import { createRasterSheet } from "../raster-processing/createRasterSheet";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { finishRasterSheet } from "../raster-processing/finishRasterSheet";
import { CAPTURE_AMBIGUOUS_CAUSE } from "./CAPTURE_AMBIGUOUS_CAUSE";
import type { ICaptureRowPair } from "./ICaptureRowPair";
import { compareCaptureInspection } from "./compareCaptureInspection";
import { decideCaptureComparison } from "./decideCaptureComparison";
import { decodeRoundPictures } from "./decodeRoundPictures";
import { pairCaptureRows } from "./pairCaptureRows";

/**
 * Compare the cells a capture just wrote against an earlier round's, write a
 * difference image for every changed pair, and lay every pair on comparison
 * sheets.
 *
 * Under `cell`, two cells pair when their selection, build-up stage, exact
 * clock, view and pass agree; when both state a resolved camera and the
 * cameras differ, the cells stay unmatched, because a view that fits itself to
 * its subject can resolve to another camera. Under `time`, cells pair by exact
 * second, clock role, pass, selection and stage. A unique pair may have
 * different views, as when an encoded file is compared with its drawn source.
 * Where a key repeats, only unique equal views pair. Surplus, incompatible or
 * ambiguous rows are reported as unmatched. A pair whose stills name the same
 * backend is measured by `compareRasters` at `tolerance`, and a changed pair
 * gets `diff-<name>.png`, the newer picture dimmed with every changed pixel in
 * magenta. A pair drawn by different or unstated backends is laid side by side
 * without a difference image. A cell either capture failed to draw, a cell
 * only one capture holds and a measured pair whose rasters differ are
 * unmatched, each with the cause.
 *
 * The findings of the two rounds are compared by diffCaptureFindings, from
 * the earlier record's diagnostics and this round's, which the caller reduces
 * first.
 *
 * Each entry takes three consecutive cells of the comparison sheets, the
 * earlier still, this capture's still and the difference image, with a marked
 * cell where a side or the difference is missing; rows and sheets hold whole
 * entries, laid out for `budget` and named `comparison-1.png` onwards.
 */
export async function compareRounds(
  props: IAutoMovieCaptureComparisonProps,
): Promise<IAutoMovieResult<IAutoMovieCaptureComparison, IAutoMovieCaptureAdmissionError, null>> {
  const { folder, match } = props;
  const earlier: IAutoMovieCaptureRecord.IComparison | null = folder.earlier;
  if (earlier === null)
    throw new Error(
      "A capture compares only with a folder opened against a round",
    );

  // Select counterparts without losing repeated or incompatible rows.
  const pairs: ICaptureRowPair[] = pairCaptureRows(
    props.round,
    match,
    earlier.rows,
    props.rows,
  );

  // Claim every file the comparison may write before writing any.
  const planned: ReturnType<typeof planCaptureLayout> = planCaptureLayout({
    width: props.raster.width,
    height: props.raster.height,
    count: Math.max(1, pairs.length * 3),
    group: 3,
    budget: props.budget,
    // Every caption a comparison row can carry: each side's name, and the longest third caption.
    captions: pairs.flatMap(
      ({ earlier: old, current: now }: ICaptureRowPair): string[] => [
        `${props.round} ${old?.name ?? "missing"}`,
        `now ${now?.name ?? "missing"}`,
        `changed ${props.raster.width * props.raster.height}`,
        "side by side",
      ],
    ),
    ...(props.labelFont === undefined ? {} : { labelFont: props.labelFont }),
  });
  if (!planned.success) return planned;
  const layout: IAutoMovieCaptureLayout = planned.value;
  const sheetFiles: IAutoMovieRenderFrameSequence = describeFrames({
    prefix: "comparison-",
    first: 1,
    count: layout.sheets,
  });
  const sheetNames: string[] = Array.from(
    { length: layout.sheets },
    (_: unknown, index: number): string => framePath(sheetFiles, index),
  );
  await folder.claim([
    ...props.rows.map(
      (row: IAutoMovieCaptureCellRecord): string => `diff-${row.name}.png`,
    ),
    ...sheetNames,
  ]);

  // Measure each pair and lay it on the sheets.
  const entries: IAutoMovieCaptureCellComparison[] = [];
  const cells: IAutoMovieCaptureComparison.ICell[] = [];
  const sheets: string[] = [];
  let sheet: IRasterSheet | null = null;
  let filled: number = 0;
  async function flush(): Promise<void> {
    if (sheet === null) return;
    const name: string = sheetNames[sheets.length]!;
    const picture: IAutoMovieRasterImage = finishRasterSheet(sheet);
    sheet = null;
    await folder.write(name, await encodeRasterPng(picture));
    sheets.push(name);
  }
  async function lay(
    picture: IAutoMovieRasterImage | null,
    caption: string,
  ): Promise<void> {
    sheet ??= createRasterSheet(
      layout.perSheet,
      layout.columns,
      layout.cell.width,
      layout.cell.height,
      layout.reduction,
      layout.lines,
      props.labelFont,
    );
    addRasterSheetFrame(
      sheet,
      picture ?? markCaptureCell(layout.cell),
      caption,
    );
    filled++;
    if (filled % layout.perSheet === 0) await flush();
  }
  for (const { earlier: old, current: now, cause } of pairs) {
    const entry: IAutoMovieCaptureCellComparison = decideCaptureComparison(
      props.round,
      old,
      now,
      cause,
    );
    const [oldPicture, nowPicture]: Awaited<ReturnType<typeof decodeRoundPictures>> =
      await decodeRoundPictures(
        old?.success === true ? await folder.read(old.file, true) : null,
        now?.success === true ? await folder.read(now.file) : null,
      );
    let difference: IAutoMovieRasterImage | null = null;
    let final: IAutoMovieCaptureCellComparison = entry;
    if (
      entry.state === "paired" &&
      entry.mode === "difference" &&
      oldPicture !== null &&
      nowPicture !== null &&
      // The entry already states that nothing changed.
      oldPicture !== nowPicture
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
        const measured: IAutoMovieRasterComparison = compareRasters(
          oldPicture,
          nowPicture,
          props.tolerance,
        );
        const file: string | null =
          measured.changed > 0 ? `diff-${entry.current}.png` : null;
        if (file !== null) {
          await folder.write(file, await encodeRasterPng(measured.image));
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
    cells.push(
      compareCaptureInspection(
        old,
        now,
        cause === CAPTURE_AMBIGUOUS_CAUSE,
        entry,
        final,
      ),
    );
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
  const value: IAutoMovieCaptureComparison = {
    round: props.round,
    inspection: {
      earlier: earlier.revision ?? null,
      current: props.revision ?? null,
      cells,
    },
    match,
    tolerance: props.tolerance,
    entries,
    sheets,
    findings: diffCaptureFindings({
      earlier: earlier.diagnostics,
      current: props.diagnostics,
    }),
  };
  return { ...planned, value };
}
