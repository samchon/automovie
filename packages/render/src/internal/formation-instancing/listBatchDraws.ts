import * as THREE from "three";

import type { IBatchDraw } from "./IBatchDraw";

/** List the shapes that a multi-draw batch shows, each with its corners and its place in the world. */
export function listBatchDraws(
  batch: THREE.BatchedMesh,
): readonly IBatchDraw[] {
  const out: IBatchDraw[] = [];
  const color: THREE.Color = new THREE.Color();
  let left: number = batch.instanceCount;
  for (let id: number = 0; left > 0 && id < batch.maxInstanceCount; ++id) {
    let visible: boolean;
    try {
      visible = batch.getVisibleAt(id);
    } catch {
      // The id of a placement that was deleted, which the batch has no question for.
      continue;
    }
    --left;
    if (!visible) continue;
    const { start, count }: IBatchDraw["range"] =
      batch.getGeometryRangeAt(batch.getGeometryIdAt(id))!;
    const { r, g, b }: THREE.Color = batch.getColorAt(id, color);
    out.push({
      matrix: batch.getMatrixAt(id, new THREE.Matrix4()).premultiply(
        batch.matrixWorld,
      ),
      range: { start, count },
      tinted: r !== 1 || g !== 1 || b !== 1,
    });
  }
  return out;
}
