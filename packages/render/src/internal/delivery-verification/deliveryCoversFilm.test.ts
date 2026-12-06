import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryContentAuditDecodedStream,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryCoversFilm } from "./deliveryCoversFilm";

describe("deliveryCoversFilm", (): void => {
  const FILM_END: IAutoMovieDeliveryContentAudit.ITimestamp = {
    ticks: 2,
    timeBase: [1, 1],
  };

  const COVERING: IAutoMovieDeliveryContentAuditDecodedStream = {
    success: true,
    index: 0,
    start: { ticks: 0, timeBase: [1, 24] },
    end: { ticks: 48, timeBase: [1, 24] },
    continuous: true,
    observations: [],
  };

  test("accepts a continuous stream from zero to the film's end", (): void => {
    assert.equal(deliveryCoversFilm("video", COVERING, FILM_END), true);
  });

  test("refuses each broken coverage condition", (): void => {
    for (const broken of [
      { ...COVERING, index: -1 },
      { ...COVERING, start: { ticks: 1, timeBase: [1, 24] } },
      { ...COVERING, start: { ticks: 0, timeBase: [1, 0] } },
      { ...COVERING, end: { ticks: 0, timeBase: [1, 24] } },
      { ...COVERING, end: { ticks: 48, timeBase: [0, 24] } },
      { ...COVERING, continuous: false },
      { ...COVERING, end: { ticks: 47, timeBase: [1, 24] } },
    ] satisfies IAutoMovieDeliveryContentAuditDecodedStream[])
      assert.equal(deliveryCoversFilm("video", broken, FILM_END), false);
  });
});
