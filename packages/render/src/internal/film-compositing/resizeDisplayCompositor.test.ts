import type * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDisplayCompositor } from "./createDisplayCompositor";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import { resizeDisplayCompositor } from "./resizeDisplayCompositor";

function copies(compositor: IDisplayCompositor): THREE.FramebufferTexture[] {
  return [...compositor.sources, compositor.backing];
}

describe("resizeDisplayCompositor", (): void => {
  test("retires the old copies and republishes the same textures at the new extent", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    let retired: number = 0;
    for (const copy of copies(compositor))
      copy.addEventListener("dispose", (): void => {
        ++retired;
      });
    const versions: number[] = copies(compositor).map((copy: THREE.FramebufferTexture): number => copy.version);
    resizeDisplayCompositor(compositor, 6, 3);
    assert.equal(retired, 3);
    assert.deepEqual([compositor.width, compositor.height], [6, 3]);
    for (const [i, copy] of copies(compositor).entries()) {
      assert.deepEqual(copy.image, { width: 6, height: 3 });
      assert.equal(copy.version, (versions[i] ?? Number.NaN) + 1);
    }
    assert.equal(compositor.resizing, undefined);
  });

  test("does nothing at the same extent", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    let retired: number = 0;
    compositor.backing.addEventListener("dispose", (): void => {
      ++retired;
    });
    resizeDisplayCompositor(compositor, 8, 4);
    assert.equal(retired, 0);
  });

  test("closes the compositor, keeps its old extent and throws when a copy fails to retire", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    const lost: Error = new Error("lost");
    compositor.sources[1].dispose = (): void => {
      throw lost;
    };
    let released: string[] = [];
    compositor.geometry.addEventListener("dispose", (): void => void released.push("geometry"));
    compositor.material.addEventListener("dispose", (): void => void released.push("material"));
    assert.throws(() => resizeDisplayCompositor(compositor, 6, 3), (error: unknown): boolean => error === lost);
    assert.deepEqual(released, ["geometry", "material"]);
    assert.deepEqual([compositor.width, compositor.height, compositor.disposed], [8, 4, true]);
    assert.equal(compositor.disposalFailure?.error, lost);
    assert.equal(compositor.resizing, undefined);
    released = [];
    assert.throws(() => resizeDisplayCompositor(compositor, 2, 2), (error: unknown): boolean => error === lost);
    assert.deepEqual(released, []);
  });

  test("aggregates several retirement failures", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    for (const copy of copies(compositor))
      copy.dispose = (): void => {
        throw new Error("lost");
      };
    assert.throws(
      () => resizeDisplayCompositor(compositor, 6, 3),
      (error: unknown): boolean => error instanceof AggregateError && error.errors.length === 3 && error.message === "Display-copy resize disposal failed.",
    );
  });

  test("refuses an extent that is not positive before retiring anything", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(8, 4);
    assert.throws(() => resizeDisplayCompositor(compositor, 0, 3), /positive integer drawing-buffer dimensions/);
    assert.deepEqual([compositor.width, compositor.disposed], [8, false]);
  });
});
