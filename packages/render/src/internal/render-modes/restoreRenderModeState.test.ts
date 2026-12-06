import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { restoreRenderModeState } from "./restoreRenderModeState";

/** The value an operation throws, or a marker object when it does not throw. */
function thrown(run: () => void): unknown {
  try {
    run();
  } catch (error: unknown) {
    return error;
  }
  return NOTHING;
}

const NOTHING: { readonly none: true } = { none: true };

/** An operation that throws `error`. */
function failing(error: unknown): () => void {
  return (): void => {
    throw error;
  };
}

describe("restoreRenderModeState", (): void => {
  test("runs every operation in order and returns when none fails", (): void => {
    const log: string[] = [];
    restoreRenderModeState([
      (): void => {
        log.push("a");
      },
      (): void => {
        log.push("b");
      },
    ]);
    assert.deepEqual(log, ["a", "b"]);
  });

  test("attempts the operations after a failure and rethrows a sole failure by identity", (): void => {
    const cause: Error = new Error("first");
    const log: string[] = [];
    const error: unknown = thrown((): void =>
      restoreRenderModeState([
        failing(cause),
        (): void => {
          log.push("after");
        },
      ]),
    );
    assert.equal(error, cause);
    assert.deepEqual(log, ["after"]);
  });

  test("reports several failures in operation order as one aggregate", (): void => {
    const first: Error = new Error("first");
    const second: string = "second";
    const error: unknown = thrown((): void => restoreRenderModeState([failing(first), (): void => {}, failing(second)]));
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Render-mode setup or restoration failed.");
    assert.deepEqual(error.errors, [first, second]);
  });

  test("keeps the primary failure first, ahead of restoration failures", (): void => {
    const primary: Error = new Error("setup");
    const late: Error = new Error("late");
    const error: unknown = thrown((): void => restoreRenderModeState([failing(late)], { error: primary }));
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [primary, late]);
  });

  test("throws the primary failure itself when every restoration succeeds", (): void => {
    const primary: Error = new Error("setup");
    assert.equal(
      thrown((): void => restoreRenderModeState([(): void => {}], { error: primary })),
      primary,
    );
    assert.equal(
      thrown((): void => restoreRenderModeState([], { error: primary })),
      primary,
    );
  });

  test("flattens nested aggregates depth first into their leaf causes", (): void => {
    const a: Error = new Error("a");
    const b: Error = new Error("b");
    const c: Error = new Error("c");
    const nested: AggregateError = new AggregateError([a, new AggregateError([b, c], "inner")], "outer");
    const error: unknown = thrown((): void => restoreRenderModeState([failing(nested)]));
    assert.ok(error instanceof AggregateError);
    assert.notEqual(error, nested);
    assert.deepEqual(error.errors, [a, b, c]);
  });

  test("keeps an opaque empty aggregate as one failure with its identity", (): void => {
    const empty: AggregateError = new AggregateError([], "opaque");
    assert.equal(
      thrown((): void => restoreRenderModeState([failing(empty)])),
      empty,
    );
    const other: Error = new Error("other");
    const error: unknown = thrown((): void => restoreRenderModeState([failing(empty), failing(other)]));
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [empty, other]);
  });

  test("terminates on an aggregate that contains itself and reports it once", (): void => {
    const loop: AggregateError = new AggregateError([new Error("seed")], "loop");
    loop.errors.push(loop);
    const error: unknown = thrown((): void => restoreRenderModeState([failing(loop)]));
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 2);
    assert.equal(error.errors[1], loop);
  });
});
