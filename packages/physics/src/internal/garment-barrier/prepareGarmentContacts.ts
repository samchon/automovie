import { collisionFreeStepSize } from "../continuous-contact/collisionFreeStepSize";
import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";
import type { IndexedClothSweptQuery } from "../soft-body-contact/IndexedClothSweptQuery";
import type { RefitIndexedClothSweptTree } from "../soft-body-contact/RefitIndexedClothSweptTree";
import { prepareIndexedClothSweptTree } from "../soft-body-contact/prepareIndexedClothSweptTree";
import type { GarmentPairVisitor } from "./GarmentPairVisitor";
import type { IGarmentContacts } from "./IGarmentContacts";
import type { IGarmentImpact } from "./IGarmentImpact";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import type { IGarmentPair } from "./IGarmentPair";
import { advanceGarmentPair } from "./advanceGarmentPair";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { prepareFrozenGarmentTree } from "./prepareFrozenGarmentTree";
import { prepareGarmentNearPairs } from "./prepareGarmentNearPairs";
import { prepareStationaryObstacleIndex } from "./prepareStationaryObstacleIndex";
import { readGarmentPair } from "./readGarmentPair";

/** Above this stationary obstacle triangle count, use the two-level active-shell index. */
const LARGE_STATIONARY_TRIS: number = 2048;
/** Above this cloth face count, use an L1-resident CSR grid for cloth self-contact. */
const LARGE_SELF_FACES: number = 64;
const SELF_VOX_X: number = 8;
const SELF_VOX_Y: number = 16;
const SELF_VOX_Z: number = 8;
const SELF_NUM_CELLS: number = SELF_VOX_X * SELF_VOX_Y * SELF_VOX_Z;
const SELF_MAX_CELLS: number = 64;
/**
 * Share within which two impacts count as simultaneous, and which an impact must
 * leave of the travel, libuipc's `ALCandidateTOITolerance` and
 * `ALCandidateTOIUpperBound`.
 */
const SIMULTANEOUS: number = 1e-6;

