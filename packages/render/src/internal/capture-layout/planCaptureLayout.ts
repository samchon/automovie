import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureLayoutProps,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseCaptureAdmission } from "../capture-host/refuseCaptureAdmission";
import { countRasterSheetLines } from "../raster-processing/countRasterSheetLines";
import { measureRasterSheetCaption } from "../raster-processing/measureRasterSheetCaption";
import { readRasterSheetScale } from "../raster-processing/readRasterSheetScale";
import type { ICaptureLayoutGrid } from "./ICaptureLayoutGrid";
import type { ICaptureLayoutStrip } from "./ICaptureLayoutStrip";

/**
 * Lay out a capture's cells on contact sheets for a stated reader: every
 * sheet's longest edge within `budget.longest`, its area within
 * `budget.pixels`, every cell's shorter edge at least `budget.smallest`, and
 * the cells as large as those bounds allow.
 * Each cell's caption strip is reserved under it and counted against the
 * longest edge and the area, never taken from the cell: it holds as many lines as the
 * longest of `captions` wraps to at the cell's width, by
 * {@link countRasterSheetLines}, at the height
 * {@link measureRasterSheetCaption} gives, so every caption keeps every word
 * that identifies its cell.
 *
 * A cell keeps the still's proportions as pixel rounding permits, so a portrait
 * still gives upright cells. The smallest cell decides how many cells
 * one sheet can hold; when the cells do not fit one sheet they are spread
 * evenly over as few sheets as hold them. Cells come in groups of `group`, such
 * as the views and passes of one instant: when a group fits a row, a sheet
 * holds whole groups and its column count is a multiple of the group, so each
 * row starts a new group and no group is split between sheets. Among the grids
 * that hold a sheet's cells, the one giving the largest cell wins, ties going
 * to the grid with fewer empty cells, then to the one with fewer rows. A still
 * so elongated that one smallest cell exceeds the longest edge is shrunk to fit
 * it. Empty slots in a partial last row count toward the sheet's area.
 *
 * Report a raster, count or group that is not a positive whole number,
 * or a reader budget that cannot fit the planned cells.
 *
 * ```ts
 * planCaptureLayout({
 *   width: 1280,
 *   height: 720,
 *   count: 50,
 *   group: 1,
 *   budget: { longest: 1568, pixels: 1176000, smallest: 200, reduction: "area" },
 *   captions: ["f30 1.000s"],
 * });
 * // 366 x 206 cells with an 18 px caption, 2 columns by 7 rows, 13 per sheet on 4 sheets
 * ```
 */
