import * as THREE from "three";

import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";

/**
 * Own and retire the pictures one placed second is audited in.
 *
 * A picture keeps its storage while its size holds. Both are disposed when `run`
 * returns or throws.
 */
export function withCameraOcclusionScratch<Result>(
  run: (scratch: ICameraOcclusionScratch) => Result,
): Result {
  let isolatedBuffer: Float32Array = new Float32Array(0);
  let wholeBuffer: Float32Array = new Float32Array(0);
  const scratch: ICameraOcclusionScratch = {
    isolated: picture(),
    whole: picture(),
    pixels: (kind: "isolated" | "whole", length: number): Float32Array => {
      if (kind === "isolated") {
        if (isolatedBuffer.length < length)
          isolatedBuffer = new Float32Array(length);
        return isolatedBuffer.length === length
          ? isolatedBuffer
          : isolatedBuffer.subarray(0, length);
      }
      if (wholeBuffer.length < length) wholeBuffer = new Float32Array(length);
      return wholeBuffer.length === length
        ? wholeBuffer
        : wholeBuffer.subarray(0, length);
    },
  };
  const retire: readonly (() => void)[] = [
    (): void => scratch.isolated.dispose(),
    (): void => scratch.whole.dispose(),
  ];
  let result: Result;
  try {
    result = run(scratch);
  } catch (error: unknown) {
    return restoreRenderModeState(retire, { error });
  }
  restoreRenderModeState(retire);
  return result;
}

function picture(): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(1, 1, {
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
    colorSpace: THREE.NoColorSpace,
  });
}
