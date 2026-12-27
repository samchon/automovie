import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import { readFabric } from "./readFabric";

/** Share by which a stated shear may differ from the one that counts through rounding. */
const SAME: number = 1 / 1_048_576;

/** Tell where a sheet that is alike in all directions states a shear that no such matter has. */
export function checkFabrics(
  report: IFindingReport,
  sheet: IAutoMovieRigLooseSheet,
  body: number,
  loose: number,
): void {
  const { id, triangles } = sheet;
  const total: number = triangles.length / 3;
  const panels: readonly IAutoMovieRigLooseSheet.IPanel[] = sheet.panels ?? [];
  // Of the sheet itself only what lies in no run counts.
  let bare: number = 0;
  while (bare < total) {
    const panel = panels.find(
      ({ from, count }) => from <= bare && bare < from + count,
    );
    if (!panel) break;
    bare = Math.ceil(panel.from + panel.count);
  }
  for (const cell of [bare, ...panels.map(({ from }) => from)]) {
    if (cell >= total) continue;
    const run: IAutoMovieRigLooseSheet.IPanel | undefined = sheet.panels?.find(
      (one) => cell >= one.from && cell < one.from + one.count,
    );
    const { stretch, shear, contraction } = readFabric(
      sheet,
      cell,
      run ?? null,
    );
    const stated: number | null = run?.shear !== undefined
      ? run.shear
      : sheet.shear;
    if (
      contraction === null ||
      stated === shear ||
      (stated !== null &&
      shear !== null &&
      Math.abs(stated - shear) <= SAME * shear)
    )
      continue;
    report.tell(
      "conflict",
      [body, loose, cell, ...(stated === null ? [] : [stated])],
      stretch === null
        ? "null, as the stretch"
        : `a shear from ${stretch / 3} to ${stretch / 2}`,
      `Sheet "${id}" of body ${body} is alike in all directions from triangle ${cell} on, and its shear of ${stated} does not fit its stretch of ${stretch}. A shear of ${shear} is taken.`,
      "State a shear from a third to a half of the stretch, or the threads of the cloth.",
    );
  }
}
