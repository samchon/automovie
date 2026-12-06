import * as THREE from "three";

import type { IDisplayCompositor } from "./IDisplayCompositor";
import { isDisplayBlendWeight } from "./isDisplayBlendWeight";
import { renderDisplayComposite } from "./renderDisplayComposite";
import { resizeDisplayCompositor } from "./resizeDisplayCompositor";

/**
 * Combine two independently resolved display frames with complementary byte
 * weights. Each callback owns its scene's tone and exposure. The compositor
 * independently attempts restoration of the selected destination, canvas
 * backing and clear state; failed native restoration cannot guarantee their
 * survival. Highp Float32 scalar thresholds permit one opaque byte of rounding
 * versus Float64 delivery; endpoints and identical opaque sources retain
 * identity. Low-alpha premultiplied canvas extraction is a presentation
 * product; capture an unassociated target for transparent straight RGBA
 * delivery.
 *
 * The numerical contribution is the documented opaque highp Float32 byte bound.
 * It does not certify an unobserved device precision profile or reinterpret
 * low-alpha canvas presentation as straight delivery.
 *
 * The caller owns the compositor: it is resized to the drawing buffer here and
 * released by its owner, so no state outlives the call on this side.
 */
export function renderCrossDissolveFrames(
  renderer: THREE.WebGLRenderer,
  compositor: IDisplayCompositor,
  renderOutgoing: () => void,
  renderIncoming: () => void,
  alpha: number,
): void {
  if (!isDisplayBlendWeight(alpha))
    throw new Error("Cross-dissolve alpha must be inside [0, 1].");
  const size: THREE.Vector2 = renderer.getDrawingBufferSize(
    new THREE.Vector2(),
  );
  resizeDisplayCompositor(compositor, size.x, size.y);
  renderDisplayComposite(
    compositor,
    renderer,
    renderOutgoing,
    renderIncoming,
    alpha,
  );
}
