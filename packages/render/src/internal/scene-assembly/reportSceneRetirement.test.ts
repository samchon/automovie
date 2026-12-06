import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reportSceneRetirement } from "./reportSceneRetirement";

function thrown(run: () => void): unknown {
  try {
    run();
  } catch (error: unknown) {
    return error;
  }
  return undefined;
}

function failing(error: unknown): () => void {
  return (): void => {
    throw error;
  };
}

describe("reportSceneRetirement", (): void => {
  test("returns quietly when nothing failed", (): void => {
    assert.equal(reportSceneRetirement([]), undefined);
    assert.equal(reportSceneRetirement([(): void => {}, (): void => {}]), undefined);
  });

  test("rethrows a sole failure, or a sole primary cause, by identity", (): void => {
    const cause: Error = new Error("one");
    assert.equal(thrown((): void => reportSceneRetirement([failing(cause)])), cause);
    const primary: Error = new Error("primary");
    assert.equal(thrown((): void => reportSceneRetirement([], { error: primary })), primary);
  });

  test("keeps an opaque empty aggregate and a primary aggregate as they are", (): void => {
    const empty: AggregateError = new AggregateError([], "opaque");
    assert.equal(thrown((): void => reportSceneRetirement([failing(empty)])), empty);
    const primary: AggregateError = new AggregateError([new Error("x"), new Error("y")], "already described");
    assert.equal(thrown((): void => reportSceneRetirement([], { error: primary })), primary);
  });

  test("describes several failures in the aggregate message, in order", (): void => {
    const first: Error = new Error("alpha");
    const error: unknown = thrown((): void => reportSceneRetirement([failing(first), failing("beta")]));
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Resource retirement failed: alpha; beta");
    assert.deepEqual(error.errors, [first, "beta"]);
  });

  test("lists the primary cause first, ahead of retirement failures", (): void => {
    const primary: Error = new Error("setup");
    const late: Error = new Error("late");
    const error: unknown = thrown((): void => reportSceneRetirement([failing(late)], { error: primary }));
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Resource retirement failed: setup; late");
    assert.deepEqual(error.errors, [primary, late]);
  });

  test("re-describes the flattened leaves of one nested aggregate failure", (): void => {
    const a: Error = new Error("a");
    const b: Error = new Error("b");
    const error: unknown = thrown((): void => reportSceneRetirement([failing(new AggregateError([a, b], "inner"))]));
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Resource retirement failed: a; b");
    assert.deepEqual(error.errors, [a, b]);
  });

  test("describes an unprintable cause without replacing the aggregate", (): void => {
    const unprintable: object = {
      toString(): string {
        throw new Error("no text");
      },
    };
    const error: unknown = thrown((): void => reportSceneRetirement([failing(unprintable), failing(7)]));
    assert.ok(error instanceof AggregateError);
    assert.equal(error.message, "Resource retirement failed: Unprintable retirement cause; 7");
    assert.deepEqual(error.errors, [unprintable, 7]);
  });
});
