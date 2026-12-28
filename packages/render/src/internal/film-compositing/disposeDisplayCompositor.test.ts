import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import { createDisplayCompositor } from "./createDisplayCompositor";
import { createWindowOutline } from "./createWindowOutline";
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

  test("reuses one window-outline DataTexture across frames and disposes it once on close", (): void => {
    const compositor: IDisplayCompositor = createDisplayCompositor(4, 4);
    let outlineDisposals: number = 0;
    try {
      const first: THREE.DataTexture = createWindowOutline(
        {
          crop: { left: 0, top: 0, right: 1, bottom: 1 },
          place: { left: 0.1, top: 0.2, right: 0.6, bottom: 0.7 },
          cover: 1,
          matte: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
          ],
        },
        compositor.outline,
      );
      compositor.outline = first;
      first.addEventListener("dispose", (): void => {
        ++outlineDisposals;
      });
      // Same or fewer corners reuse the existing texture in place (0 extra allocations/disposals).
      const second: THREE.DataTexture = createWindowOutline(
        {
          crop: { left: 0, top: 0, right: 1, bottom: 1 },
          place: { left: 0.25, top: 0.5, right: 0.75, bottom: 1 },
          cover: 1,
          matte: [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 0.5, y: 1 },
          ],
        },
        compositor.outline,
      );
      assert.equal(second, first);
      assert.equal(outlineDisposals, 0);
      const data: Float32Array = second.image.data as Float32Array;
      assert.ok(Math.abs(data[0]! - 0.25) < 1e-6);
      assert.ok(Math.abs(data[1]! - 0.5) < 1e-6);
      assert.ok(Math.abs(data[4]! - 0.5) < 1e-6);
      assert.ok(Math.abs(data[5]! - 1) < 1e-6);

      // More corners than capacity replaces and disposes the smaller texture.
      const grown: THREE.DataTexture = createWindowOutline(
        {
          crop: { left: 0, top: 0, right: 1, bottom: 1 },
          place: { left: 0, top: 0, right: 1, bottom: 1 },
          cover: 1,
          matte: [
            { x: 0, y: 0 },
            { x: 0.5, y: 0 },
            { x: 1, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
          ],
        },
        compositor.outline,
      );
      assert.notEqual(grown, first);
      assert.equal(outlineDisposals, 1);
      compositor.outline = grown;
      let grownDisposals: number = 0;
      grown.addEventListener("dispose", (): void => {
        ++grownDisposals;
      });
      disposeDisplayCompositor(compositor);
      assert.equal(grownDisposals, 1);
      assert.equal(compositor.outline, null);
    } finally {
      if (!compositor.disposed) disposeDisplayCompositor(compositor);
    }
  });
});
