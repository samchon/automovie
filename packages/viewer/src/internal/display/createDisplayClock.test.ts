import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieViewerDisplay } from "../../index";

describe("display completion clock", (): void => {
  test("publishes only actual completion and accepts an explicit zero", (): void => {
    const clock = AutoMovieViewerDisplay.createClock();
    clock.run(10, (): void => {});
    assert.equal(clock.current(), 0);
    clock.run(3.7, (): void => {
      assert.equal(clock.complete(), 3.7);
    });
    assert.equal(clock.complete(), 3.7);
    clock.run(42, (): void => {
      assert.equal(clock.complete(0), 0);
    });
    assert.equal(clock.current(), 0);
    assert.equal(clock.complete(12), 12);
  });

  test("restores its enclosing producer after nested completion and refusal", (): void => {
    const clock = AutoMovieViewerDisplay.createClock();
    const refuse: Error = new Error("draw refused");
    clock.run(8, (): void => {
      clock.run(4, (): void => {
        assert.equal(clock.complete(), 4);
      });
      assert.equal(clock.complete(), 8);
      assert.throws(() => clock.run(5, () => { throw refuse; }), (error) => error === refuse);
      assert.equal(clock.complete(), 8);
    });
    assert.throws(() => clock.run(20, () => { throw refuse; }), (error) => error === refuse);
    assert.equal(clock.complete(), 8);
  });

  test("refuses invalid requests before producing and retains the last completion", (): void => {
    const clock = AutoMovieViewerDisplay.createClock();
    clock.complete(4);
    let calls: number = 0;
    assert.throws(() => clock.run(-1, (): void => { ++calls; }), /nonnegative seconds/);
    assert.throws(() => clock.complete(-1), /nonnegative seconds/);
    assert.equal(calls, 0);
    assert.equal(clock.current(), 4);
    clock.run(0, (): void => { assert.equal(clock.complete(), 0); });
  });
});
