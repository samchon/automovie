import { collisionFreeStepSize } from "../continuous-contact/collisionFreeStepSize";
import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";
import type { IndexedClothSweptQuery } from "../soft-body-contact/IndexedClothSweptQuery";
import type { RefitIndexedClothSweptTree } from "../soft-body-contact/RefitIndexedClothSweptTree";
import { prepareIndexedClothSweptTree } from "../soft-body-contact/prepareIndexedClothSweptTree";
import type { IGarmentContacts } from "./IGarmentContacts";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import type { IGarmentPair } from "./IGarmentPair";
import { advanceGarmentPair } from "./advanceGarmentPair";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { prepareFrozenGarmentTree } from "./prepareFrozenGarmentTree";
import { readGarmentPair } from "./readGarmentPair";

/**
 * Enumerate the point-triangle and edge-edge pairs of a cloth with itself
 * and with the still surfaces around it.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `FEM/IPC.h`, `Compute_Constraint_Set`
 * and `Compute_Intersection_Free_StepSize`: skip incident primitives and
 * pairs without a free vertex, keep one entry per pair on its closest
 * feature, and fade edges whose squared cross product is below a
 * thousandth of the rest lengths' product. The swept box trees replace the
 * source's voxel hash, which only proposes the same pairs. IPC Toolkit,
 * `candidates/candidates.cpp`, `compute_collision_free_stepsize`: search
 * each next pair only up to the earliest contact found so far.
 */
