import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureDisplaySource } from "./captureDisplaySource";

function renderer(selected: THREE.WebGLRenderTarget | null, log: string[]) {
  return {
    getRenderTarget: (): THREE.WebGLRenderTarget | null => selected,
    resetState: (): void => void log.push("reset"),
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => void log.push(`select ${target}`),
    copyFramebufferToTexture: (texture: THREE.Texture): void => void log.push(`copy ${texture.name}`),
  };
}

describe("captureDisplaySource", (): void => {
  test("resets the state cache, selects the canvas and copies it when the source left the canvas selected", (): void => {
    const log: string[] = [];
    const texture: THREE.FramebufferTexture = new THREE.FramebufferTexture(1, 1);
    texture.name = "source";
    captureDisplaySource(renderer(null, log), texture);
    assert.deepEqual(log, ["reset", "select null", "copy source"]);
  });

  test("refuses a source that left a render target selected, copying nothing", (): void => {
    const log: string[] = [];
    assert.throws(
      () => captureDisplaySource(renderer(new THREE.WebGLRenderTarget(1, 1), log), new THREE.FramebufferTexture(1, 1)),
      /^Error: A display source callback must leave the default framebuffer selected\.$/,
    );
    assert.deepEqual(log, []);
  });
});
