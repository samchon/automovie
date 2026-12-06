import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

import type { ICaptureRowGroup } from "./ICaptureRowGroup";
import type { ICaptureRowSides } from "./ICaptureRowSides";

/**
 * Index every occurrence of a row key, keeping the two captures distinct.
 *
 * Groups come in the order their key first appears, earlier rows before
 * current ones, and each side keeps its rows in plan order.
 */
export function groupCaptureRows(
  rows: Readonly<ICaptureRowSides>,
  key: (row: IAutoMovieCaptureCellRecord) => string,
): Map<string, ICaptureRowGroup> {
  const groups: Map<string, ICaptureRowGroup> = new Map();
  const sides: Array<keyof ICaptureRowSides> = ["earlier", "current"];
  for (const side of sides)
    for (const row of rows[side]) {
      const name: string = key(row);
      let group: ICaptureRowGroup | undefined = groups.get(name);
      if (group === undefined) {
        group = { earlier: [], current: [] };
        groups.set(name, group);
      }
      group[side].push(row);
    }
  return groups;
}
