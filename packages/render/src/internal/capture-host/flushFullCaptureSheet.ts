import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureFolder,
  IAutoMovieCapturePlan,
} from "@automovie/interface";

import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { finishRasterSheet } from "../raster-processing/finishRasterSheet";
import type { IRasterSheet } from "../raster-processing/IRasterSheet";

/**
 * Write the sheet when this cell filled it or was the plan's last, and hand
 * back the sheet still being filled.
 */
export async function flushFullCaptureSheet(
  sheet: IRasterSheet,
  cell: IAutoMovieCaptureCell,
  folder: IAutoMovieCaptureFolder,
  sheets: string[],
  names: readonly string[],
  plan: IAutoMovieCapturePlan,
): Promise<IRasterSheet | null> {
  const last: boolean = cell.index === plan.cells.length - 1;
  if ((cell.index + 1) % plan.layout.perSheet !== 0 && !last) return sheet;
  const name: string = names[sheets.length]!;
  await folder.write(
    name,
    await encodeRasterPng(finishRasterSheet(sheet)),
  );
  sheets.push(name);
  return null;
}
