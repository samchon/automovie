import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCollisionComparisonCounts,
  IAutoMovieCompilerInspection,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieSubjectBox,
  IAutoMovieUnavailableCollisionPair,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import { contactMidpoint } from "../physical-geometry/contactMidpoint";
import { readPhysicalContact } from "../physical-geometry/readPhysicalContact";
import { withinPhysicalBounds } from "../physical-geometry/withinPhysicalBounds";
import type { ISweptBoundedItem } from "../spatial-search/ISweptBoundedItem";
import { sweepBipartiteBoundedPairs } from "../spatial-search/sweepBipartiteBoundedPairs";
import { sweepBoundedPairs } from "../spatial-search/sweepBoundedPairs";
import { activeAllowances } from "./activeAllowances";
import { classifyContact } from "./classifyContact";

export const measureScene: IAutoMovieCompilerInspection["scene"] = (
  request,
  exclusions,
) => {
  const { seconds, allowances = [], refinement, tolerance } = request;
  // Two sweep margins must cover the stated tolerance even when halving
  // an odd number of subnormal steps rounds down. Compare the full gap below.
  const half = tolerance / 2;
  const margin = half + half < tolerance ? tolerance - half : half;
  let depths: ReturnType<typeof activeAllowances> | undefined;
  function allowanceFor(first: string, second: string): number | null {
    if (allowances.length === 0) return null;
    depths ??= activeAllowances(allowances, seconds);
    return depths.get(first)?.get(second) ?? null;
  }
  const compared = { groups: 0, regions: 0, parts: 0, shapes: 0 };
  const findings: IAutoMovieSceneCollision.IFinding[] = [];
  const gap = { near: 0, far: 0, distance: 0 };
  const shapes = new Map<IAutoMoviePhysicalShape, IShapeUse>();
  let retained = 0;
  function placed(shape: IAutoMoviePhysicalShape): IShapeUse["bounds"] {
    const known = shapes.get(shape);
    if (known) {
      known.repeated = true;
      return known.bounds;
    }
    const bounds = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape, true);
    shapes.set(shape, { bounds, repeated: false });
    return bounds;
  }
  function contact(a: IAutoMoviePhysicalShape, b: IAutoMoviePhysicalShape): PairReader {
    const first = shapes.get(a);
    const known = first?.pairs?.get(b);
    if (known) return known;
    const read = AutoMovieGeometryPhysics.prepareShapePairContact(a, b);
    // A unique pair cannot recur. Keep at most one workspace per part in
    // total, even when the same group of shapes occurs twice in a crowd.
    if (first && retained < request.parts.length && (first.repeated || shapes.get(b)?.repeated)) {
      (first.pairs ??= new Map()).set(b, read);
      ++retained;
    }
    return read;
  }
  const unboundedParts: string[] = [];
  const proxyParts: string[] = [];
  const unavailablePairs: IAutoMovieUnavailableCollisionPair[] = [];
  const internal: Map<string, IAutoMovieSceneCollision.IGroup> = new Map();
  const groups: Map<string, ICluster> = new Map();
  let budgetExhausted: boolean = false;
  let remaining: number = request.maxComparisons;
  function spend(kind: keyof IAutoMovieCollisionComparisonCounts): boolean {
    if (remaining < 1) {
      budgetExhausted = true;
      return false;
    }
    remaining--;
    compared[kind]++;
    return true;
  }
  const comparePair = (
    a: IAutoMovieUnavailableCollisionPair,
    b: IAutoMovieUnavailableCollisionPair,
  ): number =>
    orderText(a.first, b.first) || orderText(a.second, b.second);
  // Fix traversal before charging the finite budget, including group and region ties.
  for (
    const { id, geometry, group, region } of
    [...request.parts].sort((a, b) => orderText(a.id, b.id))
  ) {
    if (!geometry) {
      unboundedParts.push(id);
      continue;
    }
    if (geometry.kind === "shape" && geometry.basis === "proxy")
      proxyParts.push(id);
    const bounds: IAutoMovieSubjectBox = geometry.kind === "envelope"
      ? geometry.bounds
      : placed(geometry.collider.shape)(geometry.collider.pose);
    const bounded: boolean = hasExtent(bounds.min.x, bounds.max.x) &&
      hasExtent(bounds.min.y, bounds.max.y) &&
      hasExtent(bounds.min.z, bounds.max.z);
    if (!bounded) {
      unboundedParts.push(id);
      continue;
    }
    const key: string = groupKey(group, id);
    if (group && groups.has(key)) internal.set(key, group);
    append(groups, key, { key: id, id, geometry, bounds, margin, region });
  }
  function compare(a: ICluster, b: ICluster): void {
    sweepBipartiteBoundedPairs(a.leaves, b.leaves, (
      p: ILeaf,
      q: ILeaf,
      separated: boolean,
    ): boolean => {
      if (separated) return spend("parts");
      const [x, y] = p.id < q.id ? [p, q] : [q, p];
      const first: string = x.id;
      const second: string = y.id;
      if (
        exclusions?.get(first)?.has(second) || exclusions?.get(second)?.has(first)
      )
        return true;
      if (!spend("parts")) return false;
      if (!withinPhysicalBounds(x.bounds, y.bounds, tolerance)) return true;
      if (x.geometry.kind === "envelope" || y.geometry.kind === "envelope") {
        const allowance: number | null = allowanceFor(first, second);
        findings.push({ first, second, seconds, allowance, basis: "envelope", status: "candidate",
          separation: null, separationLower: null, point: null });
        return true;
      }
      const basis = x.geometry.basis === "displayed" && y.geometry.basis === "displayed" ? "displayed" : "proxy";
      if (!spend("shapes")) return false;
      let hit: IAutoMoviePhysicalShapePairContact | null;
      try {
        const a = x.geometry.collider, b = y.geometry.collider;
        hit = readPhysicalContact(a, b, tolerance, gap, contact(a.shape, b.shape));
      } catch {
        unavailablePairs.push({ first, second });
        return true;
      }
      if (hit === null) return true;
      const allowance: number | null = allowanceFor(first, second);
      // A binary64 limit is exceeded exactly when the upward-rounded
      // depth exceeds it. Keep the nearest separation for display.
      findings.push({ first, second, seconds, allowance, point: contactMidpoint(hit), basis,
        separation: hit.distance, separationLower: gap.near,
        status: classifyContact(basis, -gap.near, tolerance, allowance) });
      return true;
    });
  }
  const clusters: ICluster[] = [...groups.values()];
  sweepBoundedPairs(clusters, (
    a: ICluster,
    b: ICluster,
    separated: boolean,
  ): boolean => {
    if (!spend("groups")) return false;
    if (separated) return true;
    if (!withinPhysicalBounds(a.bounds, b.bounds, tolerance)) return true;
    if (refinement === "region") {
      sweepBipartiteBoundedPairs(regions(a), regions(b), (
        x: ICluster,
        y: ICluster,
        regionSeparated: boolean,
      ): boolean => {
        if (!spend("regions")) return false;
        if (regionSeparated) return true;
        if (withinPhysicalBounds(x.bounds, y.bounds, tolerance)) compare(x, y);
        return !budgetExhausted;
      });
    } else compare(a, b);
    return !budgetExhausted;
  });
  findings.sort(comparePair);
  unavailablePairs.sort(comparePair);
  return {
    findings,
    unboundedParts,
    proxyParts,
    unavailablePairs,
    internalGroups: [...internal.values()],
    budgetExhausted,
    compared,
  };
};

