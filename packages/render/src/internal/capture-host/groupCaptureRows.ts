import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";
import { createTupleMap } from "../inspection-identity/createTupleMap";
import type { ICaptureRowGroup } from "./ICaptureRowGroup";
import type { ICaptureRowSides } from "./ICaptureRowSides";

/**
 * Group the rows of an equal key, keeping the two captures distinct.
 *
 * Groups come in the order their key first appears, earlier rows before
 * current ones, and each side keeps its rows in plan order.
 */
export function groupCaptureRows(
  rows: Readonly<ICaptureRowSides>,
  key: (row: IAutoMovieCaptureCellRecord) => ITupleMap.Key,
): readonly ICaptureRowGroup[] {
  const groups: ITupleMap<ICaptureRowGroup> = createTupleMap();
  const sides: Array<keyof ICaptureRowSides> = ["earlier", "current"];
  for (const side of sides)
    for (const row of rows[side]) {
      const address: ITupleMap.Key = key(row);
      let group: ICaptureRowGroup | undefined = groups.get(address);
      if (group === undefined) {
        group = { earlier: [], current: [] };
        groups.set(address, group);
      }
      group[side].push(row);
    }
  return groups.values();
}
