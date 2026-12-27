import { AutoMovieRenderStyle } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import { mountDisplay } from "./mountDisplay";

/** Only the browser's drawing device is absent. All else of the mount is what a viewer runs. */
const createDevice = (): THREE.WebGLRenderer => ({
  getPixelRatio: (): number => 1,
  getSize: (out: THREE.Vector2): THREE.Vector2 => out.set(320, 240),
  getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 320, 240),
  setDrawingBufferSize: (): void => {},
  setTransparentSort: (): void => {},
  getRenderTarget: (): null => null,
  dispose: (): void => {},
}) as unknown as THREE.WebGLRenderer;

test("a mounted display follows style edits and leaves explicit producer draws alone", (): void => {
  let frame: FrameRequestCallback;
  vi.stubGlobal("requestAnimationFrame", (next: FrameRequestCallback): number => {
    frame = next;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", (): void => {});
  try {
    for (const [camera, mesh] of [
      [new THREE.PerspectiveCamera(), new THREE.Mesh(
        new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(),
      )],
      [new THREE.OrthographicCamera(), new THREE.Mesh(
        new THREE.SphereGeometry(), new THREE.MeshPhongMaterial(),
      )],
    ] as const) {
      const canvas = { clientWidth: 320, clientHeight: 240 } as HTMLCanvasElement;
      const scene: THREE.Scene = new THREE.Scene();
      scene.add(mesh);
      const original: THREE.Material = mesh.material;
      const worn: THREE.Material[] = [];
      const finished: number[] = [];
      let explicit: boolean = false;
      const handle: AutoMovieViewer.IHandle = mountDisplay(
        createDevice(), canvas, scene, camera, (): boolean => explicit,
        { pixelRatio: 1, onDrawn: ({ index }): void => { finished.push(index); } },
      );
      const gl: THREE.WebGLRenderer = handle.renderer;
      gl.toneMappingExposure = 0.75;
      gl.render = (): void => {
        assert.equal(gl.toneMappingExposure, 0.75);
        worn.push(mesh.material);
      };
      try {
        frame!(0);
        AutoMovieRenderStyle.bind(scene, {
          type: "cartoon", steps: 2, line: null,
          shadow: { r: 0.2, g: 0.2, b: 0.2, a: null, hex: null },
        });
        frame!(10);
        explicit = true;
        frame!(20);
        explicit = false;
        AutoMovieRenderStyle.bind(scene, null);
        frame!(30);
        assert.deepEqual(finished, [0, 1, 2, 3]);
        assert.equal(worn.length, 3);
        assert.equal(worn[0], original);
        assert.notEqual(worn[1], original);
        assert.equal(worn[2], original);
        assert.equal(mesh.material, original);
      } finally {
        handle.stop();
        mesh.geometry.dispose();
        original.dispose();
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a renderer that refuses sorting is released with the original failure first", () => {
  const device = createDevice();
  const sort = new Error("sort"), release = new Error("release");
  device.setTransparentSort = () => { throw sort; };
  device.dispose = () => { throw release; };
  assert.throws(() => mountDisplay(device, {} as HTMLCanvasElement, new THREE.Scene(),
    new THREE.PerspectiveCamera(), () => false), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [sort, release]);
    return true;
  });
});
