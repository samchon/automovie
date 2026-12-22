import { FLOW_DEPTH_RATIO } from "./FLOW_DEPTH_RATIO";
import { FLOW_UNKNOWN } from "./FLOW_UNKNOWN";
import type { IFlowFrame } from "./IFlowFrame";
import type { IFlowSurface } from "./IFlowSurface";

/**
 * The forward optical flow from one placed second to the next: for every pixel
 * of `now`, how far in pixels the surface point its centre shows moves on
 * screen by `next`, `x` right and `y` down, interleaved per pixel in raster
 * order, as the Middlebury `.flo` format stores it.
 *
 * The point keeps its triangle and perspective-correct weights, so it moves
 * with the surface however the surface deforms, and both positions are read
 * by the same arithmetic, so a point that does not move gets exactly zero.
 * Where no flow is known both components are {@link FLOW_UNKNOWN}, never a
 * filled value: a pixel that shows nothing or no CPU-readable surface; a
 * surface whose path two drawn objects share, or whose connectivity or drawn
 * ranges change, or which `next` does not draw; a point that leaves the
 * camera's view volume or turns its drawn side away; a cut to another shot;
 * and a point `next` hides. Hiding follows Kubric's
 * `estimate_occlusion_by_depth_and_segment` (`challenges/point_tracking/dataset.py`,
 * Apache-2.0, commit 63243f347584f034020a022cbb6258b201940ed4): of the four
 * pixel centres around the moved point, the farthest drawn depth is nearer
 * than the point's own depth times {@link FLOW_DEPTH_RATIO}, or none of them
 * shows the point's own surface.
 */
export function measureForwardFlow(
  now: IFlowFrame,
  next: IFlowFrame,
): Float32Array {
  const { width, height }: IFlowFrame = now;
  const flow: Float32Array = new Float32Array(width * height * 2).fill(
    FLOW_UNKNOWN,
  );
  if (
    now.shot !== next.shot ||
    next.width !== width ||
    next.height !== height
  )
    return flow;
  const nextPaths: ReadonlyMap<string, number> = unique(next.surfaces);
  const nowPaths: ReadonlyMap<string, number> = unique(now.surfaces);
  // The matched surface in `next` of each surface in `now`, or -1.
  const match: Int32Array = new Int32Array(now.surfaces.length).fill(-1);
  const windingCache: (Int8Array | null)[] = new Array<Int8Array | null>(
    next.surfaces.length,
  ).fill(null);
  for (let index: number = 0; index < now.surfaces.length; ++index) {
    const surface: IFlowSurface = now.surfaces[index]!;
    const found: number | undefined = nextPaths.get(surface.path);
    if (
      nowPaths.get(surface.path) === index &&
      found !== undefined &&
      found >= 0 &&
      next.surfaces[found]!.key === surface.key &&
      next.surfaces[found]!.windings.length === surface.windings.length
    ) {
      match[index] = found;
      windingCache[found] = new Int8Array(surface.windings.length);
    }
  }

  const pixels: number = width * height;
  for (let at: number = 0; at < pixels; ++at) {
    const owner: number = now.owner[at]!;
    if (owner < 0) continue;
    const target: number = match[owner]!;
    if (target < 0) continue;
    const k: number = now.triangle[at]!;
    const o: number = k * 15;
    const wAt: number = at * 3;
    const m0: number = now.weights[wAt]!,
      m1: number = now.weights[wAt + 1]!,
      m2: number = now.weights[wAt + 2]!;
    const from: Float64Array = now.surfaces[owner]!.corners;
    const later: IFlowSurface = next.surfaces[target]!;
    const to: Float64Array = later.corners;
    const x: number = blend(to, o, 0, m0, m1, m2);
    const y: number = blend(to, o, 1, m0, m1, m2);
    const z: number = blend(to, o, 2, m0, m1, m2);
    const w: number = blend(to, o, 3, m0, m1, m2);
    if (
      w <= 0 ||
      Math.abs(x) > w ||
      Math.abs(y) > w ||
      z < next.floor * w ||
      z > w
    )
      continue;
    // The side the triangle shows at `next`, cached per triangle for this frame.
    const cache: Int8Array = windingCache[target]!;
    let state: number = cache[k]!;
    if (state === 0) {
      const winding: number = later.windings[k]!;
      const det: number = windingOf(to, o);
      state = det === 0 || (winding !== 0 && Math.sign(det) !== winding) ? -1 : 1;
      cache[k] = state;
    }
    if (state < 0) continue;

    const nextX: number = ((x / w + 1) / 2) * width;
    const nextY: number = ((1 - y / w) / 2) * height;
    const depth: number = blend(to, o, 4, m0, m1, m2);
    if (hidden(next, nextX, nextY, depth, target)) continue;
    const fromW: number = blend(from, o, 3, m0, m1, m2);
    flow[at * 2] =
      nextX - ((blend(from, o, 0, m0, m1, m2) / fromW + 1) / 2) * width;
    flow[at * 2 + 1] =
      nextY - ((1 - blend(from, o, 1, m0, m1, m2) / fromW) / 2) * height;
  }
  return flow;
}

