import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("one-shot render mode restoration", () => {
  test("runs a successful restoration once", () => {
    let calls: number = 0;
    const restore: () => void = AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
      calls++;
    });
    restore();
    restore();
    assert.equal(calls, 1);
  });

  test("rethrows the first failure without rerunning the operation", () => {
    const failure: Error = new Error("restore failed");
    let calls: number = 0;
    const restore: () => void = AutoMovieRenderSceneRenderMode.restoreOnce((): never => {
      calls++;
      throw failure;
    });
    assert.throws(restore, (error: unknown): boolean => error === failure);
    assert.throws(restore, (error: unknown): boolean => error === failure);
    assert.equal(calls, 1);
  });
});

describe("render mode restoration", () => {
  function fail(error: Error): () => never {
    return (): never => { throw error; };
  }

  test("runs every restoration in order and rethrows a single failure", () => {
    const error: Error = new Error("restore");
    const restored: string[] = [];
    assert.throws(
      () => AutoMovieRenderSceneRenderMode.restoreState([
        (): void => { restored.push("first"); },
        fail(error),
        (): void => { restored.push("last"); },
      ]),
      (caught: unknown): boolean => caught === error,
    );
    assert.deepEqual(restored, ["first", "last"]);
    AutoMovieRenderSceneRenderMode.restoreState([(): void => { restored.push("next"); }]);
    assert.deepEqual(restored, ["first", "last", "next"]);
  });

  test("flattens nested restoration errors in occurrence order", () => {
    const first: Error = new Error("first");
    const second: Error = new Error("second");
    const third: Error = new Error("third");
    assert.throws(
      () => AutoMovieRenderSceneRenderMode.restoreState([
        fail(new AggregateError([first, second], "nested")),
        fail(third),
      ]),
      (error: unknown): boolean => {
        assert.ok(error instanceof AggregateError);
        assert.equal(error.errors.length, 3);
        assert.equal(error.errors[0], first);
        assert.equal(error.errors[1], second);
        assert.equal(error.errors[2], third);
        return true;
      },
    );
  });

  test("preserves the primary error alone or ahead of restoration errors", () => {
    const primary: Error = new Error("setup");
    const secondary: Error = new Error("restore");
    assert.throws(
      () => AutoMovieRenderSceneRenderMode.restoreState([], { error: primary }),
      (error: unknown): boolean => error === primary,
    );
    assert.throws(
      () => AutoMovieRenderSceneRenderMode.restoreState([fail(secondary)], { error: primary }),
      (error: unknown): boolean => {
        assert.ok(error instanceof AggregateError);
        assert.equal(error.errors.length, 2);
        assert.equal(error.errors[0], primary);
        assert.equal(error.errors[1], secondary);
        return true;
      },
    );
  });
});
