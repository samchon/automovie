import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisplayCompositor } from "./createDisplayCompositor";
import { disposeDisplayCompositor } from "./disposeDisplayCompositor";
import type { IDisplayCompositor } from "./IDisplayCompositor";

describe("disposeDisplayCompositor", (): void => {
  test("releases the copies, geometry and material once, and a repeated disposal does nothing", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(2, 2);
    const log: string[] = [];
    compositor.sources[0].addEventListener("dispose", (): void => void log.push("source0"));
    compositor.sources[1].addEventListener("dispose", (): void => void log.push("source1"));
    compositor.backing.addEventListener("dispose", (): void => void log.push("backing"));
    compositor.geometry.addEventListener("dispose", (): void => void log.push("geometry"));
    compositor.material.addEventListener("dispose", (): void => void log.push("material"));
    disposeDisplayCompositor(compositor);
    disposeDisplayCompositor(compositor);
    assert.deepEqual(log, ["source0", "source1", "backing", "geometry", "material"]);
    assert.equal(compositor.disposed, true);
  });

  test("releases every resource despite a failure and throws that failure again on a repeat", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(2, 2);
    const lost: Error = new Error("lost");
    compositor.backing.dispose = (): void => {
      throw lost;
    };
    let materials: number = 0;
    compositor.material.addEventListener("dispose", (): void => {
      ++materials;
    });
    for (let i: number = 0; i < 2; ++i)
      assert.throws(() => disposeDisplayCompositor(compositor), (error: unknown): boolean => error === lost);
    assert.equal(materials, 1);
  });

  test("aggregates several failures and refuses while copies are retiring", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(2, 2);
    for (const copy of compositor.sources)
      copy.dispose = (): void => {
        throw new Error("lost");
      };
    assert.throws(
      () => disposeDisplayCompositor(compositor),
      (error: unknown): boolean =>
        error instanceof AggregateError && error.errors.length === 2 && error.message === "Display compositor resource disposal failed.",
    );
    const retiring: IDisplayCompositor = createDisplayCompositor(2, 2);
    retiring.resizing = new Error("retiring");
    assert.throws(() => disposeDisplayCompositor(retiring), /retiring/);
    assert.equal(retiring.disposed, false);
  });
});
