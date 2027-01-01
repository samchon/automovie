import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentDistance } from "./IGarmentDistance";
import type { IGarmentStartIncident } from "./IGarmentStartIncident";
import { buildGarmentStartIncident } from "./buildGarmentStartIncident";
import { garmentProbe } from "./garmentProbe";
import type { prepareGarmentDistance } from "./prepareGarmentDistance";

/**
 * Move the points that lie in a body, or too close to it, straight out of it.
 *
 * A start by convex sections misses hollows such as the armhole, so each vertex takes
 * up to six such moves before the cloth is held or solved. The points inside a face
 * are moved off as well, and a corner takes its share of the move by its weight at
 * the point.
 *
 * @param points Points to move in place, null for those that stay.
 * @param faces Triples of points that span the cloth.
 * @param surfaces The body, then the garments worn on it, the innermost first.
 * @param gap Metres to keep off each.
 * @param only Points that moved since they were last clear, by default all.
 * @param incident Optional prebuilt incident-face index for `faces`.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): moving cloth points
 *   clear of supporting surfaces (extended here to face interiors as well)
 */
export function clearGarmentStart(
  points: (GarmentPoint | null)[],
  faces: readonly number[],
  surfaces: readonly ReturnType<typeof prepareGarmentDistance>[],
  gap: number,
  only?: ReadonlySet<number>,
  incident?: IGarmentStartIncident,
): void {
  const faceCount: number = incident
    ? incident.faceCount
    : Math.floor(faces.length / 3);
  let resolvedIncident: IGarmentStartIncident | undefined = incident;
  let seenFace: Uint32Array | null = null;
  let stamp: number = 0;
  const frontier: number[] = [];
  const orderedVertices: number[] = [];
  const fresh: Set<number> | null = only ? new Set(only) : null;
  const limit: number = SPLIT * gap;

  const ensureIncident = (): IGarmentStartIncident => {
    if (!resolvedIncident)
      resolvedIncident = buildGarmentStartIncident(faces, points.length);
    if (!seenFace) seenFace = new Uint32Array(resolvedIncident.faceCount);
    return resolvedIncident;
  };

  const nextStamp = (): number => {
    stamp += 1;
    if (stamp === 0xffffffff) {
      seenFace!.fill(0);
      stamp = 1;
    }
    return stamp;
  };

  const collectFrontier = (
    moving: ReadonlySet<number>,
    asHeap: boolean,
  ): number[] => {
    const index: IGarmentStartIncident = ensureIncident();
    const currentStamp: number = nextStamp();
    frontier.length = 0;
    const offsets: Int32Array = index.offsets;
    const incidentFaces: Int32Array = index.faces;
    const vertexLimit: number = offsets.length - 1;
    for (const v of moving) {
      if (v < 0 || v >= vertexLimit) continue;
      const start: number = offsets[v]!;
      const end: number = offsets[v + 1]!;
      for (let p: number = start; p < end; ++p) {
        const faceIndex: number = incidentFaces[p]!;
        if (seenFace![faceIndex] !== currentStamp) {
          seenFace![faceIndex] = currentStamp;
          if (asHeap) heapPush(frontier, faceIndex);
          else frontier.push(faceIndex);
        }
      }
    }
    if (!asHeap && moving.size > 1 && frontier.length > 1)
      frontier.sort(compareAscending);
    return frontier;
  };

  const enqueueLaterIncident = (
    vertex: number,
    afterFace: number,
    currentStamp: number,
  ): void => {
    const index: IGarmentStartIncident = ensureIncident();
    const offsets: Int32Array = index.offsets;
    if (vertex < 0 || vertex >= offsets.length - 1) return;
    const incidentFaces: Int32Array = index.faces;
    const start: number = offsets[vertex]!;
    const end: number = offsets[vertex + 1]!;
    for (let p: number = start; p < end; ++p) {
      const faceIndex: number = incidentFaces[p]!;
      if (faceIndex > afterFace && seenFace![faceIndex] !== currentStamp) {
        seenFace![faceIndex] = currentStamp;
        heapPush(frontier, faceIndex);
      }
    }
  };

  for (const nearest of surfaces) {
    // A surface that tells no probe has read its side and its way out already.
    const rawProbe: (point: GarmentPoint) => IGarmentDistance.IProbe =
      (nearest as IGarmentDistance)[garmentProbe] ?? ((point) => {
        const { gap: signedDistance, out } = nearest(point);
        return { distance: Math.abs(signedDistance), signedDistance, resolveGap: () => signedDistance, resolveOut: () => out };
      });
    /** The way out and how far it leads, or null for a point clear of the surface. */
    const leave = (
      point: GarmentPoint,
    ): { out: GarmentPoint; by: number } | null => {
      const p: IGarmentDistance.IProbe = rawProbe(point);
      const found: number = p.signedDistance < 0 ? p.resolveGap() : p.distance;
      return found >= gap
        ? null
        : { out: p.resolveOut(), by: gap + gap * SPARE - found };
    };
    if (fresh === null) {
      for (let i: number = 0; i < points.length; ++i) {
        let point: GarmentPoint | null = points[i] ?? null;
        if (!point) continue;
        for (let pass: number = 0; pass < PASSES; ++pass) {
          const way = leave(point);
          if (!way) break;
          point = move(point, way.out, way.by);
        }
        points[i] = point;
      }
    } else {
      orderedVertices.length = 0;
      for (const i of fresh) {
        if (i >= 0 && i < points.length) orderedVertices.push(i);
      }
      if (orderedVertices.length > 1) orderedVertices.sort(compareAscending);
      for (let k: number = 0; k < orderedVertices.length; ++k) {
        const i: number = orderedVertices[k]!;
        let point: GarmentPoint | null = points[i] ?? null;
        if (!point) continue;
        for (let pass: number = 0; pass < PASSES; ++pass) {
          const way = leave(point);
          if (!way) break;
          point = move(point, way.out, way.by);
        }
        points[i] = point;
      }
    }

    const clearFace = (
      faceIndex: number,
      moved: Set<number>,
      dynamicStamp: number,
    ): void => {
      const base: number = 3 * faceIndex;
      const i0: number = faces[base]!;
      const i1: number = faces[base + 1]!;
      const i2: number = faces[base + 2]!;
      const a: GarmentPoint | null | undefined = points[i0];
      const b: GarmentPoint | null | undefined = points[i1];
      const c: GarmentPoint | null | undefined = points[i2];
      if (!a || !b || !c) return;
      // No point of a face lies farther from its middle than a corner does.
      const middle: GarmentPoint = [
        (a[0] + b[0] + c[0]) / 3,
        (a[1] + b[1] + c[1]) / 3,
        (a[2] + b[2] + c[2]) / 3,
      ];
      const prescreenBound: number =
        gap + Math.max(span(a, middle), span(b, middle), span(c, middle));
      let deepest: { out: GarmentPoint; by: number; weights: [number, number, number] } | undefined;
      const first: IGarmentDistance.IProbe = rawProbe(middle);
      if (isBeyond(first, prescreenBound)) return;
      // Hierarchically subdivide the triangle, pruning any sub-triangle whose
      // centroid distance exceeds gap + its circumradius.
      const maxEdge: number = Math.max(span(a, b), span(b, c), span(c, a));
      const maxDepth: number = maxEdge > limit
        ? Math.min(
            MAX_SUBDIV_DEPTH,
            Math.ceil(AutoMovieGeometryMath.log(maxEdge / limit) / Math.LN2),
          )
        : 0;
      // Each shared corner has the same weights on the original face.
      // Averaging previously rounded positions could change the bound.
      const boundCorner = (
        shared: GarmentPoint[] | undefined, slot: number,
        u: number, v: number, w: number,
      ): GarmentPoint => {
        const known = shared?.[slot];
        if (known) return known;
        const point: GarmentPoint = blend(a, b, c, u, v, w);
        if (shared) shared[slot] = point;
        return point;
      };
      const checkSubTriangle = (
        w0a: number, w0b: number, w0c: number,
        w1a: number, w1b: number, w1c: number,
        w2a: number, w2b: number, w2c: number,
        depth: number,
        shared: GarmentPoint[] | undefined,
        slot0: number, slot1: number, slot2: number,
        /** The middle of the triangle around it, and what was read there. The inner one of four has the same. */
        above?: { readonly at: GarmentPoint; readonly raw: IGarmentDistance.IProbe },
      ): void => {
        const wa: number = (w0a + w1a + w2a) / 3;
        const wb: number = (w0b + w1b + w2b) / 3;
        const wc: number = (w0c + w1c + w2c) / 3;
        const at: GarmentPoint = blend(a, b, c, wa, wb, wc);
        const raw: IGarmentDistance.IProbe =
          above && Object.is(at[0], above.at[0]) && Object.is(at[1], above.at[1]) && Object.is(at[2], above.at[2])
            ? above.raw
            : rawProbe(at);
        const bestBy: number = deepest?.by ?? 0;
        const most: number = gap + gap * SPARE;
        // Its side is asked for only where that could lead farther out than what was found.
        const known: number | undefined = raw.signedDistance >= 0
          ? raw.distance
          : most + raw.distance > bestBy
            ? raw.resolveGap()
            : undefined;
        if (known !== undefined && known < gap && most - known > bestBy)
          deepest =
            { out: raw.resolveOut(), by: most - known, weights: [wa, wb, wc] };
        if (depth >= maxDepth) return;
        const p0: GarmentPoint = boundCorner(shared, slot0, w0a, w0b, w0c);
        const r0: number = span(p0, at);
        const p1: GarmentPoint = boundCorner(shared, slot1, w1a, w1b, w1c);
        const r1: number = span(p1, at);
        const p2: GarmentPoint = boundCorner(shared, slot2, w2a, w2b, w2c);
        const bound: number = gap + Math.max(r0, r1, span(p2, at));
        if (known === undefined ? isBeyond(raw, bound) : known >= bound) return;
        const m01a: number = (w0a + w1a) * 0.5;
        const m01b: number = (w0b + w1b) * 0.5;
        const m01c: number = (w0c + w1c) * 0.5;
        const m12a: number = (w1a + w2a) * 0.5;
        const m12b: number = (w1b + w2b) * 0.5;
        const m12c: number = (w1c + w2c) * 0.5;
        const m20a: number = (w2a + w0a) * 0.5;
        const m20b: number = (w2b + w0b) * 0.5;
        const m20c: number = (w2c + w0c) * 0.5;
        const next: number = depth + 1;
        // Only nonterminal children read bounds. Slots 3, 4 and 5 hold
        // midpoints 01, 20 and 12 in the order they are first requested.
        const children: GarmentPoint[] | undefined = next < maxDepth ? [p0, p1, p2] : undefined;
        checkSubTriangle(
          w0a,
          w0b,
          w0c,
          m01a,
          m01b,
          m01c,
          m20a,
          m20b,
          m20c,
          next,
          children, 0, 3, 4,
        );
        checkSubTriangle(
          m01a,
          m01b,
          m01c,
          w1a,
          w1b,
          w1c,
          m12a,
          m12b,
          m12c,
          next,
          children, 3, 1, 5,
        );
        checkSubTriangle(
          m20a,
          m20b,
          m20c,
          m12a,
          m12b,
          m12c,
          w2a,
          w2b,
          w2c,
          next,
          children, 4, 5, 2,
        );
        checkSubTriangle(
          m01a,
          m01b,
          m01c,
          m12a,
          m12b,
          m12c,
          m20a,
          m20b,
          m20c,
          next,
          children, 3, 5, 4,
          { at, raw },
        );
      };
      checkSubTriangle(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, undefined, 0, 1, 2, {
        at: middle,
        raw: first,
      });
      if (!deepest) return;
      const { out, by, weights } = deepest;
      const w0: number = weights[0];
      const w1: number = weights[1];
      const w2: number = weights[2];
      const square: number = w0 * w0 + w1 * w1 + w2 * w2;
      const touchCorner = (corner: number, weight: number): void => {
        if (!weight) return;
        points[corner] = move(points[corner]!, out, (by * weight) / square);
        moved.add(corner);
        if (fresh !== null) {
          const added: boolean = !fresh.has(corner);
          if (added) {
            fresh.add(corner);
            if (dynamicStamp > 0)
              enqueueLaterIncident(corner, faceIndex, dynamicStamp);
          }
        }
      };
      touchCorner(i0, w0);
      touchCorner(i1, w1);
      touchCorner(i2, w2);
    };

    let moving: Set<number> | null = fresh;
    for (let round: number = 0; round < ROUNDS && moving?.size !== 0; ++round) {
      const moved: Set<number> = new Set();
      if (moving === null) {
        for (let faceIndex: number = 0; faceIndex < faceCount; ++faceIndex)
          clearFace(faceIndex, moved, 0);
      } else if (moving === fresh) {
        // Round 0 aliases `fresh`, so activating a new vertex also schedules its later
        // incident faces (`> currentFace`) in this same pass, while earlier faces wait for round 1.
        collectFrontier(moving, true);
        const currentStamp: number = stamp;
        while (frontier.length > 0) {
          const faceIndex: number = heapPop(frontier);
          clearFace(faceIndex, moved, currentStamp);
        }
      } else {
        const active: number[] = collectFrontier(moving, false);
        for (let k: number = 0; k < active.length; ++k)
          clearFace(active[k]!, moved, 0);
      }
      moving = moved;
    }
  }
}
/**
 * Share of the gap by which a point is moved farther than the gap asks, so that the rounding of
 * the next reading does not find it short again. A guess.
 */
