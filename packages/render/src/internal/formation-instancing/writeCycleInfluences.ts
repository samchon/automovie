import * as THREE from "three";

/**
 * Give each vertex of a flattened piece the rows of the cycle that carry it with their
 * shares, `automovieRows` and `automovieShares`, and take its skin away.
 *
 * A piece without a skin follows the row of its mesh. A skin gives its four strongest
 * joints, whose shares are brought back to a sum of one.
 *
 * @param part The row of the mesh.
 * @param joints The row of the first joint of its skin, or `null`.
 */
export function writeCycleInfluences(
  geometry: THREE.BufferGeometry,
  part: number,
  joints: number | null,
): void {
  const { position, skinIndex, skinWeight }: THREE.NormalBufferAttributes = geometry.attributes;
  const { count }: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = position!;
  const rows: Uint16Array<ArrayBuffer> = new Uint16Array(4 * count);
  const shares: Float32Array<ArrayBuffer> = new Float32Array(4 * count);
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const weights: readonly number[] = joints === null || !skinIndex || !skinWeight
      ? []
      : [0, 1, 2, 3].map((i): number => skinWeight.getComponent(vertex, i));
    const sum: number = weights.reduce((a, b): number => a + b, 0);
    if (sum <= 0) {
      rows[4 * vertex] = part;
      shares[4 * vertex] = 1;
      continue;
    }
    for (const [i, weight] of weights.entries()) {
      if (weight <= 0) continue;
      rows[4 * vertex + i] = joints! + skinIndex!.getComponent(vertex, i);
      shares[4 * vertex + i] = weight / sum;
    }
  }
  for (
    const name of
    ["skinIndex", "skinWeight", "skinRest", "skinSlope", "skinHome", "skinTurn"]
  )
    geometry.deleteAttribute(name);
  geometry.setAttribute("automovieRows", new THREE.BufferAttribute(rows, 4));
  geometry.setAttribute(
    "automovieShares",
    new THREE.BufferAttribute(shares, 4),
  );
}
