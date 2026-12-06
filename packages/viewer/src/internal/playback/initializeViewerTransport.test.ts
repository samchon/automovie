import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportInitial } from "./IViewerTransportInitial";
import { initializeViewerTransport } from "./initializeViewerTransport";

describe("initializeViewerTransport", (): void => {
  test("opens at the available start with review bounds detached from the source range", (): void => {
    const initial: IViewerTransportInitial = initializeViewerTransport({
      place: (): void => {},
      available: { start: 1, end: 4 },
      fps: 10,
    });
    assert.equal(initial.seconds, 1);
    assert.deepEqual(initial.interval, { start: 1, end: 4 });
    assert.deepEqual(initial.available, { start: 1, end: 4 });
    // Narrowing the review interval leaves the source range as it was.
    initial.interval.end = 2;
    assert.equal(initial.available.end, 4);
    assert.equal(Object.isFrozen(initial.available), true);
    assert.deepEqual(
      [initial.state.rate, initial.state.wall, initial.state.origin, initial.state.generation],
      [1, 0, 0, 0],
    );
  });

  test("admits a range from 0 and refuses a negative start, an empty range or no frame rate", (): void => {
    const place = (): void => {};
    initializeViewerTransport({ place, available: { start: 0, end: 0.1 }, fps: 1 });
    const refused: [AutoMovieViewerTransport.IRange, number][] = [
      [{ start: -0.1, end: 4 }, 10],
      [{ start: 2, end: 2 }, 10],
      [{ start: 3, end: 2 }, 10],
      [{ start: 0, end: 4 }, 0],
      [{ start: 0, end: 4 }, -1],
    ];
    for (const [available, fps] of refused)
      assert.throws(
        (): IViewerTransportInitial =>
          initializeViewerTransport({ place, available, fps }),
        /Invalid transport range or frame rate/u,
      );
  });
});