export function planCaptureLayout(
  props: IAutoMovieCaptureLayoutProps,
): IAutoMovieResult<IAutoMovieCaptureLayout, IAutoMovieCaptureAdmissionError, null> {
  const { width, height, count, budget } = props;
  for (const [key, value] of Object.entries({
    width,
    height,
    count,
    group: props.group,
  }))
    if (!Number.isSafeInteger(value) || value <= 0)
      return refuseCaptureAdmission(
        "layout", key, value, "A positive whole number.",
        `A capture layout's ${key} ${value} is not a positive whole number`,
        "Supply a positive raster and a nonempty capture plan.",
      );
  for (const [key, value] of Object.entries({
    longest: budget.longest,
    pixels: budget.pixels,
    smallest: budget.smallest,
  }))
    if (!Number.isSafeInteger(value) || value <= 0)
      return refuseCaptureAdmission(
        "layout", `request.budget.${key}`, value, "A positive whole number.",
        `A capture layout's ${key} budget ${value} is not a positive whole number`,
        "Supply a positive reader budget.",
      );

  // Every length is a whole number of pixels, and a quotient of two whole
  // numbers below 2^53 rounds to a whole number only when it is one, so each
  // length is multiplied first and divided once.
  // The smallest cell the reader can read, never larger than the still.
  const short: number = Math.min(width, height);
  const leastHeight: number =
    budget.smallest >= short
      ? height
      : Math.ceil((height * budget.smallest) / short);
  const leastWidth: number = cellWidth(leastHeight);
  const columnsMost: number = Math.max(
    1,
    Math.floor(budget.longest / leastWidth),
  );

  // The caption strip under a cell: as many lines as the longest caption wraps to at the cell's width.
  function strip(cell: number, width: number): ICaptureLayoutStrip {
    const lines: number = countRasterSheetLines(
      props.captions,
      width,
      cell,
      props.labelFont,
    );
    return {
      lines,
      height: measureRasterSheetCaption(cell, lines, props.labelFont),
    };
  }
  const leastRow: number = leastHeight + strip(leastHeight, leastWidth).height;
  const rowsMost: number = Math.max(1, Math.floor(budget.longest / leastRow));

  // The area limit counts the caption under each cell.
  const cellsMost: number = Math.max(
    1,
    Math.floor(budget.pixels / (leastWidth * leastRow)),
  );
  // A cell's width at a cell height, as the layout returns it.
  function cellWidth(cell: number): number {
    return Math.max(1, Math.floor((width * cell) / height));
  }

  // Spread whole groups evenly over the fewest sheets that hold them; a group wider than a row is not kept whole.
  const rowCapacity: number = Math.min(columnsMost, cellsMost);
  const group: number = props.group <= rowCapacity ? props.group : 1;
  const groups: number = Math.ceil(count / group);
  // createRasterSheet allocates the entire last row. For each row width,
  // count only complete rows that fit both the height and the area.
  const groupsAcross: number = Math.min(
    groups,
    Math.floor(rowCapacity / group),
  );
  let groupsMost: number = 1;
  for (let across: number = 1; across <= groupsAcross; ++across) {
    const rows: number = Math.min(
      rowsMost,
      Math.floor(cellsMost / (across * group)),
    );
    groupsMost = Math.max(groupsMost, across * rows);
    if (groupsMost >= groups) break;
  }
  const sheets: number = Math.ceil(groups / groupsMost);
  const perSheet: number = Math.min(count, Math.ceil(groups / sheets) * group);

  // The grid with the largest cell among column counts that are multiples of the group.
  let best: ICaptureLayoutGrid | null = null;
  const widest: number = Math.min(
    Math.ceil(perSheet / group) * group,
    groupsAcross * group,
  );
  for (let columns: number = group; columns <= widest; columns += group) {
    const rows: number = Math.ceil(perSheet / columns);
    if (rows > rowsMost) continue;

    // cellWidth rounds down. A raster fits while its unrounded width stays
    // below the next whole pixel.
    const columnWidth: number = Math.floor(budget.longest / columns);
    const rowHeight: number = Math.floor(budget.longest / rows);
    let cell: number = Math.max(
      1,
      Math.min(
        height,
        rowHeight,
        Math.ceil(((columnWidth + 1) * height) / width) - 1,
      ),
    );
    // Width still needs its own bound when rounding the short side to 1 px.
    let rasterWidth: number = Math.min(cellWidth(cell), columnWidth);
    let caption: ICaptureLayoutStrip = strip(cell, rasterWidth);
    let font: number = readRasterSheetScale(cell, props.labelFont);
    const exceedsAt = (c: number, rw: number, ch: number): boolean =>
      c + ch > rowHeight ||
      columns * rw * rows * (c + ch) > budget.pixels;
    while (rasterWidth > 0 && exceedsAt(cell, rasterWidth, caption.height)) {
      if (cell > 1) {
        // Within a constant font-scale band [bandLow, cell], caption height is
        // non-decreasing as cell narrows, so binary-search or skip the whole band.
        const scaleStep: number = Math.max(1, Math.round(cell / 90));
        const bandLow: number = scaleStep <= 1 ? 1 : scaleStep * 90 - 45;
        const lowWidth: number = Math.min(cellWidth(bandLow), columnWidth);
        if (exceedsAt(bandLow, lowWidth, caption.height)) {
          if (bandLow > 1) {
            cell = bandLow - 1;
            rasterWidth = Math.min(cellWidth(cell), columnWidth);
            font = readRasterSheetScale(cell, props.labelFont);
            caption = strip(cell, rasterWidth);
          } else {
            cell = 1;
            rasterWidth = lowWidth;
            const nextFont: number = readRasterSheetScale(cell, props.labelFont);
            if (nextFont !== font) {
              font = nextFont;
              caption = strip(cell, rasterWidth);
            }
          }
          continue;
        }
        // Largest c in [bandLow, cell - 1] that fits with the current caption height.
        let lo: number = bandLow;
        let hi: number = cell - 1;
        while (lo < hi) {
          const mid: number = (lo + hi + 1) >>> 1;
          const midW: number = Math.min(cellWidth(mid), columnWidth);
          if (exceedsAt(mid, midW, caption.height)) hi = mid - 1;
          else lo = mid;
        }
        cell = lo;
        rasterWidth = Math.min(cellWidth(cell), columnWidth);
        font = readRasterSheetScale(cell, props.labelFont);
        caption = strip(cell, rasterWidth);
      } else if (cell + caption.height > rowHeight) rasterWidth = 0;
      else {
        rasterWidth =
          Math.floor(budget.pixels / (columns * rows * (cell + caption.height)));
        if (rasterWidth !== 0) caption = strip(cell, rasterWidth);
      }
    }
    if (rasterWidth === 0) continue;
    const scale: number = cell / height;
    if (
      best === null ||
      scale > best.scale ||
      (scale === best.scale &&
        (columns * rows < best.columns * best.rows ||
          (columns * rows === best.columns * best.rows && rows < best.rows)))
    )
      best = { columns, rows, scale, cell, width: rasterWidth, strip: caption };
  }

  if (best === null)
    return refuseCaptureAdmission(
      "layout", "request.budget", budget, "Room for a cell and its caption within the edge and area budgets.",
      "The capture budget cannot contain the requested cells and captions",
      "Increase the reader's longest edge or pixel budget.",
    );
  return {
    success: true,
    value: {
      cell: { width: best.width, height: best.cell },
      caption: best.strip.height,
      lines: best.strip.lines,
      columns: best.columns,
      rows: best.rows,
      perSheet,
      sheets,
      reduction: budget.reduction,
    },
  };
}
