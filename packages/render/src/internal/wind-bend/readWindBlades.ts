import { AutoMovieGeometryMath } from "@automovie/geometry";
import type * as THREE from "three";

import type { IWindBlades } from "./IWindBlades";

/**
 * Extract per-vertex anchor (`base`) and `tip` positions for each connected
 * triangle piece whose texture coordinate `v` rises from anchor to tip, as a
 * `blade` shape writes it. The anchor is the middle of the piece's vertices of
 * least `v`, the tip the middle of those of greatest.
 *
 * @reference [ez-tree](https://github.com/dgreenheck/ez-tree) `dcf309bd86`
 *   (`src/lib/tree.js`): the sway of a blade weighed by its texture's `v`
 * @returns The extracted blade attributes, or a reason string when `uv` is
 *   absent or a connected piece has non-increasing `v`.
 */
export function readWindBlades(
  geometry: THREE.BufferGeometry,
): IWindBlades | string {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined =
    geometry.getAttribute("uv");
  if (uv === undefined) return "it has no texture coordinates";
  const count: number = position.count;
  // Union-find over the triangles' corners.
  const root: Int32Array = new Int32Array(count).map(
    (_, i: number): number => i,
  );
  const find = (i: number): number => {
    while (root[i] !== i) {
      const ancestor: number = root[root[i]!]!;
      root[i] = ancestor;
      i = ancestor;
    }
    return i;
  };
  const index: THREE.BufferAttribute | null = geometry.index;
  const corners: number = index === null ? count : index.count;
  for (let i: number = 0; i + 2 < corners; i += 3) {
    const a: number = find(index === null ? i : index.getX(i));
    for (const k of [1, 2]) {
      const b: number = find(index === null ? i + k : index.getX(i + k));
      if (a !== b) root[b] = a;
    }
  }
  const pieces: Map<number, number[]> = new Map();
  for (let i: number = 0; i < count; ++i) {
    const piece: number = find(i);
    const own: number[] | undefined = pieces.get(piece);
    if (own === undefined) pieces.set(piece, [i]);
    else own.push(i);
  }
  const base: Float32Array = new Float32Array(3 * count);
  const tip: Float32Array = new Float32Array(3 * count);
  let reach: number = 0;
  for (const vertices of pieces.values()) {
    let low: number = Infinity;
    let high: number = -Infinity;
    let lowX: number = 0;
    let lowY: number = 0;
    let lowZ: number = 0;
    let lowCount: number = 0;
    let highX: number = 0;
    let highY: number = 0;
    let highZ: number = 0;
    let highCount: number = 0;
    for (const i of vertices) {
      const v: number = uv.getY(i);
      const hitsLow: boolean = v <= low;
      const hitsHigh: boolean = v >= high;
      if (!hitsLow && !hitsHigh) continue;
      const px: number = position.getX(i);
      const py: number = position.getY(i);
      const pz: number = position.getZ(i);
      if (v < low) {
        low = v;
        lowX = px;
        lowY = py;
        lowZ = pz;
        lowCount = 1;
      } else if (v === low) {
        lowX += px;
        lowY += py;
        lowZ += pz;
        ++lowCount;
      }
      if (v > high) {
        high = v;
        highX = px;
        highY = py;
        highZ = pz;
        highCount = 1;
      } else if (v === high) {
        highX += px;
        highY += py;
        highZ += pz;
        ++highCount;
      }
    }
    if (high <= low)
      return `the texture v of a piece of ${vertices.length} vertices does not rise from its anchor to its tip`;
    const from: [number, number, number] = [
      lowX / lowCount,
      lowY / lowCount,
      lowZ / lowCount,
    ];
    const to: [number, number, number] = [
      highX / highCount,
      highY / highCount,
      highZ / highCount,
    ];
    for (const i of vertices) {
      base.set(from, 3 * i);
      tip.set(to, 3 * i);
      reach = Math.max(
        reach,
        AutoMovieGeometryMath.hypot(
          position.getX(i) - from[0],
          position.getY(i) - from[1],
          position.getZ(i) - from[2],
        ),
      );
    }
  }
  return { base, tip, reach };
}
