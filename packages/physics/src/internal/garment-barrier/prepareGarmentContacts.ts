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
import { prepareStationaryObstacleIndex } from "./prepareStationaryObstacleIndex";
import { readGarmentPair } from "./readGarmentPair";

/** Above this stationary obstacle triangle count, use the two-level active-shell index. */
const LARGE_STATIONARY_TRIS: number = 2048;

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
  const clearances: Float64Array = new Float64Array(length / 3);
  let totalObstacleTris: number = 0;
  let filled: number = count;
  for (const obstacle of obstacles) {
    positions.set(obstacle.positions, 3 * filled);
    totalObstacleTris += Math.floor(obstacle.indices.length / 3);
    clearances.fill(obstacle.clearance, filled, filled += obstacle.positions.length / 3);
  }
  const steps: Float64Array = new Float64Array(positions.length);
  const ends: Float64Array = positions.slice();
  const inverseMass: Float64Array = new Float64Array(0);
  const clothFaces: IndexedClothFeature[] = collectFaces(indices, 0);
  const clothEdges: IndexedClothFeature[] = collectEdges(clothFaces);
  const clothPoints: IndexedClothFeature[] = collectPoints(clothFaces);
  const lengths: number[] = clothEdges.map(([a, b]) => rest(a!, b!) ** 2);
  const moments = {
    still: { position: positions, predicted: positions, inverseMass },
    swept: { position: positions, predicted: ends, inverseMass },
  };
  const outer: number = Math.max(0, ...obstacles.map(({ clearance }) => clearance)) + activation;
  const inner: number = thickness + activation;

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
  const looseEdges: IndexedClothFeature[] = [];
  const looseEdgeScales: number[] = [];
  for (let i: number = 0; i < clothEdges.length; ++i)
    if (free(clothEdges[i]!)) {
      clothEdgeFree[i] = 1;
      looseEdges.push(clothEdges[i]!);
      looseEdgeScales.push(1e-3 * lengths[i]!);
    }

  const useStationaryShell: boolean = !moving && totalObstacleTris > LARGE_STATIONARY_TRIS;
  const stationaryIndex = useStationaryShell
    ? prepareStationaryObstacleIndex({
        count,
        totalVerts: length / 3,
        freePoints,
        freeFaces,
        looseEdges,
        looseEdgeScales,
        obstacles,
        positions,
        steps,
        ends,
        clearances,
        outer,
      })
    : undefined;

  let skinFaces: readonly IndexedClothFeature[] = [];
  let skinEdges: readonly IndexedClothFeature[] = [];
  let skinPoints: readonly IndexedClothFeature[] = [];
  let skinLengths: readonly number[] = [];
  let skinFaceTree: ((mode: "still" | "swept") => IndexedClothSweptQuery) | undefined;
  let skinEdgeTree: ((mode: "still" | "swept") => IndexedClothSweptQuery) | undefined;
  let skinPointTree: ((mode: "still" | "swept") => IndexedClothSweptQuery) | undefined;

  if (!useStationaryShell) {
    const collectedFaces: IndexedClothFeature[] = [];
    let obsOffset: number = count;
    for (const obstacle of obstacles) {
      for (const face of collectFaces(obstacle.indices, obsOffset)) collectedFaces.push(face);
      obsOffset += obstacle.positions.length / 3;
    }
    const collectedEdges: IndexedClothFeature[] = collectEdges(collectedFaces);
    const collectedPoints: IndexedClothFeature[] = collectPoints(collectedFaces);
    skinFaces = collectedFaces;
    skinEdges = collectedEdges;
    skinPoints = collectedPoints;
    skinLengths = collectedEdges.map(([a, b]) =>
      (positions[3 * a!]! - positions[3 * b!]!) ** 2 +
      (positions[3 * a! + 1]! - positions[3 * b! + 1]!) ** 2 +
      (positions[3 * a! + 2]! - positions[3 * b! + 2]!) ** 2);
    // Only a moving obstacle needs another refit.
    const skinTree = (
      features: readonly IndexedClothFeature[],
    ): ((mode: "still" | "swept") => IndexedClothSweptQuery) => {
      if (!moving) return prepareFrozenGarmentTree(features, outer, positions, ends);
      const refit: RefitIndexedClothSweptTree = prepareIndexedClothSweptTree(features, outer)();
      return (mode) => refit(moments[mode]);
    };
    skinFaceTree = skinTree(collectedFaces);
    skinEdgeTree = skinTree(collectedEdges);
    skinPointTree = skinTree(collectedPoints);
  }

  let curAccept: (
    edges: boolean, a: number, b: number, c: number, d: number,
    offset: number, parallel: number,
  ) => void = (): void => {};
  let curP: number = 0;
  let curPHeld: boolean = false;
  let curF0: number = 0;
  let curF1: number = 0;
  let curF2: number = 0;
  let curA: number = 0;
  let curB: number = 0;
  let curLoose: boolean = false;
  let curLenScale: number = 0;
  const noopShorten = (): void => {};
  const visitFreePointFace = (slot: number): void => {
    const face: IndexedClothFeature = skinFaces[slot]!;
    const a: number = face[0]!;
    curAccept(false, curP, a, face[1]!, face[2]!, clearances[a]!, 0);
  };
  const visitFreeFacePoint = (slot: number): void => {
    const p: number = skinPoints[slot]![0]!;
    curAccept(false, p, curF0, curF1, curF2, clearances[p]!, 0);
  };
  const visitClothPointFace = (slot: number): void => {
    const face: IndexedClothFeature = clothFaces[slot]!;
    const a: number = face[0]!;
    const b: number = face[1]!;
    const c: number = face[2]!;
    if (meets(curP, a) || meets(curP, b) || meets(curP, c) || (curPHeld && clothFaceFree[slot] === 0))
      return;
    curAccept(false, curP, a, b, c, thickness, 0);
  };
  const visitClothEdgeSkin = (slot: number): void => {
    const se: IndexedClothFeature = skinEdges[slot]!;
    const c: number = se[0]!;
    curAccept(true, curA, curB, c, se[1]!, clearances[c]!, curLenScale * skinLengths[slot]!);
  };
  const visitClothEdgeSelf = (slot: number): void => {
    const ce: IndexedClothFeature = clothEdges[slot]!;
    const c: number = ce[0]!;
    const d: number = ce[1]!;
    if (meets(curA, c) || meets(curA, d) || meets(curB, c) || meets(curB, d) ||
        !(curLoose || clothEdgeFree[slot] === 1)) return;
    curAccept(true, curA, curB, c, d, thickness, curLenScale * lengths[slot]!);
  };

  /** Visit every pair whose boxes meet, with its offset and rest product. */
  function visit(
    sweep: boolean,
    accept: (
      edges: boolean, a: number, b: number, c: number, d: number,
      offset: number, parallel: number,
    ) => void,
    /** Cut the travel of a feature before its box is drawn. */
    shorten: (feature: IndexedClothFeature) => void = noopShorten,
    onSkinChunk?: () => number,
    initialLimit?: number,
  ): void {
    curAccept = accept;
    const mode = sweep ? "swept" : "still";
    const faces: IndexedClothSweptQuery = refitFaces(moments[mode]);
    const edges: IndexedClothSweptQuery = refitEdges(moments[mode]);
    if (stationaryIndex !== undefined) {
      stationaryIndex.visit(sweep, accept, onSkinChunk, initialLimit);
    } else {
      const nearFaces: IndexedClothSweptQuery = skinFaceTree!(mode);
      const nearEdges: IndexedClothSweptQuery = skinEdgeTree!(mode);
      const nearPoints: IndexedClothSweptQuery = skinPointTree!(mode);
      for (let idx: number = 0; idx < freePoints.length; ++idx) {
        const point: IndexedClothFeature = freePoints[idx]!;
        curP = point[0]!;
        shorten(point);
        nearFaces(point, 0, visitFreePointFace);
      }
      for (let idx: number = 0; idx < freeFaces.length; ++idx) {
        const face: IndexedClothFeature = freeFaces[idx]!;
        curF0 = face[0]!;
        curF1 = face[1]!;
        curF2 = face[2]!;
        shorten(face);
        nearPoints(face, 0, visitFreeFacePoint);
      }
      for (let i: number = 0; i < clothEdges.length; ++i) {
        if (clothEdgeFree[i] === 0) continue;
        const edge: IndexedClothFeature = clothEdges[i]!;
        curA = edge[0]!;
        curB = edge[1]!;
        curLenScale = 1e-3 * lengths[i]!;
        shorten(edge);
        nearEdges(edge, 0, visitClothEdgeSkin);
      }
    }
    for (let idx: number = 0; idx < clothPoints.length; ++idx) {
      const point: IndexedClothFeature = clothPoints[idx]!;
      shorten(point);
      curP = point[0]!;
      curPHeld = isHeld[curP] === 1;
      faces(point, 0, visitClothPointFace);
    }
    for (let i: number = 0; i < clothEdges.length; ++i) {
      const edge: IndexedClothFeature = clothEdges[i]!;
      curA = edge[0]!;
      curB = edge[1]!;
      curLoose = clothEdgeFree[i] === 1;
      curLenScale = 1e-3 * lengths[i]!;
      shorten(edge);
      edges(edge, i + 1, visitClothEdgeSelf);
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
  let collectPairs: IGarmentPair[] = [];
  const collectAccept = (
    edges: boolean, a: number, b: number, c: number, d: number,
    offset: number, limit: number,
  ): void => {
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
    collectPairs.push({ vertices: [a, b, c, d], edges, type, offset, parallel });
  };
  let advanceTime: number = 0;
  let advanceBatchCount: number = 0;
  const flushAdvance = (): void => {
    if (advanceBatchCount === 0 || advanceTime <= 0) {
      advanceBatchCount = 0;
      return;
    }
    const filtered = collisionFreeStepSize(
      advanceBatchCount,
      evaluateCandidate,
      advanceTime,
    );
    advanceTime = filtered.alphaMax;
    advanceBatchCount = 0;
  };
  const flushAdvanceChunk = (): number => {
    flushAdvance();
    return advanceTime;
  };
  const advanceAccept = (
    edges: boolean, a: number, b: number, c: number, d: number, offset: number,
  ): void => {
    if (advanceTime <= 0) return;
    if (advanceBatchCount === batchCapacity) {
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
    batchEdges[advanceBatchCount] = edges ? 1 : 0;
    const base: number = advanceBatchCount * 4;
    batchVerts[base] = a;
    batchVerts[base + 1] = b;
    batchVerts[base + 2] = c;
    batchVerts[base + 3] = d;
    batchOffsets[advanceBatchCount] = offset;
    ++advanceBatchCount;
  };
  const advanceShorten = (feature: IndexedClothFeature): void => {
    flushAdvance();
    // A pair whose boxes stay apart until the earliest contact cannot come sooner.
    for (let k: number = 0; k < feature.length; ++k) {
      const at: number = 3 * feature[k]!;
      ends[at] = positions[at]! + advanceTime * steps[at]!;
      ends[at + 1] = positions[at + 1]! + advanceTime * steps[at + 1]!;
      ends[at + 2] = positions[at + 2]! + advanceTime * steps[at + 2]!;
    }
  };
  return {
    positions,
    steps,
    collect: (): IGarmentPair[] => {
      const pairs: IGarmentPair[] = [];
      collectPairs = pairs;
      visit(false, collectAccept);
      return pairs;
    },
    advance: (limit: number): number => {
      const endCount: number = moving ? ends.length : 3 * count;
      for (let i: number = 0; i < endCount; ++i)
        ends[i] = positions[i]! + limit * steps[i]!;
      advanceTime = limit;
      advanceBatchCount = 0;
      visit(true, advanceAccept, advanceShorten, flushAdvanceChunk, limit);
      flushAdvance();
      return advanceTime;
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