/** One corner value of triangle `o`, blended by the point's weights. */
function blend(
  corners: Float64Array,
  o: number,
  slot: number,
  m0: number,
  m1: number,
  m2: number,
): number {
  return (
    m0 * corners[o + slot]! +
    m1 * corners[o + 5 + slot]! +
    m2 * corners[o + 10 + slot]!
  );
}

/** Each path's surface index, or -1 for a path two surfaces share. */
function unique(surfaces: readonly IFlowSurface[]): Map<string, number> {
  const found: Map<string, number> = new Map();
  for (let index: number = 0; index < surfaces.length; ++index) {
    const path: string = surfaces[index]!.path;
    found.set(path, found.has(path) ? -1 : index);
  }
  return found;
}

/** The clip-space determinant of a triangle's `(x, y, w)` corners. */
function windingOf(c: Float64Array, o: number): number {
  const x0: number = c[o]!, y0: number = c[o + 1]!, w0: number = c[o + 3]!;
  const x1: number = c[o + 5]!, y1: number = c[o + 6]!, w1: number = c[o + 8]!;
  const x2: number = c[o + 10]!, y2: number = c[o + 11]!, w2: number = c[o + 13]!;
  return (
    x0 * (y1 * w2 - w1 * y2) +
    y0 * (w1 * x2 - x1 * w2) +
    w0 * (x1 * y2 - y1 * x2)
  );
}

/** Kubric's depth-and-segment occlusion over the four nearest centres. */
function hidden(
  frame: IFlowFrame,
  x: number,
  y: number,
  depth: number,
  surface: number,
): boolean {
  const { width, height }: IFlowFrame = frame;
  const maxX: number = width - 1;
  const maxY: number = height - 1;
  const left: number = Math.floor(x - 0.5);
  const top: number = Math.floor(y - 0.5);
  const x0: number = left < 0 ? 0 : left > maxX ? maxX : left;
  const x1: number = left + 1 < 0 ? 0 : left + 1 > maxX ? maxX : left + 1;
  const y0: number = top < 0 ? 0 : top > maxY ? maxY : top;
  const y1: number = top + 1 < 0 ? 0 : top + 1 > maxY ? maxY : top + 1;
  const row0: number = y0 * width;
  const row1: number = y1 * width;
  const at00: number = row0 + x0;
  const at10: number = row0 + x1;
  const at01: number = row1 + x0;
  const at11: number = row1 + x1;
  const frameDepth: Float32Array = frame.depth;
  const frameOwner: Int32Array = frame.owner;
  const d00: number = frameDepth[at00]!;
  const d10: number = frameDepth[at10]!;
  const d01: number = frameDepth[at01]!;
  const d11: number = frameDepth[at11]!;
  const farthest: number = Math.max(d00, d10, d01, d11);
  const shown: boolean =
    frameOwner[at00] === surface ||
    frameOwner[at10] === surface ||
    frameOwner[at01] === surface ||
    frameOwner[at11] === surface;
  return farthest < depth * FLOW_DEPTH_RATIO || !shown;
}
