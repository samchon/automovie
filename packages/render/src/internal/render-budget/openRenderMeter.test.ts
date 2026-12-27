import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderMeasurePictureProps } from "../../renderBudgetPreflight/IAutoMovieRenderMeasurePictureProps";
import { REPEAT_BATCHES } from "../repeat-batching/REPEAT_BATCHES";
import type { IPictureBudget } from "./IPictureBudget";
import { measureRenderPicture } from "./measureRenderPicture";
import { openPictureBudget } from "./openPictureBudget";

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

test("a budget names the owners of a cost over its limit alone", async (): Promise<void> => {
  const scene: THREE.Scene = new THREE.Scene();
  const crate: THREE.Mesh = new THREE.Mesh();
  crate.name = "crate";
  scene.add(crate);
  let read: number = 0;
  Object.defineProperty(crate, "name", {
    get: (): string => {
      ++read;
      return "crate";
    },
  });
  const messages = async (maximum: number): Promise<string[]> => {
    const renderer: Renderer = counting();
    const budget: IPictureBudget = openPictureBudget({
      renderer,
      scene,
      context: {} as WebGL2RenderingContext,
      limits: [{ cost: "triangles", maximum }],
    });
    budget.draw((): void => submit(renderer, crate));
    const { findings } = await budget.judge(undefined, "frame", { filmTime: 0 });
    return findings.map(({ message }): string => message);
  };
  assert.deepEqual(await messages(12), []);
  assert.equal(read, 0);
  assert.match((await messages(11))[0]!, /crate 12/u);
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

test("each use of a pooled batch keeps the name it had at submission", () => {
  const renderer = counting();
  const batch = new THREE.Mesh();
  REPEAT_BATCHES.add(batch);
  const { costs } = measureRenderPicture({
    renderer, scene: new THREE.Scene(),
    draw(): void {
      for (const name of ["front", "rear", "front"]) {
        batch.name = name;
        submit(renderer, batch);
        batch.name = "";
      }
    },
  });
  assert.deepEqual(costs.find(({ name }) => name === "triangles")!.owners!.map(
    ({ name, value }) => [name, value],
  ), [["front", 24], ["rear", 12]]);
});
