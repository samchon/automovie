import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { withStageCompiler } from "./withStageCompiler";

describe("Scoped stage compiler session", (): void => {
  test("exposes the owned session only inside the callback and restores prior scope on exit or throw", (): void => {
    const outer = { tag: "outer" } as unknown as AutoMovieCompiler;
    const inner = { tag: "inner" } as unknown as AutoMovieCompiler;

    assert.equal(withStageCompiler.current(), undefined);
    const value = withStageCompiler(outer, () => {
      assert.equal(withStageCompiler.current(), outer);
      assert.throws(() =>
        withStageCompiler(inner, () => {
          assert.equal(withStageCompiler.current(), inner);
          throw new Error("boom");
        }), /boom/);
      assert.equal(withStageCompiler.current(), outer);
      return 42;
    });
    assert.equal(value, 42);
    assert.equal(withStageCompiler.current(), undefined);
  });

  test("enter binds an owned session until released, supports nesting, and ignores repeated release", (): void => {
    const outer = { tag: "outer" } as unknown as AutoMovieCompiler;
    const inner = { tag: "inner" } as unknown as AutoMovieCompiler;

    assert.equal(withStageCompiler.current(), undefined);
    const leaveOuter = withStageCompiler.enter(outer);
    assert.equal(withStageCompiler.current(), outer);
    const leaveInner = withStageCompiler.enter(inner);
    assert.equal(withStageCompiler.current(), inner);
    leaveInner();
    leaveInner();
    assert.equal(withStageCompiler.current(), outer);
    leaveOuter();
    leaveOuter();
    assert.equal(withStageCompiler.current(), undefined);
  });

  test("non-LIFO release removes the outer handle without restoring a closed compiler", (): void => {
    const outer = { tag: "outer" } as unknown as AutoMovieCompiler;
    const inner = { tag: "inner" } as unknown as AutoMovieCompiler;

    assert.equal(withStageCompiler.current(), undefined);
    const leaveOuter = withStageCompiler.enter(outer);
    const leaveInner = withStageCompiler.enter(inner);
    assert.equal(withStageCompiler.current(), inner);
    // Releasing outer first keeps inner active and leaves nothing once inner closes.
    leaveOuter();
    assert.equal(withStageCompiler.current(), inner);
    leaveInner();
    assert.equal(withStageCompiler.current(), undefined);
    // Repeated nested enters of the same compiler instance release independently.
    const first = withStageCompiler.enter(outer);
    const second = withStageCompiler.enter(outer);
    first();
    assert.equal(withStageCompiler.current(), outer);
    second();
    assert.equal(withStageCompiler.current(), undefined);
  });
});