type PairReader = ReturnType<typeof AutoMovieGeometryPhysics.prepareShapePairContact>;

/** Local geometry only. A pose or contact verdict is never shared between instances. */
interface IShapeUse {
  readonly bounds: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds>;
  repeated: boolean;
  pairs?: Map<IAutoMoviePhysicalShape, PairReader>;
}

interface ILeaf extends ISweptBoundedItem {
  id: string;
  region: string | undefined;
  geometry: NonNullable<IAutoMovieSceneCollision.IPart["geometry"]>;
}

interface ICluster extends ISweptBoundedItem {
  margin: number;
  leaves: ILeaf[];
  children?: ICluster[];
}

/** Whether a box ends along an axis. The extent of a box can overflow, and one that never ends is unbounded. */
function hasExtent(least: number, most: number): boolean {
  const extent: number = most - least;
  return extent >= 0 && extent < Infinity;
}

function orderText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function append(map: Map<string, ICluster>, key: string, leaf: ILeaf): void {
  const cluster: ICluster | undefined = map.get(key);
  if (!cluster) {
    const b: IAutoMovieSubjectBox = leaf.bounds;
    map.set(key, {
      key,
      bounds: {
        min: { x: b.min.x, y: b.min.y, z: b.min.z },
        max: { x: b.max.x, y: b.max.y, z: b.max.z },
      },
      margin: leaf.margin,
      leaves: [leaf],
    });
    return;
  }
  cluster.leaves.push(leaf);
  const cb: IAutoMovieSubjectBox = cluster.bounds;
  const lb: IAutoMovieSubjectBox = leaf.bounds;
  if (lb.min.x < cb.min.x) cb.min.x = lb.min.x;
  if (lb.max.x > cb.max.x) cb.max.x = lb.max.x;
  if (lb.min.y < cb.min.y) cb.min.y = lb.min.y;
  if (lb.max.y > cb.max.y) cb.max.y = lb.max.y;
  if (lb.min.z < cb.min.z) cb.min.z = lb.min.z;
  if (lb.max.z > cb.max.z) cb.max.z = lb.max.z;
}

function regionKey(region: string | undefined): string {
  return region === undefined ? "0" : `1:${region}`;
}

function groupKey(group: IAutoMovieSceneCollision.IGroup | undefined, id: string): string {
  return group ? `g:${group.kind.length}:${group.kind}:${group.id}` : `i:${id}`;
}

function regions(cluster: ICluster): ICluster[] {
  if (cluster.children) return cluster.children;
  const map: Map<string, ICluster> = new Map();
  for (const leaf of cluster.leaves) append(map, regionKey(leaf.region), leaf);
  cluster.children = [...map.values()];
  return cluster.children;
}
