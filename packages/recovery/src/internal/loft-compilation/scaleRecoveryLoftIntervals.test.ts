import type {
  IAutoMovieEllipticLoftSpan,
  IAutoMoviePhysicalYInterval,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scaleRecoveryLoftIntervals } from "./scaleRecoveryLoftIntervals";

describe("scaleRecoveryLoftIntervals", (): void => {
  function span(interval: IAutoMoviePhysicalYInterval): IAutoMovieEllipticLoftSpan {
    return {
      interval,
      radiusX: [1, 1, 1, 1],
      radiusZ: [1, 1, 1, 1],
      centreX: [0, 0, 0, 0],
      centreZ: [0, 0, 0, 0],
    };
  }

  /** A span as legacy recipes persisted it, its interval two numbers. */
  function legacy(lowerY: number, upperY: number): IAutoMovieEllipticLoftSpan {
    return JSON.parse(JSON.stringify({ ...span({ lowerY, upperY }), interval: [lowerY, upperY] }));
  }

  test("scales every span about the first span's lower anchor", (): void => {
    assert.deepEqual(
      scaleRecoveryLoftIntervals([span({ lowerY: 1, upperY: 3 }), span({ lowerY: 3, upperY: 4 })], 1.5),
      [
        { lowerY: 1, upperY: 4 },
        { lowerY: 4, upperY: 5.5 },
      ],
    );
  });

  test("decodes legacy two-endpoint intervals", (): void => {
    assert.deepEqual(scaleRecoveryLoftIntervals([legacy(1, 3)], 2), [{ lowerY: 1, upperY: 5 }]);
  });

  test("refuses intervals that do not increase or do not hold two endpoints", (): void => {
    assert.throws(() => scaleRecoveryLoftIntervals([span({ lowerY: 3, upperY: 3 })], 1), /increasing Y endpoints/u);
    assert.throws(() => scaleRecoveryLoftIntervals([legacy(3, 1)], 1), /increasing Y endpoints/u);
    const short: IAutoMovieEllipticLoftSpan = JSON.parse(JSON.stringify({ ...span({ lowerY: 0, upperY: 1 }), interval: [1] }));
    assert.throws(() => scaleRecoveryLoftIntervals([short], 1), /requires two Y endpoints/u);
  });
});
