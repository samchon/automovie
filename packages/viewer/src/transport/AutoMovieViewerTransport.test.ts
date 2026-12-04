import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";
import { AutoMovieViewerTransport } from "../index";

describe("AutoMovieViewerTransport.readInterval", (): void => {
  function read(query: string): AutoMovieViewerTransport.IInterval {
    return AutoMovieViewerTransport.readInterval(new URLSearchParams(query), {
      start: 0,
      end: 10,
    });
  }

  test("defaults to the available range and accepts explicit endpoints and speed", (): void => {
    assert.deepEqual(read(""), { start: 0, end: 10, speed: 1 });
    assert.deepEqual(read("start=2&end=4&speed=0.5"), {
      start: 2,
      end: 4,
      speed: 0.5,
    });
  });

  test("uses explicit custom speeds and admits both available boundaries", (): void => {
    const available: AutoMovieViewerTransport.IRange = { start: 2, end: 10 };
    const request: URLSearchParams = new URLSearchParams("start=2&end=10&speed=2");
    assert.deepEqual(
      AutoMovieViewerTransport.readInterval(request, available, [2]),
      { start: 2, end: 10, speed: 2 },
    );
    assert.throws(
      () => AutoMovieViewerTransport.readInterval(new URLSearchParams(), available, [2]),
      /a speed of 2/,
    );
  });

  test("refuses blank, malformed, collapsed or out-of-range requests", (): void => {
    for (const [query, reason] of [
      ["start=", /URL start must contain a decimal number/],
      ["start=abc", /URL start must contain a decimal number/],
      ["speed=1x", /URL speed must contain a decimal number/],
      ["start=-0.01", /0 <= start < end <= 10/],
      ["end=1e999", /0 <= start < end <= 10/],
      ["end=11", /0 <= start < end <= 10/],
      ["start=5&end=5", /0 <= start < end <= 10/],
      ["start=6&end=5", /0 <= start < end <= 10/],
      ["speed=2", /a speed of 0.25, 0.5, 1/],
    ] as const)
      assert.throws(() => read(query), reason);
  });
});
