import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { classifyDeliveryInterval } from "./classifyDeliveryInterval";
import type { IDeliveryContentPiece } from "./IDeliveryContentPiece";
import type { IDeliveryInterval } from "./IDeliveryInterval";

describe("classifyDeliveryInterval", (): void => {
  /** A whole-second timestamp. */
  function at(seconds: number): IAutoMovieDeliveryContentAudit.ITimestamp {
    return { ticks: seconds, timeBase: [1, 1] };
  }

  /** A whole-second interval. */
  function span(start: number, end: number): IDeliveryInterval {
    return { start: at(start), end: at(end) };
  }

  /** A labelled whole-second piece. */
  function piece(
    outcome: IAutoMovieDeliveryContentAudit.Outcome,
    start: number,
    end: number,
  ): IDeliveryContentPiece {
    return { outcome, start: at(start), end: at(end) };
  }

  test("labels allowed, drawn and unexpected pieces at every boundary, and allows only what was drawn", (): void => {
    assert.deepEqual(
      classifyDeliveryInterval(span(0, 10), [span(2, 4)], [span(3, 6), span(8, 12)]),
      [
        piece("unexpected", 0, 3),
        piece("intentional", 3, 4),
        piece("drawn", 4, 6),
        piece("unexpected", 6, 8),
        piece("drawn", 8, 10),
      ],
    );
  });

  test("leaves every piece unclassified when the reference could not be measured", (): void => {
    assert.deepEqual(
      classifyDeliveryInterval(span(0, 6), [span(4, 9)], null),
      [piece("unclassified", 0, 6)],
    );
  });

  test("leaves pieces outside allowances unclassified when nothing is compared", (): void => {
    assert.deepEqual(
      classifyDeliveryInterval(span(0, 6), [span(4, 9)], undefined),
      [piece("unclassified", 0, 4), piece("intentional", 4, 6)],
    );
  });

  test("joins adjacent pieces with one label", (): void => {
    assert.deepEqual(
      classifyDeliveryInterval(
        span(0, 6),
        [span(1, 3), span(3, 5)],
        [span(0, 6)],
      ),
      [
        piece("drawn", 0, 1),
        piece("intentional", 1, 5),
        piece("drawn", 5, 6),
      ],
    );
  });
});
