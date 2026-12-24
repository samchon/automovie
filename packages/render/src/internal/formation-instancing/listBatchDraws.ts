import * as THREE from "three";

/** List the shapes that a multi-draw batch shows, each with its corners and its place in the world. */
export function listBatchDraws(
  batch: THREE.BatchedMesh,
): readonly {
  readonly matrix: THREE.Matrix4;
  readonly range: { readonly start: number; readonly count: number };
}[] {
  const out: {
    readonly matrix: THREE.Matrix4;
    readonly range: { readonly start: number; readonly count: number };
  }[] = [];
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
    const { start, count }: { readonly start: number; readonly count: number } =
      batch.getGeometryRangeAt(batch.getGeometryIdAt(id))!;
    out.push({
      matrix: batch.getMatrixAt(id, new THREE.Matrix4()).premultiply(batch.matrixWorld),
      range: { start, count },
    });
  }
  return out;
}
