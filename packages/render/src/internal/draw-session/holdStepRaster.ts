import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * Remember where a renderer draws, and return the call that puts it back: its
 * target with the face and level, its viewport and its scissor.
 *
 * Binding a target selects that target's own rectangle, so the target is bound
 * last. Nothing is bound when nothing changed.
 */
export function holdStepRaster(
  renderer: IAutoMovieRenderDrawScene.IStepRenderer,
): () => void {
  const target: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const face: number | undefined = renderer.getActiveCubeFace?.();
  const level: number | undefined = renderer.getActiveMipmapLevel?.();
  const viewport: THREE.Vector4 | undefined = renderer.getViewport?.(
    new THREE.Vector4(),
  );
  const scissor: THREE.Vector4 | undefined = renderer.getScissor?.(
    new THREE.Vector4(),
  );
  const cut: boolean | undefined = renderer.getScissorTest?.();
  return (): void => {
    let moved: boolean =
      renderer.getRenderTarget() !== target ||
      renderer.getActiveCubeFace?.() !== face ||
      renderer.getActiveMipmapLevel?.() !== level;
    if (
      viewport !== undefined &&
      renderer.getViewport?.(new THREE.Vector4()).equals(viewport) === false
    ) {
      renderer.setViewport?.(viewport);
      moved = true;
    }
    if (
      scissor !== undefined &&
      renderer.getScissor?.(new THREE.Vector4()).equals(scissor) === false
    ) {
      renderer.setScissor?.(scissor);
      moved = true;
    }
    if (cut !== undefined && renderer.getScissorTest?.() !== cut) {
      renderer.setScissorTest?.(cut);
      moved = true;
    }
    if (moved) renderer.setRenderTarget(target, face, level);
  };
}
