import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { listPhotoMeshEdges } from "./listPhotoMeshEdges";
import { measurePhotoOutline } from "./measurePhotoOutline";
import { projectPhotoSubject } from "./projectPhotoSubject";

/** Reference brute-force linear scan for exact parity verification. */
function referenceMeasureOutline(
  camera: IPhotoSubjectView.ICamera,
  positions: Float32Array,
  indices: Uint32Array,
  points: readonly Readonly<AutoMovieVector2Tuple>[],
): number[] {
  const edges = listPhotoMeshEdges(indices);
  const vertexCount: number = positions.length / 3;
  const projected: AutoMovieVector2Tuple[] = [];
  for (let v: number = 0; v < vertexCount; v++) {
    const p = projectPhotoSubject(camera, [
      positions[v * 3]!,
      positions[v * 3 + 1]!,
      positions[v * 3 + 2]!,
    ]);
    assert.ok(p !== null);
    projected.push(p);
  }
  const sides: number[] = [];
  for (let t: number = 0; t < indices.length; t += 3) {
    const a = projected[indices[t]!]!;
    const b = projected[indices[t + 1]!]!;
    const c = projected[indices[t + 2]!]!;
    sides.push(
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    );
  }
  const rims: {
    ax: number;
    ay: number;
    dx: number;
    dy: number;
    len: number;
    sign: number;
  }[] = [];
  for (const edge of edges) {
    let sign: number = 0;
    let mixed: boolean = false;
    for (const face of edge.faces) {
      const s: number = sides[face]!;
      if (s === 0) continue;
      const cur: number = s > 0 ? 1 : -1;
      if (sign === 0) sign = cur;
      else if (sign !== cur) {
        mixed = true;
        break;
      }
    }
    if (mixed || sign === 0) continue;
    const a = projected[edge.from]!;
    const b = projected[edge.to]!;
    const len: number = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len === 0) continue;
    rims.push({
      ax: a[0],
      ay: a[1],
      dx: (b[0] - a[0]) / len,
      dy: (b[1] - a[1]) / len,
      len,
      sign,
    });
  }
  assert.ok(rims.length > 24, `expected >24 rim edges, got ${rims.length}`);
  return points.map(([x, y]): number => {
    let nearest: number = Infinity;
    let signed: number = 0;
    for (const rim of rims) {
      const u: number = x - rim.ax;
      const v: number = y - rim.ay;
      const along: number = u * rim.dx + v * rim.dy;
      const across: number = u * rim.dy - v * rim.dx;
      const beyond: number =
        along < 0 ? along : along > rim.len ? along - rim.len : 0;
      const dist: number = across * across + beyond * beyond;
      if (dist < nearest) {
        nearest = dist;
        signed = rim.sign * across;
      }
    }
    return signed;
  });
}

describe("measurePhotoOutline", (): void => {
  test("2D spatial grid matches brute-force linear scan for rimCount > 24 including exterior, multi-cell edges and ties", (): void => {
    // Closed N-gon flat disc (fan of N triangles facing +Z) with one long chord
    // extension so we get > 60 rim edges including edges spanning multiple grid cells.
    const sides: number = 64;
    const positions: number[] = [0, 0, 0];
    for (let i: number = 0; i < sides; i++) {
      const angle: number = (2 * Math.PI * i) / sides;
      // Stretch along X to create elongated edges spanning multiple grid cells.
      const rx: number = i % 16 === 0 ? 1.8 : 1.0;
      positions.push(rx * Math.cos(angle), Math.sin(angle), 0);
    }
    const indices: number[] = [];
    for (let i: number = 0; i < sides; i++) {
      const a: number = 1 + i;
      const b: number = 1 + ((i + 1) % sides);
      indices.push(0, a, b);
    }
    const posArr: Float32Array = Float32Array.from(positions);
    const idxArr: Uint32Array = Uint32Array.from(indices);
    const edges = listPhotoMeshEdges(idxArr);
    const camera: IPhotoSubjectView.ICamera = {
      type: "parallel",
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      scale: 100,
      offset: [250, 250],
    };

    const queries: AutoMovieVector2Tuple[] = [
      // Exact centre (equidistant tie across symmetric polygon edges)
      [250, 250],
      // Deep interior
      [280, 260],
      [210, 230],
      // On boundary & near spikes
      [430, 250],
      [250, 350],
      // Far exterior in all quadrants (forces multi-ring expansion past grid bounds)
      [0, 0],
      [600, 500],
      [-100, 250],
      [250, -150],
      [500, 10],
      // Near elongated multi-cell edges
      [390, 270],
      [340, 315],
      [110, 240],
    ];

    const expected: number[] = referenceMeasureOutline(
      camera,
      posArr,
      idxArr,
      queries,
    );
    const actual: number[] | null = measurePhotoOutline(
      camera,
      { positions: posArr, indices: idxArr },
      edges,
      queries,
    );
    assert.ok(actual !== null);
    assert.equal(actual.length, expected.length);
    for (let i: number = 0; i < expected.length; i++) {
      assert.ok(
        Math.abs(actual[i]! - expected[i]!) <= 1e-12,
        `query ${i} mismatch: actual=${actual[i]} expected=${expected[i]}`,
      );
    }
  });
});
