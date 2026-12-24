import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { drawPictureArea } from "./drawPictureArea";

describe("drawPictureArea", (): void => {
  /** A renderer that keeps its areas and what was cleared. */
  class Areas {
    public readonly viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 500, 100);
    public readonly scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 500, 100);
    public tested: boolean = false;
    public readonly cleared: boolean[] = [];

    public clear(): void {
      this.cleared.push(this.tested);
    }
    public getViewport(target: THREE.Vector4): THREE.Vector4 {
      return target.copy(this.viewport);
    }
    public getScissor(target: THREE.Vector4): THREE.Vector4 {
      return target.copy(this.scissor);
    }
    public getScissorTest(): boolean {
      return this.tested;
    }
    public setViewport(x: THREE.Vector4 | number, y?: number, width?: number, height?: number): void {
      if (typeof x === "number") this.viewport.set(x, y!, width!, height!);
      else this.viewport.copy(x);
    }
    public setScissor(x: THREE.Vector4 | number, y?: number, width?: number, height?: number): void {
      if (typeof x === "number") this.scissor.set(x, y!, width!, height!);
      else this.scissor.copy(x);
    }
    public setScissorTest(tested: boolean): void {
      this.tested = tested;
    }
  }

  test("clears the whole canvas, draws inside the area and restores the renderer, also on an error", (): void => {
    const areas: Areas = new Areas();
    const area = { x: 150, y: 0, width: 200, height: 100 };
    let drawn: number[] = [];
    drawPictureArea(areas, area, (): void => {
      drawn = [...areas.viewport.toArray(), ...areas.scissor.toArray()];
      assert.equal(areas.tested, true);
    });
    assert.deepEqual(drawn, [150, 0, 200, 100, 150, 0, 200, 100]);
    assert.deepEqual(areas.cleared, [false]);
    assert.throws(
      (): void =>
        drawPictureArea(areas, area, (): never => {
          throw new Error("lost");
        }),
      /lost/u,
    );
    assert.deepEqual(areas.viewport.toArray(), [0, 0, 500, 100]);
    assert.deepEqual(areas.scissor.toArray(), [0, 0, 500, 100]);
    assert.equal(areas.tested, false);
  });

  test("touches nothing for a picture that fills the canvas", (): void => {
    const areas: Areas = new Areas();
    let drawn: number = 0;
    drawPictureArea(areas, null, (): void => {
      ++drawn;
    });
    assert.deepEqual([drawn, areas.cleared.length], [1, 0]);
  });
});
