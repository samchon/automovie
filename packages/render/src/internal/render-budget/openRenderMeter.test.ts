import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderMeasurePictureProps } from "../../renderBudgetPreflight/IAutoMovieRenderMeasurePictureProps";
import { measureRenderPicture } from "./measureRenderPicture";

type Renderer = IAutoMovieRenderMeasurePictureProps<unknown>["renderer"];

/** A renderer that counts twelve triangles for each object it submits. */
function counting(): Renderer {
  const render = { calls: 0, triangles: 0, lines: 0, points: 0, frame: 0 };
  const info = {
    autoReset: true,
    render,
    reset: (): void => {
      render.calls = 0;
      render.triangles = 0;
    },
  };
  return {
    info,
    properties: { get: (): object => ({}) },
    renderBufferDirect: (): void => {
      ++render.calls;
      render.triangles += 12;
    },
  } as unknown as Renderer;
}

function submit(renderer: Renderer, object: THREE.Object3D): void {
  (renderer.renderBufferDirect as (...args: unknown[]) => void)(null, null, null, null, object, null);
}

test("sums every pass of a picture and divides it among the drawn objects", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const [crate, lid] = ["crate", "lid"].map((name: string): THREE.Mesh => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.name = name;
    scene.add(mesh);
    return mesh;
  });
  const renderer: Renderer = counting();
  const before: Renderer["renderBufferDirect"] = renderer.renderBufferDirect;
  const { output, costs } = measureRenderPicture({
    renderer,
    scene,
    draw: (): string => {
      submit(renderer, crate!);
      submit(renderer, lid!);
      submit(renderer, crate!);
      return "drawn";
    },
  });
  assert.equal(output, "drawn");
  const named = (name: string): IAutoMovieRenderCost => costs.find((cost) => cost.name === name)!;
  assert.equal(named("drawCalls").value, 3);
  assert.equal(named("triangles").value, 36);
  assert.deepEqual(named("triangles").owners!.map(({ value }) => value), [24, 12]);
  // Nobody recorded the context, and nobody asked the GPU.
  assert.equal(named("textureBytes").value, null);
  assert.equal(named("gpuTime").value, null);
  assert.equal(renderer.renderBufferDirect, before);
  assert.equal(renderer.info.autoReset, true);
});

describe("a picture that fails", (): void => {
  test("gives the renderer back as it was", (): void => {
    const renderer: Renderer = counting();
    const before: Renderer["renderBufferDirect"] = renderer.renderBufferDirect;
    assert.throws((): unknown =>
      measureRenderPicture({
        renderer,
        scene: new THREE.Scene(),
        draw: (): never => {
          throw new Error("lost");
        },
      }),
    );
    assert.equal(renderer.renderBufferDirect, before);
    assert.equal(renderer.info.autoReset, true);
  });
});