const SPARE: number = 1 / 80;
/** Most moves of one point. */
const PASSES: number = 6;
/** Most rounds over the faces. Each moves a face by the one point that lies deepest. */
const ROUNDS: number = 40;

/** Distance between the points that are checked on a face, in gaps that they keep. A guess. */
const SPLIT: number = 4;

/** Maximum hierarchical subdivision depth per face. */
const MAX_SUBDIV_DEPTH: number = 6;

function compareAscending(a: number, b: number): number {
  return a - b;
}

function heapPush(heap: number[], value: number): void {
  let i: number = heap.length;
  heap.push(value);
  while (i > 0) {
    const parent: number = (i - 1) >> 1;
    const pv: number = heap[parent]!;
    if (pv <= value) break;
    heap[i] = pv;
    i = parent;
  }
  heap[i] = value;
}

function heapPop(heap: number[]): number {
  const top: number = heap[0]!;
  const last: number = heap.pop()!;
  if (heap.length > 0) {
    let i: number = 0;
    const len: number = heap.length;
    while (true) {
      const left: number = (i << 1) + 1;
      if (left >= len) break;
      const right: number = left + 1;
      let smallest: number = left;
      if (right < len && heap[right]! < heap[left]!) smallest = right;
      const sv: number = heap[smallest]!;
      if (last <= sv) break;
      heap[i] = sv;
      i = smallest;
    }
    heap[i] = last;
  }
  return top;
}

/** Whether a surface lies as far off as a bound. The side is asked for only where the way to it is as long. */
function isBeyond(raw: IGarmentDistance.IProbe, bound: number): boolean {
  return raw.distance >= bound &&
    (raw.signedDistance >= 0 ||
    raw.resolveGap() >= bound);
}

/** The place of a face by the weights of its corners. */
function blend(
  a: GarmentPoint,
  b: GarmentPoint,
  c: GarmentPoint,
  u: number,
  v: number,
  w: number,
): GarmentPoint {
  return [
    u * a[0] + v * b[0] + w * c[0],
    u * a[1] + v * b[1] + w * c[1],
    u * a[2] + v * b[2] + w * c[2],
  ];
}

function span(a: GarmentPoint, b: GarmentPoint): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function move(a: GarmentPoint, way: GarmentPoint, by: number): GarmentPoint {
  return [a[0] + by * way[0], a[1] + by * way[1], a[2] + by * way[2]];
}
