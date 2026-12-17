import type { IAutoMovieConstructionRealization } from "@automovie/interface";
import assert from "node:assert/strict";

/** Require actual skin triangles connected to the torso along emitted edges. */
export function checkRecoverySkin(
  mesh: IAutoMovieConstructionRealization.IMesh,
): void {
  const required = new Set(["trunk", "nose"]);
  for (const side of ["left", "right"])
    required.add(`auricle.${side}`).add(`finger.${side}.ring`).add(`foot.${side}`);

  // Bucket corners by raw vertex. The original construction shares seam
  // indices, even where adjacent faces use different surface charts.
  const { positions, indices, coordinates, owners } = mesh;
  const first = new Int32Array(positions.length / 3).fill(-1);
  const next = new Int32Array(indices.length);
  const seen = new Uint8Array(indices.length / 3);
  const queue = new Int32Array(seen.length);
  const missing = new Set(required);
  let end = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i]!;
    const b = 3 * indices[i + 1]!;
    const c = 3 * indices[i + 2]!;
    const x = positions[b]! - positions[a]!;
    const y = positions[b + 1]! - positions[a + 1]!;
    const z = positions[b + 2]! - positions[a + 2]!;
    const u = positions[c]! - positions[a]!;
    const v = positions[c + 1]! - positions[a + 1]!;
    const w = positions[c + 2]! - positions[a + 2]!;
    const twiceArea = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u);
    if (!Number.isFinite(twiceArea) || twiceArea === 0) {
      seen[i / 3] = 1;
      continue;
    }
    for (let j = i; j < i + 3; ++j) {
      const vertex: number = indices[j]!;
      next[j] = first[vertex]!;
      first[vertex] = j;
    }
    // A named owner or a lone trim vertex cannot witness a surface.
    const owner: number = coordinates[a]!;
    if (coordinates[b] !== owner || coordinates[c] !== owner) continue;
    const name: string = owners[owner]!;
    if (!required.has(name)) continue;
    missing.delete(name);
    if (name === "trunk" && end === 0) {
      queue[end++] = i;
      seen[i / 3] = 1;
    }
  }
  assert.deepEqual([...missing], [], "Missing indexed skin triangles");

  // Traverse only nondegenerate triangles sharing both edge endpoints.
  // Pre-trim domain loops and equal chain names establish no connection.
  for (let cursor = 0; cursor < end; ++cursor) {
    const i: number = queue[cursor]!;
    for (let j = i; j < i + 3; ++j) {
      const other: number = indices[j === i + 2 ? i : j + 1]!;
      for (let k = first[indices[j]!]!; k !== -1; k = next[k]!) {
        const face = Math.floor(k / 3);
        if (seen[face]) continue;
        const start = 3 * face;
        if (
          indices[start] !== other &&
          indices[start +
          1] !== other &&
          indices[start +
          2] !== other
        )
          continue;
        seen[face] = 1;
        queue[end++] = start;
      }
    }
  }
  const detached = new Set<string>();
  for (let i = 0; i < indices.length; i += 3) {
    if (seen[i / 3]) continue;
    const owner: number = coordinates[3 * indices[i]!]!;
    const name: string = owners[owner]!;
    if (
      required.has(name) &&
      coordinates[3 *
      indices[i +
      1]!] === owner &&
      coordinates[3 *
      indices[i +
      2]!] === owner
    )
      detached.add(name);
  }
  assert.deepEqual([...detached], [], "Detached recovery surfaces");
}
