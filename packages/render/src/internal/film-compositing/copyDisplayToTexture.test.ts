import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyDisplayToTexture } from "./copyDisplayToTexture";

describe("copyDisplayToTexture", (): void => {
  test("resets the state cache and selects the canvas before copying it, whatever target was selected", (): void => {
    const log: string[] = [];
    const texture: THREE.FramebufferTexture = new THREE.FramebufferTexture(1, 1);
    copyDisplayToTexture(
      {
        resetState: (): void => void log.push("reset"),
        setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => void log.push(`select ${target}`),
        copyFramebufferToTexture: (copied: THREE.Texture): void => void log.push(copied === texture ? "copy" : "other"),
      },
      texture,
    );
    assert.deepEqual(log, ["reset", "select null", "copy"]);
  });
});
