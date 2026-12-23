import * as THREE from "three";

import { drawWithStrands } from "../strand-coverage/drawWithStrands";
import type { IDisplayCompositor } from "./IDisplayCompositor";
import { renderCrossDissolveFrames } from "./renderCrossDissolveFrames";

/**
 * Cross-dissolve two beauty poses of one scene through a caller's compositor.
 *
 * An optional `renderHalf` wraps each draw. Structural guide products select
 * their dominant layer before rendering and never use this beauty compositor.
 *
 * @param renderer The renderer both halves draw with.
 * @param compositor The caller's compositor.
 * @param scene The scene both poses place.
 * @param camera The camera both halves draw through.
 * @param poseOutgoing Places the outgoing pose.
 * @param poseIncoming Places the incoming pose.
 * @param alpha The incoming half's weight, in [0, 1].
 * @param renderHalf Wraps each half's draw, for example to own reversible
 *   source-local renderer configuration.
 * @throws When `alpha` is outside [0, 1].
 */
export function renderCrossDissolve(
  renderer: THREE.WebGLRenderer,
  compositor: IDisplayCompositor,
  scene: THREE.Scene,
  camera: THREE.Camera,
  poseOutgoing: () => void,
  poseIncoming: () => void,
  alpha: number,
  renderHalf: (render: () => void) => void = (render: () => void): void =>
    render(),
): void {
  function draw(): void {
    drawWithStrands(scene, (): void => renderer.render(scene, camera));
  }
  return renderCrossDissolveFrames(
    renderer,
    compositor,
    (): void => {
      poseOutgoing();
      renderHalf(draw);
    },
    (): void => {
      poseIncoming();
      renderHalf(draw);
    },
    alpha,
  );
}