export function prepareGarmentContacts(props: {
  count: number;
  /** Cloth particles that something holds. */
  held: ReadonlySet<number>;
  indices: readonly number[];
  /** Rest positions per edge length, as a function of two cloth particles. */
  rest: (a: number, b: number) => number;
  /** Still surfaces, each with the least distance the cloth's middle keeps. */
  obstacles: readonly IGarmentObstacle[];
  thickness: number;
  activation: number;
  /**
   * The vertex each particle becomes once its seams are closed. Primitives that
   * will share one are incident already, as the source's `NNExclusion` leaves out
   * stitched pairs. Defaults to each particle itself.
   */
  sewn?: readonly number[];
  /** Whether `steps` may also move the surfaces, which otherwise stand still. */
  moving?: boolean;
}): IGarmentContacts {
  const { count, held, indices, rest, obstacles, thickness, activation, sewn, moving = false } = props;
  const meets = (a: number, b: number): boolean =>
    a === b || (sewn !== undefined && sewn[a] === sewn[b]);
  const length: number = obstacles.reduce((sum, one) => sum + one.positions.length, 3 * count);
  const positions: Float64Array = new Float64Array(length);
  const skinFaces: IndexedClothFeature[] = [];
  const clearances: Float64Array = new Float64Array(length / 3);
  let filled: number = count;
  for (const obstacle of obstacles) {
    positions.set(obstacle.positions, 3 * filled);
    for (const face of collectFaces(obstacle.indices, filled)) skinFaces.push(face);
    clearances.fill(obstacle.clearance, filled, filled += obstacle.positions.length / 3);
  }
  const steps: Float64Array = new Float64Array(positions.length);
  const ends: Float64Array = positions.slice();
  const inverseMass: Float64Array = new Float64Array(0);
  const clothFaces: IndexedClothFeature[] = collectFaces(indices, 0);
  const clothEdges: IndexedClothFeature[] = collectEdges(clothFaces);
  const skinEdges: IndexedClothFeature[] = collectEdges(skinFaces);
  const clothPoints: IndexedClothFeature[] = collectPoints(clothFaces);
  const skinPoints: IndexedClothFeature[] = collectPoints(skinFaces);
  const lengths: number[] = clothEdges.map(([a, b]) => rest(a!, b!) ** 2);
  const skinLengths: number[] = skinEdges.map(([a, b]) =>
    (positions[3 * a!]! - positions[3 * b!]!) ** 2 +
    (positions[3 * a! + 1]! - positions[3 * b! + 1]!) ** 2 +
    (positions[3 * a! + 2]! - positions[3 * b! + 2]!) ** 2);
  const moments = {
    still: { position: positions, predicted: positions, inverseMass },
    swept: { position: positions, predicted: ends, inverseMass },
  };
  const outer: number = Math.max(0, ...obstacles.map(({ clearance }) => clearance)) + activation;
  const inner: number = thickness + activation;
  // Only a moving obstacle needs another refit.
  const skinTree = (
    features: readonly IndexedClothFeature[],
  ): ((mode: "still" | "swept") => IndexedClothSweptQuery) => {
    if (!moving) return prepareFrozenGarmentTree(features, outer, positions, ends);
    const refit: RefitIndexedClothSweptTree = prepareIndexedClothSweptTree(features, outer)();
    return (mode) => refit(moments[mode]);
  };
  const skinFaceTree = skinTree(skinFaces);
  const skinEdgeTree = skinTree(skinEdges);
  const skinPointTree = skinTree(skinPoints);
  const refitFaces: RefitIndexedClothSweptTree = prepareIndexedClothSweptTree(clothFaces, inner)();
  const refitEdges: RefitIndexedClothSweptTree = prepareIndexedClothSweptTree(clothEdges, inner)();
  const isHeld: Uint8Array = new Uint8Array(count);
  for (const i of held) if (i < count) isHeld[i] = 1;
  const free = (feature: IndexedClothFeature): boolean =>
    feature.some((i) => i < count && isHeld[i] === 0);
  const freePoints: IndexedClothFeature[] = clothPoints.filter(free);
  const freeFaces: IndexedClothFeature[] = clothFaces.filter(free);
  const clothFaceFree: Uint8Array = new Uint8Array(clothFaces.length);
  for (let i: number = 0; i < clothFaces.length; ++i)
    if (free(clothFaces[i]!)) clothFaceFree[i] = 1;
  const clothEdgeFree: Uint8Array = new Uint8Array(clothEdges.length);
  for (let i: number = 0; i < clothEdges.length; ++i)
    if (free(clothEdges[i]!)) clothEdgeFree[i] = 1;

  /** Visit every pair whose boxes meet, with its offset and rest product. */
  function visit(
    sweep: boolean,
    accept: (
      edges: boolean, a: number, b: number, c: number, d: number,
      offset: number, parallel: number,
    ) => void,
    /** Cut the travel of a feature before its box is drawn. */
    shorten: (feature: IndexedClothFeature) => void = (): void => {},
  ): void {
    const mode = sweep ? "swept" : "still";
    const faces: IndexedClothSweptQuery = refitFaces(moments[mode]);
    const edges: IndexedClothSweptQuery = refitEdges(moments[mode]);
    const nearFaces: IndexedClothSweptQuery = skinFaceTree(mode);
    const nearEdges: IndexedClothSweptQuery = skinEdgeTree(mode);
    const nearPoints: IndexedClothSweptQuery = skinPointTree(mode);
    for (let idx: number = 0; idx < freePoints.length; ++idx) {
      const point: IndexedClothFeature = freePoints[idx]!;
      const p: number = point[0]!;
      shorten(point);
      nearFaces(point, 0, (slot: number): void => {
        const face: IndexedClothFeature = skinFaces[slot]!;
        const a: number = face[0]!;
        accept(false, p, a, face[1]!, face[2]!, clearances[a]!, 0);
      });
    }
    for (let idx: number = 0; idx < freeFaces.length; ++idx) {
      const face: IndexedClothFeature = freeFaces[idx]!;
      const f0: number = face[0]!;
      const f1: number = face[1]!;
      const f2: number = face[2]!;
      shorten(face);
      nearPoints(face, 0, (slot: number): void => {
        const p: number = skinPoints[slot]![0]!;
        accept(false, p, f0, f1, f2, clearances[p]!, 0);
      });
    }
    for (let idx: number = 0; idx < clothPoints.length; ++idx) {
      const point: IndexedClothFeature = clothPoints[idx]!;
      shorten(point);
      const p: number = point[0]!;
      const pHeld: boolean = isHeld[p] === 1;
      faces(point, 0, (slot: number): void => {
        const face: IndexedClothFeature = clothFaces[slot]!;
        const a: number = face[0]!;
        const b: number = face[1]!;
        const c: number = face[2]!;
        if (meets(p, a) || meets(p, b) || meets(p, c) || (pHeld && clothFaceFree[slot] === 0))
          return;
        accept(false, p, a, b, c, thickness, 0);
      });
    }
    for (let i: number = 0; i < clothEdges.length; ++i) {
      const edge: IndexedClothFeature = clothEdges[i]!;
      const a: number = edge[0]!;
      const b: number = edge[1]!;
      const loose: boolean = clothEdgeFree[i] === 1;
      const lenScale: number = 1e-3 * lengths[i]!;
      shorten(edge);
      if (loose)
        nearEdges(edge, 0, (slot: number): void => {
          const se: IndexedClothFeature = skinEdges[slot]!;
          const c: number = se[0]!;
          accept(true, a, b, c, se[1]!, clearances[c]!, lenScale * skinLengths[slot]!);
        });
      edges(edge, i + 1, (slot: number): void => {
        const ce: IndexedClothFeature = clothEdges[slot]!;
        const c: number = ce[0]!;
        const d: number = ce[1]!;
        if (meets(a, c) || meets(a, d) || meets(b, c) || meets(b, d) ||
            !(loose || clothEdgeFree[slot] === 1)) return;
        accept(true, a, b, c, d, thickness, lenScale * lengths[slot]!);
      });
    }
  }
  const y: Float64Array = new Float64Array(9);
  const quad: [number, number, number, number] = [0, 0, 0, 0];
  const advanceScratch = {
    gradient: new Float64Array(9),
    startPose: new Float64Array(9),
    pose: new Float64Array(9),
    motion: new Float64Array(9),
    diff: new Float64Array(18),
  };
  let batchCapacity: number = 64;
  let batchEdges: Uint8Array = new Uint8Array(batchCapacity);
  let batchVerts: Int32Array = new Int32Array(batchCapacity * 4);
  let batchOffsets: Float64Array = new Float64Array(batchCapacity);
  const clearResult = { status: "clear" as const };
  const hitResult: { readonly status: "hit"; toi: number } = { status: "hit", toi: 0 };
  const evaluateCandidate = (index: number, tmax: number) => {
    const base: number = index * 4;
    quad[0] = batchVerts[base]!;
    quad[1] = batchVerts[base + 1]!;
    quad[2] = batchVerts[base + 2]!;
    quad[3] = batchVerts[base + 3]!;
    const next: number = advanceGarmentPair(
      batchEdges[index] === 1,
      quad,
      positions,
      steps,
      batchOffsets[index]!,
      tmax,
      advanceScratch,
    );
    if (next < tmax) {
      hitResult.toi = next;
      return hitResult;
    }
    return clearResult;
  };
  return {
    positions,
    steps,
    collect: (): IGarmentPair[] => {
      const pairs: IGarmentPair[] = [];
      visit(false, (edges, a, b, c, d, offset, limit): void => {
        quad[0] = a;
        quad[1] = b;
        quad[2] = c;
        quad[3] = d;
        readGarmentPair(edges, quad, positions, y);
        const type: number = classifyGarmentPair(edges, y);
        const radius: number = offset + activation;
        if (measureGarmentPair(edges, type, y) >= radius * radius) return;
        let parallel: number = 0;
        if (edges) {
          const x: number = y[1]! * y[5]! - y[2]! * y[4]!;
          const z: number = y[2]! * y[3]! - y[0]! * y[5]!;
          const w: number = y[0]! * y[4]! - y[1]! * y[3]!;
          if (x * x + z * z + w * w < limit) parallel = limit;
        }
        pairs.push({ vertices: [a, b, c, d], edges, type, offset, parallel });
      });
      return pairs;
    },
    advance: (limit: number): number => {
      for (let i: number = 0; i < (moving ? ends.length : 3 * count); ++i)
        ends[i] = positions[i]! + limit * steps[i]!;
      let time: number = limit;
      let batchCount: number = 0;
      const flush = (): void => {
        if (batchCount === 0 || time <= 0) {
          batchCount = 0;
          return;
        }
        const filtered = collisionFreeStepSize(
          batchCount,
          evaluateCandidate,
          time,
        );
        time = filtered.alphaMax;
        batchCount = 0;
      };
      visit(true, (edges, a, b, c, d, offset): void => {
        if (time <= 0) return;
        if (batchCount === batchCapacity) {
          const nextCap: number = batchCapacity * 2;
          const nextEdges: Uint8Array = new Uint8Array(nextCap);
          nextEdges.set(batchEdges);
          const nextVerts: Int32Array = new Int32Array(nextCap * 4);
          nextVerts.set(batchVerts);
          const nextOffsets: Float64Array = new Float64Array(nextCap);
          nextOffsets.set(batchOffsets);
          batchCapacity = nextCap;
          batchEdges = nextEdges;
          batchVerts = nextVerts;
          batchOffsets = nextOffsets;
        }
        batchEdges[batchCount] = edges ? 1 : 0;
        const base: number = batchCount * 4;
        batchVerts[base] = a;
        batchVerts[base + 1] = b;
        batchVerts[base + 2] = c;
        batchVerts[base + 3] = d;
        batchOffsets[batchCount] = offset;
        ++batchCount;
      }, (feature): void => {
        flush();
        // A pair whose boxes stay apart until the earliest contact cannot come sooner.
        for (const i of feature)
          for (let at: number = 3 * i; at < 3 * i + 3; ++at)
            ends[at] = positions[at]! + time * steps[at]!;
      });
      flush();
      return time;
    },
  };
}

function collectFaces(indices: ArrayLike<number>, shift: number): IndexedClothFeature[] {
  const faces: IndexedClothFeature[] = [];
  for (let i: number = 0; i < indices.length; i += 3)
    faces.push([indices[i]! + shift, indices[i + 1]! + shift, indices[i + 2]! + shift]);
  return faces;
}

function collectEdges(faces: readonly IndexedClothFeature[]): IndexedClothFeature[] {
  const edges: Map<string, IndexedClothFeature> = new Map();
  for (const face of faces)
    for (let k: number = 0; k < 3; ++k) {
      const a: number = Math.min(face[k]!, face[(k + 1) % 3]!);
      const b: number = Math.max(face[k]!, face[(k + 1) % 3]!);
      edges.set(`${a}:${b}`, [a, b]);
    }
  return [...edges.values()];
}

function collectPoints(faces: readonly IndexedClothFeature[]): IndexedClothFeature[] {
  return [...new Set(faces.flat())].sort((a, b) => a - b).map((i) => [i]);
}
