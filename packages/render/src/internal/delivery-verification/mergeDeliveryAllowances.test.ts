import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { mergeDeliveryAllowances } from "./mergeDeliveryAllowances";

describe("mergeDeliveryAllowances", (): void => {
  const FILM_END: IAutoMovieDeliveryContentAudit.ITimestamp = {
    ticks: 10,
    timeBase: [1, 1],
  };

  /** A whole-second timestamp. */
  function at(seconds: number): IAutoMovieDeliveryContentAudit.ITimestamp {
    return { ticks: seconds, timeBase: [1, 1] };
  }

  test("indexes by detector, sorts and joins overlapping or adjoining windows", (): void => {
    assert.deepEqual(
      mergeDeliveryAllowances(
        [
          { detector: "black", start: at(6), end: at(8) },
          { detector: "black", start: at(1), end: at(3) },
          { detector: "black", start: at(3), end: at(4) },
          { detector: "black", start: at(7), end: at(9) },
          { detector: "silence", start: at(2), end: at(5) },
          { detector: "silence", start: at(3), end: at(4) },
        ],
        FILM_END,
      ),
      new Map([
        [
          "black",
          [
            { start: at(1), end: at(4) },
            { start: at(6), end: at(9) },
          ],
        ],
        ["silence", [{ start: at(2), end: at(5) }]],
      ]),
    );
  });

  test("keeps windows a gap apart separate", (): void => {
    assert.deepEqual(
      mergeDeliveryAllowances(
        [
          { detector: "frozen", start: at(1), end: at(2) },
          { detector: "frozen", start: { ticks: 41, timeBase: [1, 20] }, end: at(3) },
        ],
        FILM_END,
      ).get("frozen")?.length,
      2,
    );
  });

  test("refuses a window outside the film or running backwards", (): void => {
    for (const allowance of [
      { detector: "black", start: { ticks: -1, timeBase: [1, 1] }, end: at(1) },
      { detector: "black", start: at(2), end: at(2) },
      { detector: "black", start: at(9), end: at(11) },
      { detector: "black", start: { ticks: 1, timeBase: [0, 1] }, end: at(2) },
    ] satisfies IAutoMovieDeliveryContentAudit.IAllowance[])
      assert.throws(
        (): unknown => mergeDeliveryAllowances([allowance], FILM_END),
        { message: "A delivery allowance lies outside the commissioned film" },
      );
  });
});
