import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { AutoMovieViewer } from "../index";

describe("AutoMovieViewer.release", (): void => {
  function createRecordingRenderer(): {
    renderer: THREE.WebGLRenderer;
    events: string[];
  } {
    const events: string[] = [];
    const renderer = {
      shadowMap: { enabled: true },
      getRenderTarget: (): null => null,
      renderLists: {
        dispose: (): void => {
          events.push("renderLists.dispose");
        },
      },
      dispose: (): void => {
        events.push("renderer.dispose");
      },
      forceContextLoss: (): void => {
        events.push("renderer.forceContextLoss");
      },
    } as unknown as THREE.WebGLRenderer;
    return { renderer, events };
  }

  test("stops the loop, resets scene shadow targets, and releases the renderer in order", (): void => {
    const { renderer, events } = createRecordingRenderer();
    const scene = new THREE.Scene();
    const light = new THREE.DirectionalLight();
    const target = {
      depthTexture: null,
      dispose: (): void => {
        events.push("shadow.dispose");
      },
    } as unknown as THREE.WebGLRenderTarget;
    light.shadow.map = target;
    scene.add(light);

    AutoMovieViewer.release(renderer, scene, (): void => {
      events.push("stopLoop");
    });

    assert.equal(events[0], "stopLoop");
    assert.ok(events.includes("shadow.dispose"));
    assert.ok(events.includes("renderer.dispose"));
    assert.equal(light.shadow.map, null);
  });

  test("runs every remaining cleanup step even when an earlier step throws", (): void => {
    const { renderer, events } = createRecordingRenderer();
    const scene = new THREE.Scene();
    const light = new THREE.DirectionalLight();
    light.shadow.map = {
      depthTexture: null,
      dispose: (): void => {
        events.push("shadow.dispose");
      },
    } as unknown as THREE.WebGLRenderTarget;
    scene.add(light);

    const stopError = new Error("stop failed");
    assert.throws(
      (): void => {
        AutoMovieViewer.release(renderer, scene, (): void => {
          events.push("stopLoop");
          throw stopError;
        });
      },
      (error: unknown): boolean => error === stopError,
    );

    assert.ok(events.includes("stopLoop"));
    assert.ok(events.includes("shadow.dispose"));
    assert.ok(events.includes("renderer.dispose"));
  });
});
