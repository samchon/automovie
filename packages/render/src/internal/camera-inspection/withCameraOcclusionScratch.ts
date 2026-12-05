import * as THREE from "three";

import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";

/** Own and retire one placed picture's mask resources. */
export function withCameraOcclusionScratch<Result>(
  renderer: THREE.WebGLRenderer,
  run: (scratch: IPictureScratch) => Result,
): Result {
  let target: THREE.WebGLRenderTarget | undefined;
  let white: THREE.MeshBasicMaterial | undefined;
  let black: THREE.MeshBasicMaterial | undefined;
  let bytes: Uint8Array | undefined;
  const scratch: IPictureScratch = {
    renderer,
    masks: (width: number, height: number): IMasks => {
      if (target === undefined)
        target = new THREE.WebGLRenderTarget(width, height, {
          samples: 0,
          depthBuffer: true,
          stencilBuffer: false,
        });
      else if (target.width !== width || target.height !== height) {
        bytes = undefined;
        target.setSize(width, height);
      }
      return {
        target,
        white: (white ??= new THREE.MeshBasicMaterial({
          color: 0xffffff,
          toneMapped: false,
          fog: false,
        })),
        black: (black ??= new THREE.MeshBasicMaterial({
          color: 0x000000,
          toneMapped: false,
          fog: false,
        })),
      };
    },
    readback: (width: number, height: number): Uint8Array =>
      (bytes ??= new Uint8Array(width * height * 4)),
    discardTarget: (): void => {
      const previous: THREE.WebGLRenderTarget | undefined = target;
      target = undefined;
      bytes = undefined;
      previous?.dispose();
    },
  };
  const retire: readonly (() => void)[] = [
    scratch.discardTarget,
    (): void => white?.dispose(),
    (): void => black?.dispose(),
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

interface IPictureScratch {
  renderer: THREE.WebGLRenderer;
  masks(width: number, height: number): IMasks;
  readback(width: number, height: number): Uint8Array;
  discardTarget(): void;
}

interface IMasks {
  target: THREE.WebGLRenderTarget;
  white: THREE.MeshBasicMaterial;
  black: THREE.MeshBasicMaterial;
}