interface ISelfGrid {
  readonly count: number;
  readonly bounds: Float64Array;
  readonly cellBoxes: Uint8Array;
  readonly cellCounts: Int32Array;
  readonly cellOffsets: Int32Array;
  readonly cellWrite: Int32Array;
  entries: Int32Array;
  readonly overflow: Int32Array;
  overflowCount: number;
  readonly queryMark: Uint32Array;
  queryGen: number;
}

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
 *
 * `impacts` follows libuipc 60ff5bae (Apache-2.0),
 * `src/backends/cuda/active_set_system/global_active_set_manager.cu`,
 * `filter_new_candidates`: a pair counts when it is the first new one for at least
 * one of its vertices.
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

  const useSelfGrid: boolean = clothFaces.length > LARGE_SELF_FACES;
  const refitFaces: RefitIndexedClothSweptTree | undefined = useSelfGrid
    ? undefined
    : prepareIndexedClothSweptTree(clothFaces, inner)();
  const refitEdges: RefitIndexedClothSweptTree | undefined = useSelfGrid
    ? undefined
    : prepareIndexedClothSweptTree(clothEdges, inner)();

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

  const clothFaceVerts: Int32Array = new Int32Array(3 * clothFaces.length);
  for (let i: number = 0; i < clothFaces.length; ++i) {
    const f: IndexedClothFeature = clothFaces[i]!;
    clothFaceVerts[3 * i] = f[0]!;
    clothFaceVerts[3 * i + 1] = f[1]!;
    clothFaceVerts[3 * i + 2] = f[2]!;
  }
  const clothEdgeVerts: Int32Array = new Int32Array(2 * clothEdges.length);
  const clothEdgeLengths: Float64Array = new Float64Array(clothEdges.length);
  for (let i: number = 0; i < clothEdges.length; ++i) {
    const e: IndexedClothFeature = clothEdges[i]!;
    clothEdgeVerts[2 * i] = e[0]!;
    clothEdgeVerts[2 * i + 1] = e[1]!;
    clothEdgeLengths[i] = lengths[i]!;
  }
  const clothPointIds: Int32Array = new Int32Array(clothPoints.length);
  for (let i: number = 0; i < clothPoints.length; ++i) clothPointIds[i] = clothPoints[i]![0]!;

  const selfFaceGrid: ISelfGrid | undefined = useSelfGrid ? createSelfGrid(clothFaces.length) : undefined;
  const selfEdgeGrid: ISelfGrid | undefined = useSelfGrid ? createSelfGrid(clothEdges.length) : undefined;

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
  // Enumerating a small cloth or a small surface costs less than keeping a list.
  const near = stationaryIndex !== undefined && useSelfGrid
    ? prepareGarmentNearPairs({
        count,
        positions,
        steps,
        activation,
        enumerate: (accept, margin): void => {
          stationaryIndex.visit(false, accept, undefined, undefined, margin);
          visitSelfGrid(false, accept, undefined, margin);
        },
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

  let curAccept: GarmentPairVisitor = (): void => {};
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

  function visitSelfGrid(
    sweep: boolean,
    accept: GarmentPairVisitor,
    onChunk?: () => number,
    /** Metres that every feature grows by. */
    margin: number = 0,
  ): void {
    // One box of each pair carries the growth of both.
    const inner: number = thickness + activation + 2 * margin;
    const fg: ISelfGrid = selfFaceGrid!;
    const eg: ISelfGrid = selfEdgeGrid!;
    const fBounds: Float64Array = fg.bounds;
    const eBounds: Float64Array = eg.bounds;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;

    for (let i: number = 0; i < clothFaces.length; ++i) {
      const f3: number = 3 * i;
      const a: number = 3 * clothFaceVerts[f3]!;
      const b: number = 3 * clothFaceVerts[f3 + 1]!;
      const c: number = 3 * clothFaceVerts[f3 + 2]!;
      let x0: number = positions[a]!;
      let x1: number = x0;
      let y0: number = positions[a + 1]!;
      let y1: number = y0;
      let z0: number = positions[a + 2]!;
      let z1: number = z0;
      const bx: number = positions[b]!;
      const by: number = positions[b + 1]!;
      const bz: number = positions[b + 2]!;
      if (bx < x0) x0 = bx;
      if (bx > x1) x1 = bx;
      if (by < y0) y0 = by;
      if (by > y1) y1 = by;
      if (bz < z0) z0 = bz;
      if (bz > z1) z1 = bz;
      const cx: number = positions[c]!;
      const cy: number = positions[c + 1]!;
      const cz: number = positions[c + 2]!;
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
      if (cz < z0) z0 = cz;
      if (cz > z1) z1 = cz;
      if (sweep) {
        const eax: number = ends[a]!;
        const eay: number = ends[a + 1]!;
        const eaz: number = ends[a + 2]!;
        if (eax < x0) x0 = eax;
        if (eax > x1) x1 = eax;
        if (eay < y0) y0 = eay;
        if (eay > y1) y1 = eay;
        if (eaz < z0) z0 = eaz;
        if (eaz > z1) z1 = eaz;
        const ebx: number = ends[b]!;
        const eby: number = ends[b + 1]!;
        const ebz: number = ends[b + 2]!;
        if (ebx < x0) x0 = ebx;
        if (ebx > x1) x1 = ebx;
        if (eby < y0) y0 = eby;
        if (eby > y1) y1 = eby;
        if (ebz < z0) z0 = ebz;
        if (ebz > z1) z1 = ebz;
        const ecx: number = ends[c]!;
        const ecy: number = ends[c + 1]!;
        const ecz: number = ends[c + 2]!;
        if (ecx < x0) x0 = ecx;
        if (ecx > x1) x1 = ecx;
        if (ecy < y0) y0 = ecy;
        if (ecy > y1) y1 = ecy;
        if (ecz < z0) z0 = ecz;
        if (ecz > z1) z1 = ecz;
      }
      x0 -= inner;
      y0 -= inner;
      z0 -= inner;
      x1 += inner;
      y1 += inner;
      z1 += inner;
      const b6: number = 6 * i;
      fBounds[b6] = x0;
      fBounds[b6 + 1] = y0;
      fBounds[b6 + 2] = z0;
      fBounds[b6 + 3] = x1;
      fBounds[b6 + 4] = y1;
      fBounds[b6 + 5] = z1;
      if (x0 < minX) minX = x0;
      if (y0 < minY) minY = y0;
      if (z0 < minZ) minZ = z0;
      if (x1 > maxX) maxX = x1;
      if (y1 > maxY) maxY = y1;
      if (z1 > maxZ) maxZ = z1;
    }

    for (let i: number = 0; i < clothEdges.length; ++i) {
      const e2: number = 2 * i;
      const a: number = 3 * clothEdgeVerts[e2]!;
      const b: number = 3 * clothEdgeVerts[e2 + 1]!;
      let x0: number = positions[a]!;
      let x1: number = x0;
      let y0: number = positions[a + 1]!;
      let y1: number = y0;
      let z0: number = positions[a + 2]!;
      let z1: number = z0;
      const bx: number = positions[b]!;
      const by: number = positions[b + 1]!;
      const bz: number = positions[b + 2]!;
      if (bx < x0) x0 = bx;
      if (bx > x1) x1 = bx;
      if (by < y0) y0 = by;
      if (by > y1) y1 = by;
      if (bz < z0) z0 = bz;
      if (bz > z1) z1 = bz;
      if (sweep) {
        const eax: number = ends[a]!;
        const eay: number = ends[a + 1]!;
        const eaz: number = ends[a + 2]!;
        if (eax < x0) x0 = eax;
        if (eax > x1) x1 = eax;
        if (eay < y0) y0 = eay;
        if (eay > y1) y1 = eay;
        if (eaz < z0) z0 = eaz;
        if (eaz > z1) z1 = eaz;
        const ebx: number = ends[b]!;
        const eby: number = ends[b + 1]!;
        const ebz: number = ends[b + 2]!;
        if (ebx < x0) x0 = ebx;
        if (ebx > x1) x1 = ebx;
        if (eby < y0) y0 = eby;
        if (eby > y1) y1 = eby;
        if (ebz < z0) z0 = ebz;
        if (ebz > z1) z1 = ebz;
      }
      const b6: number = 6 * i;
      eBounds[b6] = x0 - inner;
      eBounds[b6 + 1] = y0 - inner;
      eBounds[b6 + 2] = z0 - inner;
      eBounds[b6 + 3] = x1 + inner;
      eBounds[b6 + 4] = y1 + inner;
      eBounds[b6 + 5] = z1 + inner;
    }

    const invX: number = maxX > minX ? SELF_VOX_X / (maxX - minX) : 0;
    const invY: number = maxY > minY ? SELF_VOX_Y / (maxY - minY) : 0;
    const invZ: number = maxZ > minZ ? SELF_VOX_Z / (maxZ - minZ) : 0;
    binSelfGrid(fg, minX, minY, minZ, invX, invY, invZ);
    binSelfGrid(eg, minX, minY, minZ, invX, invY, invZ);

    // 1. Cloth points vs cloth faces
    const fOff: Int32Array = fg.cellOffsets;
    const fEntries: Int32Array = fg.entries;
    const fMark: Uint32Array = fg.queryMark;
    const fOver: Int32Array = fg.overflow;
    const fOverCount: number = fg.overflowCount;
    for (let idx: number = 0; idx < clothPointIds.length; ++idx) {
      const p: number = clothPointIds[idx]!;
      const pHeld: boolean = isHeld[p] === 1;
      const p3: number = 3 * p;
      let x0: number = positions[p3]!;
      let x1: number = x0;
      let y0: number = positions[p3 + 1]!;
      let y1: number = y0;
      let z0: number = positions[p3 + 2]!;
      let z1: number = z0;
      if (sweep) {
        const ex: number = ends[p3]!;
        const ey: number = ends[p3 + 1]!;
        const ez: number = ends[p3 + 2]!;
        if (ex < x0) x0 = ex;
        if (ex > x1) x1 = ex;
        if (ey < y0) y0 = ey;
        if (ey > y1) y1 = ey;
        if (ez < z0) z0 = ez;
        if (ez > z1) z1 = ez;
      }
      const ix0: number = clampSelfVoxel(Math.floor((x0 - minX) * invX), SELF_VOX_X);
      const ix1: number = clampSelfVoxel(Math.floor((x1 - minX) * invX), SELF_VOX_X);
      const iy0: number = clampSelfVoxel(Math.floor((y0 - minY) * invY), SELF_VOX_Y);
      const iy1: number = clampSelfVoxel(Math.floor((y1 - minY) * invY), SELF_VOX_Y);
      const iz0: number = clampSelfVoxel(Math.floor((z0 - minZ) * invZ), SELF_VOX_Z);
      const iz1: number = clampSelfVoxel(Math.floor((z1 - minZ) * invZ), SELF_VOX_Z);
      if (ix0 === ix1 && iy0 === iy1 && iz0 === iz1) {
        const cell: number = (ix0 * SELF_VOX_Y + iy0) * SELF_VOX_Z + iz0;
        const end: number = fOff[cell + 1]!;
        for (let k: number = fOff[cell]!; k < end; ++k) {
          const slot: number = fEntries[k]!;
          const q6: number = 6 * slot;
          if (
            x0 <= fBounds[q6 + 3]! && fBounds[q6]! <= x1 &&
            y0 <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= y1 &&
            z0 <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= z1
          ) {
            const f3: number = 3 * slot;
            const a: number = clothFaceVerts[f3]!;
            const b: number = clothFaceVerts[f3 + 1]!;
            const c: number = clothFaceVerts[f3 + 2]!;
            if (!(meets(p, a) || meets(p, b) || meets(p, c) || (pHeld && clothFaceFree[slot] === 0)))
              accept(false, p, a, b, c, thickness, 0);
          }
        }
      } else {
        if (fg.queryGen === 0xffffffff) {
          fMark.fill(0);
          fg.queryGen = 0;
        }
        const stamp: number = ++fg.queryGen;
        for (let ix: number = ix0; ix <= ix1; ++ix) {
          const xOff: number = ix * SELF_VOX_Y * SELF_VOX_Z;
          for (let iy: number = iy0; iy <= iy1; ++iy) {
            const xyOff: number = xOff + iy * SELF_VOX_Z;
            for (let iz: number = iz0; iz <= iz1; ++iz) {
              const cell: number = xyOff + iz;
              const end: number = fOff[cell + 1]!;
              for (let k: number = fOff[cell]!; k < end; ++k) {
                const slot: number = fEntries[k]!;
                if (fMark[slot] === stamp) continue;
                fMark[slot] = stamp;
                const q6: number = 6 * slot;
                if (
                  x0 <= fBounds[q6 + 3]! && fBounds[q6]! <= x1 &&
                  y0 <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= y1 &&
                  z0 <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= z1
                ) {
                  const f3: number = 3 * slot;
                  const a: number = clothFaceVerts[f3]!;
                  const b: number = clothFaceVerts[f3 + 1]!;
                  const c: number = clothFaceVerts[f3 + 2]!;
                  if (!(meets(p, a) || meets(p, b) || meets(p, c) || (pHeld && clothFaceFree[slot] === 0)))
                    accept(false, p, a, b, c, thickness, 0);
                }
              }
            }
          }
        }
      }
      for (let k: number = 0; k < fOverCount; ++k) {
        const slot: number = fOver[k]!;
        const q6: number = 6 * slot;
        if (
          x0 <= fBounds[q6 + 3]! && fBounds[q6]! <= x1 &&
          y0 <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= y1 &&
          z0 <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= z1
        ) {
          const f3: number = 3 * slot;
          const a: number = clothFaceVerts[f3]!;
          const b: number = clothFaceVerts[f3 + 1]!;
          const c: number = clothFaceVerts[f3 + 2]!;
          if (!(meets(p, a) || meets(p, b) || meets(p, c) || (pHeld && clothFaceFree[slot] === 0)))
            accept(false, p, a, b, c, thickness, 0);
        }
      }
      if (onChunk !== undefined && (idx & 31) === 31 && onChunk() <= 0) return;
    }

    // 2. Cloth edges vs cloth edges (slot > i)
    const eOff: Int32Array = eg.cellOffsets;
    const eEntries: Int32Array = eg.entries;
    const eMark: Uint32Array = eg.queryMark;
    const eOver: Int32Array = eg.overflow;
    const eOverCount: number = eg.overflowCount;
    for (let i: number = 0; i < clothEdges.length; ++i) {
      const i2: number = 2 * i;
      const a: number = clothEdgeVerts[i2]!;
      const b: number = clothEdgeVerts[i2 + 1]!;
      const loose: boolean = clothEdgeFree[i] === 1;
      const lenScale: number = 1e-3 * clothEdgeLengths[i]!;
      const b6: number = 6 * i;
      // Unpadded edge bounds = stored padded bounds shrunk by inner.
      const x0: number = eBounds[b6]! + inner;
      const y0: number = eBounds[b6 + 1]! + inner;
      const z0: number = eBounds[b6 + 2]! + inner;
      const x1: number = eBounds[b6 + 3]! - inner;
      const y1: number = eBounds[b6 + 4]! - inner;
      const z1: number = eBounds[b6 + 5]! - inner;
      const ix0: number = clampSelfVoxel(Math.floor((x0 - minX) * invX), SELF_VOX_X);
      const ix1: number = clampSelfVoxel(Math.floor((x1 - minX) * invX), SELF_VOX_X);
      const iy0: number = clampSelfVoxel(Math.floor((y0 - minY) * invY), SELF_VOX_Y);
      const iy1: number = clampSelfVoxel(Math.floor((y1 - minY) * invY), SELF_VOX_Y);
      const iz0: number = clampSelfVoxel(Math.floor((z0 - minZ) * invZ), SELF_VOX_Z);
      const iz1: number = clampSelfVoxel(Math.floor((z1 - minZ) * invZ), SELF_VOX_Z);
      if (ix0 === ix1 && iy0 === iy1 && iz0 === iz1) {
        const cell: number = (ix0 * SELF_VOX_Y + iy0) * SELF_VOX_Z + iz0;
        const end: number = eOff[cell + 1]!;
        for (let k: number = eOff[cell]!; k < end; ++k) {
          const slot: number = eEntries[k]!;
          if (slot <= i) continue;
          const q6: number = 6 * slot;
          if (
            x0 <= eBounds[q6 + 3]! && eBounds[q6]! <= x1 &&
            y0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= y1 &&
            z0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= z1
          ) {
            const s2: number = 2 * slot;
            const c: number = clothEdgeVerts[s2]!;
            const d: number = clothEdgeVerts[s2 + 1]!;
            if (!(meets(a, c) || meets(a, d) || meets(b, c) || meets(b, d) ||
                !(loose || clothEdgeFree[slot] === 1)))
              accept(true, a, b, c, d, thickness, lenScale * clothEdgeLengths[slot]!);
          }
        }
      } else {
        if (eg.queryGen === 0xffffffff) {
          eMark.fill(0);
          eg.queryGen = 0;
        }
        const stamp: number = ++eg.queryGen;
        for (let ix: number = ix0; ix <= ix1; ++ix) {
          const xOff: number = ix * SELF_VOX_Y * SELF_VOX_Z;
          for (let iy: number = iy0; iy <= iy1; ++iy) {
            const xyOff: number = xOff + iy * SELF_VOX_Z;
            for (let iz: number = iz0; iz <= iz1; ++iz) {
              const cell: number = xyOff + iz;
              const end: number = eOff[cell + 1]!;
              for (let k: number = eOff[cell]!; k < end; ++k) {
                const slot: number = eEntries[k]!;
                if (slot <= i || eMark[slot] === stamp) continue;
                eMark[slot] = stamp;
                const q6: number = 6 * slot;
                if (
                  x0 <= eBounds[q6 + 3]! && eBounds[q6]! <= x1 &&
                  y0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= y1 &&
                  z0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= z1
                ) {
                  const s2: number = 2 * slot;
                  const c: number = clothEdgeVerts[s2]!;
                  const d: number = clothEdgeVerts[s2 + 1]!;
                  if (!(meets(a, c) || meets(a, d) || meets(b, c) || meets(b, d) ||
                      !(loose || clothEdgeFree[slot] === 1)))
                    accept(true, a, b, c, d, thickness, lenScale * clothEdgeLengths[slot]!);
                }
              }
            }
          }
        }
      }
      for (let k: number = 0; k < eOverCount; ++k) {
        const slot: number = eOver[k]!;
        if (slot <= i) continue;
        const q6: number = 6 * slot;
        if (
          x0 <= eBounds[q6 + 3]! && eBounds[q6]! <= x1 &&
          y0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= y1 &&
          z0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= z1
        ) {
          const s2: number = 2 * slot;
          const c: number = clothEdgeVerts[s2]!;
          const d: number = clothEdgeVerts[s2 + 1]!;
          if (!(meets(a, c) || meets(a, d) || meets(b, c) || meets(b, d) ||
              !(loose || clothEdgeFree[slot] === 1)))
            accept(true, a, b, c, d, thickness, lenScale * clothEdgeLengths[slot]!);
        }
      }
      if (onChunk !== undefined && (i & 31) === 31 && onChunk() <= 0) return;
    }
  }

  /** Visit every pair whose boxes meet, with its offset and rest product. */
  function visit(
    sweep: boolean,
    accept: GarmentPairVisitor,
    /** Cut the travel of a feature before its box is drawn. */
    shorten: (feature: IndexedClothFeature) => void = noopShorten,
    onSkinChunk?: () => number,
    initialLimit: number = 1,
  ): void {
    if (near !== undefined) {
      const covered: number = near.visit(sweep, accept, initialLimit, onSkinChunk !== undefined);
      if (covered >= (sweep ? initialLimit : 0)) return;
      if (covered > 0) {
        // The list held every contact on this first part. Any later one needs a full visit.
        initialLimit = onSkinChunk!();
        if (initialLimit <= covered) return;
        for (let i: number = 0; i < 3 * count; ++i) ends[i] = positions[i]! + initialLimit * steps[i]!;
      }
    }
    curAccept = accept;
    const mode = sweep ? "swept" : "still";
    if (stationaryIndex !== undefined) {
      stationaryIndex.visit(sweep, accept, onSkinChunk, initialLimit);
      if (sweep && onSkinChunk !== undefined) {
        const nextLimit: number = onSkinChunk();
        if (nextLimit <= 0) return;
        const endCount: number = 3 * count;
        for (let i: number = 0; i < endCount; ++i)
          ends[i] = positions[i]! + nextLimit * steps[i]!;
      }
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
    if (useSelfGrid) {
      visitSelfGrid(sweep, accept, sweep ? onSkinChunk : undefined);
      return;
    }
    const faces: IndexedClothSweptQuery = refitFaces!(moments[mode]);
    const edges: IndexedClothSweptQuery = refitEdges!(moments[mode]);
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
  let lastPairs: IGarmentPair[] = [];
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
  /** Earliest new impact at each vertex. */
  const firsts: Float64Array = new Float64Array(length / 3);
  return {
    positions,
    steps,
    impacts: (known): { share: number; pairs: IGarmentImpact[] } => {
      const found: IGarmentImpact[] = [];
      let share: number = 1;
      firsts.fill(1);
      const endCount: number = moving ? ends.length : 3 * count;
      for (let i: number = 0; i < endCount; ++i) ends[i] = positions[i]! + steps[i]!;
      visit(true, (edges, a, b, c, d, offset, parallel) => {
        quad[0] = a;
        quad[1] = b;
        quad[2] = c;
        quad[3] = d;
        // Later than the first of all its vertices, a pair changes nothing.
        const last: number = Math.max(firsts[a]!, firsts[b]!, firsts[c]!, firsts[d]!);
        const time: number = advanceGarmentPair(edges, quad, positions, steps, offset, last, advanceScratch);
        if (time >= last) return;
        if (time < share) share = time;
        if (known(edges, a, b, c, d)) return;
        for (const v of quad) if (time < firsts[v]!) firsts[v] = time;
        found.push({ edges, vertices: [a, b, c, d], offset, parallel, time });
      });
      return {
        share,
        pairs: found.filter(({ vertices, time }) => time < 1 - SIMULTANEOUS &&
          vertices.some((v) => time <= firsts[v]! + SIMULTANEOUS)),
      };
    },
    collect: (): IGarmentPair[] => {
      const pairs: IGarmentPair[] = [];
      collectPairs = pairs;
      visit(false, collectAccept);
      lastPairs = pairs;
      return pairs;
    },
    advance: (limit: number): number => {
      advanceTime = limit;
      advanceBatchCount = 0;
      if (lastPairs.length > 0) {
        for (let i: number = 0; i < lastPairs.length; ++i) {
          const pair: IGarmentPair = lastPairs[i]!;
          const v = pair.vertices;
          advanceAccept(pair.edges, v[0]!, v[1]!, v[2]!, v[3]!, pair.offset);
        }
        flushAdvance();
        if (advanceTime <= 0) return 0;
      }
      const endCount: number = moving ? ends.length : 3 * count;
      for (let i: number = 0; i < endCount; ++i)
        ends[i] = positions[i]! + advanceTime * steps[i]!;
      visit(true, advanceAccept, advanceShorten, flushAdvanceChunk, advanceTime);
      flushAdvance();
      return advanceTime;
    },
  };
}

function createSelfGrid(count: number): ISelfGrid {
  return {
    count,
    bounds: new Float64Array(6 * count),
    cellBoxes: new Uint8Array(6 * count),
    cellCounts: new Int32Array(SELF_NUM_CELLS),
    cellOffsets: new Int32Array(SELF_NUM_CELLS + 1),
    cellWrite: new Int32Array(SELF_NUM_CELLS),
    entries: new Int32Array(Math.max(16, count * 8)),
    overflow: new Int32Array(count),
    overflowCount: 0,
    queryMark: new Uint32Array(count),
    queryGen: 0,
  };
}

function binSelfGrid(
  grid: ISelfGrid,
  gMinX: number,
  gMinY: number,
  gMinZ: number,
  invX: number,
  invY: number,
  invZ: number,
): void {
  const { count, bounds, cellBoxes, cellCounts, cellOffsets, cellWrite, overflow } = grid;
  cellCounts.fill(0);
  let overCount: number = 0;
  let totalEntries: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const b6: number = 6 * i;
    const ix0: number = clampSelfVoxel(Math.floor((bounds[b6]! - gMinX) * invX), SELF_VOX_X);
    const ix1: number = clampSelfVoxel(Math.floor((bounds[b6 + 3]! - gMinX) * invX), SELF_VOX_X);
    const iy0: number = clampSelfVoxel(Math.floor((bounds[b6 + 1]! - gMinY) * invY), SELF_VOX_Y);
    const iy1: number = clampSelfVoxel(Math.floor((bounds[b6 + 4]! - gMinY) * invY), SELF_VOX_Y);
    const iz0: number = clampSelfVoxel(Math.floor((bounds[b6 + 2]! - gMinZ) * invZ), SELF_VOX_Z);
    const iz1: number = clampSelfVoxel(Math.floor((bounds[b6 + 5]! - gMinZ) * invZ), SELF_VOX_Z);
    cellBoxes[b6] = ix0;
    cellBoxes[b6 + 1] = ix1;
    cellBoxes[b6 + 2] = iy0;
    cellBoxes[b6 + 3] = iy1;
    cellBoxes[b6 + 4] = iz0;
    cellBoxes[b6 + 5] = iz1;
    const span: number = (ix1 - ix0 + 1) * (iy1 - iy0 + 1) * (iz1 - iz0 + 1);
    if (span > SELF_MAX_CELLS) {
      overflow[overCount++] = i;
      cellBoxes[b6] = 255;
      continue;
    }
    totalEntries += span;
    for (let ix: number = ix0; ix <= ix1; ++ix) {
      const xOff: number = ix * SELF_VOX_Y * SELF_VOX_Z;
      for (let iy: number = iy0; iy <= iy1; ++iy) {
        const xyOff: number = xOff + iy * SELF_VOX_Z;
        for (let iz: number = iz0; iz <= iz1; ++iz) {
          ++cellCounts[xyOff + iz]!;
        }
      }
    }
  }
  grid.overflowCount = overCount;
  let running: number = 0;
  for (let c: number = 0; c < SELF_NUM_CELLS; ++c) {
    cellOffsets[c] = running;
    cellWrite[c] = running;
    running += cellCounts[c]!;
  }
  cellOffsets[SELF_NUM_CELLS] = running;
  if (totalEntries > grid.entries.length) {
    let nextCap: number = grid.entries.length;
    while (nextCap < totalEntries) nextCap *= 2;
    grid.entries = new Int32Array(nextCap);
  }
  const entries: Int32Array = grid.entries;
  for (let i: number = 0; i < count; ++i) {
    const b6: number = 6 * i;
    const ix0: number = cellBoxes[b6]!;
    if (ix0 === 255) continue;
    const ix1: number = cellBoxes[b6 + 1]!;
    const iy0: number = cellBoxes[b6 + 2]!;
    const iy1: number = cellBoxes[b6 + 3]!;
    const iz0: number = cellBoxes[b6 + 4]!;
    const iz1: number = cellBoxes[b6 + 5]!;
    for (let ix: number = ix0; ix <= ix1; ++ix) {
      const xOff: number = ix * SELF_VOX_Y * SELF_VOX_Z;
      for (let iy: number = iy0; iy <= iy1; ++iy) {
        const xyOff: number = xOff + iy * SELF_VOX_Z;
        for (let iz: number = iz0; iz <= iz1; ++iz) {
          const cell: number = xyOff + iz;
          entries[cellWrite[cell]!++] = i;
        }
      }
    }
  }
}

function clampSelfVoxel(index: number, limit: number): number {
  return index < 0 ? 0 : index >= limit ? limit - 1 : index;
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
