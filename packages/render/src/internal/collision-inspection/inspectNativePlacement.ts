import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { Object3D } from "three";

import { inspectNode } from "./inspectNode";

/**
 * Report every visible displayed node and the delivery camera whose active
 * placement cannot be drawn.
 *
 * A node's active authority is its `matrixWorld` when that is not updated
 * automatically, else its `matrix` when that is not, else its position,
 * quaternion and scale. When the authority is valid, the displayed
 * `matrixWorld` the host settled is checked on its own, since a corrupt
 * ancestor can break it. Each finding names the node by
 * `AutoMovieRenderInspectionPath.entityPathOf`, so two same-named nodes never share an
 * identity, and the camera as `camera`.
 *
 * @param scene The settled scene; its visible nodes are inspected.
 * @param camera The delivery camera, inspected once whether or not it is in the
 *   scene.
 * @param findings Receives one finding per failed field.
 */
export function inspectNativePlacement(
  scene: Object3D,
  camera: Object3D,
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
): void {
  scene.traverseVisible((object: Object3D): void => {
    if (object !== camera) inspectNode(scene, object, false, findings);
  });
  inspectNode(scene, camera, true, findings);
}
