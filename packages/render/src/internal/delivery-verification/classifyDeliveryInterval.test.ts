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

  test("retains the two clocks that meet at one interior instant", (): void => {
    const half: IAutoMovieDeliveryContentAudit.ITimestamp = { ticks: 1, timeBase: [1, 2] };
    const other: IAutoMovieDeliveryContentAudit.ITimestamp = { ticks: 3, timeBase: [1, 6] };
    assert.deepEqual(
      classifyDeliveryInterval(span(0, 1),
        [{ start: half, end: at(1) }], [{ start: other, end: at(1) }]),
      [
        { outcome: "unexpected", start: at(0), end: half },
        { outcome: "intentional", start: other, end: at(1) },
      ],
    );
  });

  for (const count of [32, 64])
    test(`visits the intersecting edges of ${count} delivery windows in order`, (): void => {
      let reads: number = 0;
      function windows(offset: number): IDeliveryInterval[] {
        return Array.from({ length: count }, (_, i): IDeliveryInterval => {
          const range = span(i * 4 + offset, i * 4 + offset + 2);
          return {
            get start() { ++reads; return range.start; },
            get end() { ++reads; return range.end; },
          };
        });
      }
      const allowed = windows(0);
      const drawn = windows(1);
      const expected = Array.from({ length: count }, (_, i) => [
        piece("unexpected", i === 0 ? 0 : 4 * i - 1, 4 * i + 1),
        piece("intentional", 4 * i + 1, 4 * i + 2),
        piece("drawn", 4 * i + 2, 4 * i + 3),
      ]).flat();
      expected.push(piece("unexpected", 4 * count - 1, 4 * count));
      const whole = classifyDeliveryInterval(span(0, 4 * count), allowed, drawn);
      assert.deepEqual(whole, expected);
      const sweep: number = reads;
      reads = 0;
      const positions: [number, number] = [0, 0];
      for (let i: number = 0; i < count; ++i)
        assert.deepEqual(
          classifyDeliveryInterval(span(4 * i + 1, 4 * i + 3), allowed, drawn, positions),
          expected.slice(3 * i + 1, 3 * i + 3),
        );
      const forward: number = reads;
      reads = 0;
      for (let i: number = count - 1; i >= 0; --i)
        assert.deepEqual(
          classifyDeliveryInterval(span(4 * i + 1, 4 * i + 3), allowed, drawn, positions),
          expected.slice(3 * i + 1, 3 * i + 3),
        );
      assert.ok(sweep <= 12 * count, `${sweep} sweep reads`);
      assert.ok(forward <= 12 * count, `${forward} forward reads`);
      assert.ok(reads <= count * (2 * Math.log2(count) + 12), `${reads} reverse seek reads`);
    });
});
