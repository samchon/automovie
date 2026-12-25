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
  const scratch: ICameraOcclusionScratch = {
    isolated: picture(),
    whole: picture(),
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
