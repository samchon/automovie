import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureComparisonProps,
} from "@automovie/interface";

import type { ITupleMap } from "../inspection-identity/ITupleMap";
import { createTupleMap } from "../inspection-identity/createTupleMap";
import { CAPTURE_AMBIGUOUS_CAUSE } from "./CAPTURE_AMBIGUOUS_CAUSE";
import type { ICaptureRowGroup } from "./ICaptureRowGroup";
import type { ICaptureRowPair } from "./ICaptureRowPair";
import { captureClockAddress } from "./captureClockAddress";
import { groupCaptureRows } from "./groupCaptureRows";

/**
 * Pair uniquely comparable rows and keep every other row in its plan order.
 *
 * Rows share a key when their clock address, pass, selection and stage agree,
 * and, under `cell`, their view too. A key held by exactly one row on each
 * side pairs them. Under `time`, a repeated key still pairs its rows of one
 * view uniquely held on both sides. What remains on both sides of a key is
 * ambiguous; what remains on one side is unmatched, with a cause when the
 * other capture holds the same second. Every current row comes first, with its
 * counterpart if any, then every unpaired earlier row.
 */
export function pairCaptureRows(
  round: string,
  match: IAutoMovieCaptureComparisonProps["match"],
  earlier: readonly IAutoMovieCaptureCellRecord[],
  current: readonly IAutoMovieCaptureCellRecord[],
): ICaptureRowPair[] {
  const groups: readonly ICaptureRowGroup[] = groupCaptureRows(
    { earlier, current },
    (row: IAutoMovieCaptureCellRecord): ITupleMap.Key => [
      ...captureClockAddress(row, match),
      row.pass,
      row.stage ?? null,
      match === "cell" ? row.view : null,
      row.selection.kind,
      ...(row.selection.kind === "whole"
        ? row.selection.parts
        : [row.selection.unit]),
    ],
  );
  function clocks(
    rows: readonly IAutoMovieCaptureCellRecord[],
  ): ITupleMap<true> | null {
    if (match !== "time") return null;
    const held: ITupleMap<true> = createTupleMap();
    for (const row of rows) held.set(captureClockAddress(row, match), true);
    return held;
  }
  const earlierSeconds: ITupleMap<true> | null = clocks(earlier);
  const currentSeconds: ITupleMap<true> | null = clocks(current);
  const matched: Set<IAutoMovieCaptureCellRecord> = new Set();
  const counterparts: Map<
    IAutoMovieCaptureCellRecord,
    IAutoMovieCaptureCellRecord
  > = new Map();
  const causes: Map<IAutoMovieCaptureCellRecord, string> = new Map();

  /**
   * A repeated key has no one-to-one match until another known field
   * distinguishes it.
   */
  function pairUnique(group: ICaptureRowGroup): boolean {
    if (group.earlier.length !== 1 || group.current.length !== 1) return false;
    matched.add(group.earlier[0]!);
    counterparts.set(group.current[0]!, group.earlier[0]!);
    return true;
  }
  for (const group of groups) {
    if (pairUnique(group)) continue;
    if (
      match === "time" &&
      group.earlier.length > 0 &&
      group.current.length > 0
    )
      for (const views of groupCaptureRows(
        group,
        (row: IAutoMovieCaptureCellRecord): ITupleMap.Key => [row.view],
      ))
        pairUnique(views);

    const oldOnly: IAutoMovieCaptureCellRecord[] = group.earlier.filter(
      (row: IAutoMovieCaptureCellRecord): boolean => !matched.has(row),
    );
    const currentOnly: IAutoMovieCaptureCellRecord[] = group.current.filter(
      (row: IAutoMovieCaptureCellRecord): boolean => !counterparts.has(row),
    );
    if (oldOnly.length > 0 && currentOnly.length > 0) {
      for (const row of [...oldOnly, ...currentOnly])
        causes.set(row, CAPTURE_AMBIGUOUS_CAUSE);
      continue;
    }
    for (const row of oldOnly)
      if (currentSeconds?.get(captureClockAddress(row, match)))
        causes.set(
          row,
          "this capture has no remaining cell with the same pass and selection at this second",
        );
    for (const row of currentOnly)
      if (earlierSeconds?.get(captureClockAddress(row, match)))
        causes.set(
          row,
          `round ${round} has no remaining cell with the same pass and selection at this second`,
        );
  }
  return [
    ...current.map(
      (row: IAutoMovieCaptureCellRecord): ICaptureRowPair => ({
        earlier: counterparts.get(row) ?? null,
        current: row,
        cause: causes.get(row),
      }),
    ),
    ...earlier
      .filter((row: IAutoMovieCaptureCellRecord): boolean => !matched.has(row))
      .map(
        (row: IAutoMovieCaptureCellRecord): ICaptureRowPair => ({
          earlier: row,
          current: null,
          cause: causes.get(row),
        }),
      ),
  ];
}
