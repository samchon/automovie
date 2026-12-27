import * as THREE from "three";

import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isMesh } from "../three-kinds/isMesh";
import { MASK_EDGE_UNIFORM } from "./MASK_EDGE_UNIFORM";
import { softenMaskEdge } from "./softenMaskEdge";

/**
 * Draw a beauty picture whose masked surfaces, such as cards of hair and leaves,
 * cover the samples of an edge pixel by their share of it.
 *
 * A target without samples has nothing to share, and over a transparent clear the
 * samples cannot tell their coverage apart from their alpha. Both keep the hard
 * cut, which the guide passes always draw.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function drawWithMaskEdges(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  draw: () => void,
  shown?: readonly THREE.Object3D[],
): void {
  if (
    scene.overrideMaterial !== null ||
    !sharesSamples(renderer as Partial<THREE.WebGLRenderer>, scene)
  ) {
    draw();
    return;
  }
  for (const object of shown ?? listShownObjects(scene))
    if (isMesh(object))
      for (const material of [object.material].flat()) softenMaskEdge(material);
  const prior: number = MASK_EDGE_UNIFORM.value;
  try {
    MASK_EDGE_UNIFORM.value = 1;
    draw();
  } finally {
    MASK_EDGE_UNIFORM.value = prior;
  }
}

/** Whether the current target has samples, and is opaque before the draw. */
function sharesSamples(
  renderer: Partial<
    Pick<
      THREE.WebGLRenderer,
      "getRenderTarget" | "getContextAttributes" | "getClearAlpha"
    >
  >,
  scene: THREE.Scene,
): boolean {
  const target: THREE.WebGLRenderTarget | null | undefined =
    renderer.getRenderTarget?.();
  const sampled: boolean =
    target === null
      ? renderer.getContextAttributes?.()?.antialias === true
      : target !== undefined && target.samples > 0;
  return (
    sampled && (scene.background !== null || renderer.getClearAlpha?.() === 1)
  );
}
