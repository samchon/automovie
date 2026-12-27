import { centralProfileWidth } from "../../src/internal/photo-runtime/photo-fit/centralProfileWidth";

/**
 * Measure orthographic silhouette runs as fractions of standing height.
 *
 * Supply aligned XYZ metres with Z up and a body-only triangle or quad mesh.
 * Quads use the diagonal joining corners 0 and 2. Levels increase from soles
 * to crown, excluding both.
 * All front widths precede all side depths. A missing run invalidates the sample.
 *
 * Use the half-open crossings of AutoMovieGeometryMeshExtract.outline. The bank
 * needs only projections, so bin each vertex once for all parallel planes
 * and emit intervals directly without building the contour graph.
 */
export function measureMpfb(
  vertices: Float64Array,
  faces: readonly (readonly number[])[],
  levels: readonly number[],
): number[] {
  let floor: number = Infinity;
  let crown: number = -Infinity;
  for (let i: number = 0; i < vertices.length; i += 3) {
    floor = Math.min(floor, vertices[i + 2]!);
    crown = Math.max(crown, vertices[i + 2]!);
  }
  const height: number = crown - floor;
  // Detects arithmetic overflow in mesh stature span.
  if (height <= 0 || height === Infinity)
    throw new Error("Expected positive finite MPFB stature");
  const cuts: number[] = [];
  let previous: number = floor;
  for (const level of levels) {
    const cut: number = floor + level * height;
    if (cut <= previous || cut >= crown)
      throw new Error("Expected distinct ascending levels between soles and crown");
    cuts.push(cut);
    previous = cut;
  }

  // The bin is the first plane strictly above the vertex.
  const bins: Uint32Array = new Uint32Array(vertices.length / 3);
  for (let v: number = 0; v < bins.length; ++v) {
    const z: number = vertices[v * 3 + 2]!;
    let lo: number = 0;
    let hi: number = cuts.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (cuts[mid]! <= z) lo = mid + 1;
      else hi = mid;
    }
    bins[v] = lo;
  }
  const rows: IRun[][] = Array.from(
    { length: 2 * cuts.length },
    (): IRun[] => [],
  );
  for (const face of faces) {
    if (face.length !== 3 && face.length !== 4)
      throw new Error("Expected MPFB triangles or quads");
    for (const v of face)
      if (bins[v] === undefined)
        throw new Error("Invalid MPFB body vertex index");
    triangle(face[0]!, face[1]!, face[2]!);
    if (face.length === 4) triangle(face[0]!, face[2]!, face[3]!);
  }
  return rows.map((runs: IRun[], i: number): number => {
    const width: number | null = centralProfileWidth(runs);
    const ratio: number = (width ?? 0) / height;
    // Detects arithmetic overflow in the normalized silhouette width ratio.
    if (ratio <= 0 || ratio === Infinity)
      throw new Error(`Missing or invalid MPFB silhouette width at row ${i}`);
    return ratio;
  });

  function triangle(a: number, b: number, c: number): void {
    if (bins[a] === bins[b] && bins[b] === bins[c]) return;
    if (bins[a]! > bins[b]!) [a, b] = [b, a];
    if (bins[b]! > bins[c]!) [b, c] = [c, b];
    if (bins[a]! > bins[b]!) [a, b] = [b, a];
    for (let i: number = bins[a]!; i < bins[c]!; ++i) {
      // The long edge always crosses. The middle vertex picks the second
      // edge. Interpolate upwards on both faces sharing an edge so their
      // projected intervals touch exactly, including at an upper vertex.
      const z: number = cuts[i]!;
      const low: number = 3 * a;
      const high: number = 3 * c;
      const from: number = i < bins[b]! ? low : 3 * b;
      const to: number = i < bins[b]! ? 3 * b : high;
      const t: number = (z -
        vertices[low +
        2]!) /
        (vertices[high +
        2]! -
        vertices[low +
        2]!);
      const u: number = (z -
        vertices[from +
        2]!) /
        (vertices[to +
        2]! -
        vertices[from +
        2]!);
      for (let axis: number = 0; axis < 2; ++axis) {
        const x: number = vertices[low + axis]!;
        const y: number = vertices[from + axis]!;
        project(
          rows[i + axis * cuts.length]!,
          t === 1
            ? vertices[high + axis]!
            : x + t * (vertices[high + axis]! - x),
          u === 1 ? vertices[to + axis]! : y + u * (vertices[to + axis]! - y),
        );
      }
    }
  }
}

interface IRun {
  left: number;
  right: number;
}

/** Merge one projected segment into the sorted, disjoint foreground runs. */
function project(runs: IRun[], a: number, b: number): void {
  // Detects arithmetic overflow in edge-plane crossing interpolation.
  if (Math.abs(a) === Infinity || Math.abs(b) === Infinity)
    throw new Error("Non-finite MPFB section crossing");
  if (a === b) return;
  const left: number = Math.min(a, b);
  const right: number = Math.max(a, b);
  let i: number = 0;
  while (i < runs.length && runs[i]!.right < left) ++i;
  const run: IRun | undefined = runs[i];
  if (!run || right < run.left) {
    runs.splice(i, 0, { left, right });
    return;
  }
  run.left = Math.min(run.left, left);
  run.right = Math.max(run.right, right);
  while (i + 1 < runs.length && runs[i + 1]!.left <= run.right) {
    run.right = Math.max(run.right, runs[i + 1]!.right);
    runs.splice(i + 1, 1);
  }
}
