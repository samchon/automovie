import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { preparePlacedScene } from "./preparePlacedScene";

describe("preparePlacedScene", (): void => {
  /** The renderer state a step can leave changed. */
  class Raster implements IAutoMovieRenderDrawScene.IStepRenderer {
    public target: THREE.WebGLRenderTarget | null = null;
    public face: number = 0;
    public readonly viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 640, 360);
    public readonly scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 640, 360);
    public scissorTest: boolean = false;
    public binds: number = 0;

    public getRenderTarget(): THREE.WebGLRenderTarget | null {
      return this.target;
    }

    public setRenderTarget(
      target: THREE.WebGLRenderTarget | null,
      face: number = 0,
    ): void {
      ++this.binds;
      this.target = target;
      this.face = face;
    }

    public getActiveCubeFace(): number {
      return this.face;
    }

    public getViewport(target: THREE.Vector4): THREE.Vector4 {
      return target.copy(this.viewport);
    }

    public setViewport(value: THREE.Vector4 | number): void {
      if (value instanceof THREE.Vector4) this.viewport.copy(value);
    }

    public getScissor(target: THREE.Vector4): THREE.Vector4 {
      return target.copy(this.scissor);
    }

    public setScissor(value: THREE.Vector4 | number): void {
      if (value instanceof THREE.Vector4) this.scissor.copy(value);
    }

    public getScissorTest(): boolean {
      return this.scissorTest;
    }

    public setScissorTest(value: boolean): void {
      this.scissorTest = value;
    }
  }

  function step(
    id: string,
    run: (renderer: Raster, seconds: number) => void,
  ): IAutoMovieRenderDrawScene.IPlacedStep<Raster> {
    return { id, phase: "prepare", disturbedBy: 0, run };
  }

  test("runs each step at the second and puts the raster back after it", (): void => {
    const renderer: Raster = new Raster();
    const mirror: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(8, 8);
    const seen: [string, number, number, boolean][] = [];
    function draw(id: string): (renderer: Raster, seconds: number) => void {
      return (given: Raster, seconds: number): void => {
        seen.push([id, seconds, given.viewport.z, given.target === null]);
        given.setRenderTarget(mirror, 3);
        given.viewport.set(0, 0, 8, 8);
        given.scissor.set(1, 1, 2, 2);
        given.scissorTest = true;
      };
    }
    const skipped: readonly string[] = preparePlacedScene(
      {
        placedSteps: [step("mirror", draw("mirror"))],
        beforeDraw: draw("beforeDraw"),
      },
      renderer,
      0.75,
    );
    assert.deepEqual(skipped, []);
    assert.deepEqual(seen, [
      ["mirror", 0.75, 640, true],
      ["beforeDraw", 0.75, 640, true],
    ]);
    assert.deepEqual(
      [renderer.target, renderer.face, renderer.viewport.z, renderer.scissor.w],
      [null, 0, 640, 360],
    );
    assert.equal(renderer.scissorTest, false);
    mirror.dispose();
  });

  test("puts the raster back when a step throws", (): void => {
    const renderer: Raster = new Raster();
    const mirror: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(8, 8);
    assert.throws(
      (): unknown =>
        preparePlacedScene(
          {
            placedSteps: [
              step("mirror", (given: Raster): void => {
                given.setRenderTarget(mirror);
                throw new Error("no mirror");
              }),
            ],
          },
          renderer,
          0,
        ),
      /no mirror/u,
    );
    assert.equal(renderer.target, null);
    mirror.dispose();
  });

  test("binds nothing for a step that left the raster alone", (): void => {
    const renderer: Raster = new Raster();
    preparePlacedScene(
      { placedSteps: [step("texture", (): void => {})] },
      renderer,
      0,
    );
    assert.equal(renderer.binds, 0);
  });

  test("names the steps left out without a renderer", (): void => {
    let ran: number = 0;
    const count = (): void => {
      ++ran;
    };
    assert.deepEqual(
      preparePlacedScene<Raster>(
        { placedSteps: [step("mirror", count)], beforeDraw: count },
        null,
        0,
      ),
      ["mirror", "beforeDraw"],
    );
    assert.equal(ran, 0);
  });
});
