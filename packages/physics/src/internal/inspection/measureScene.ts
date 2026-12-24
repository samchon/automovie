import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import type {
  IAutoMovieCollisionComparisonCounts,
  IAutoMovieCompilerInspection,
  IAutoMovieContactReceipt,
  IAutoMovieSubjectBox,
  IAutoMovieUnavailableCollisionPair,
  IAutoMovieSceneCollision as Scene,
} from "@automovie/interface";

import { readPhysicalGeometryContactReceipt } from "../physical-geometry/readPhysicalGeometryContactReceipt";
import type { ISweptBoundedItem } from "../spatial-search/ISweptBoundedItem";
import { sweepBipartiteBoundedPairs } from "../spatial-search/sweepBipartiteBoundedPairs";
import { sweepBoundedPairs } from "../spatial-search/sweepBoundedPairs";
import { activeAllowances } from "./activeAllowances";
import { classifyContact } from "./classifyContact";

interface ILeaf extends ISweptBoundedItem {
  id: string;
  region: string | undefined;
  geometry: NonNullable<Scene.IPart["geometry"]>;
}

interface ICluster extends ISweptBoundedItem {
  margin: number;
  leaves: ILeaf[];
  children?: ICluster[];
}

const FLOAT32_EPSILON: number = AutoMovieGeometryMath.pow(2, -23);

export const measureScene: IAutoMovieCompilerInspection["scene"] = (
  request,
  exclusions,
) => {
  const { seconds, allowances = [], refinement } = request;
  const depths = activeAllowances(allowances, seconds);
  const compared = { groups: 0, regions: 0, parts: 0, shapes: 0 };
  const findings: Scene.IFinding[] = [];
  const unboundedParts: string[] = [];
  const proxyParts: string[] = [];
  const unavailablePairs: IAutoMovieUnavailableCollisionPair[] = [];
  const internal: Map<string, Scene.IGroup> = new Map();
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
      : AutoMovieGeometryPhysics.preparePhysicalShapeBounds(geometry.collider.shape)(
          geometry.collider.pose,
        );
    if (
      !Number.isFinite(bounds.min.x) || !Number.isFinite(bounds.max.x) || bounds.min.x > bounds.max.x ||
      !Number.isFinite(bounds.min.y) || !Number.isFinite(bounds.max.y) || bounds.min.y > bounds.max.y ||
      !Number.isFinite(bounds.min.z) || !Number.isFinite(bounds.max.z) || bounds.min.z > bounds.max.z
    ) {
      unboundedParts.push(id);
      continue;
    }
    // Same native float margin as placePersistentProxyGeometry in render.
    const margin: number = 32 * FLOAT32_EPSILON * Math.max(
      1,
      Math.abs(bounds.min.x), Math.abs(bounds.max.x),
      Math.abs(bounds.min.y), Math.abs(bounds.max.y),
      Math.abs(bounds.min.z), Math.abs(bounds.max.z),
    );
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
      if (!overlaps(x, y)) return true;
      const allowance: number | null = depths.get(first)?.get(second) ?? null;
      if (x.geometry.kind === "envelope" || y.geometry.kind === "envelope") {
        findings.push({ first, second, seconds, allowance, basis: "envelope", status: "candidate",
          separation: null, point: null });
        return true;
      }
      if (!spend("shapes")) return false;
      const basis = x.geometry.basis === "displayed" && y.geometry.basis === "displayed" ? "displayed" : "proxy";
      const margin: number = x.margin > y.margin ? x.margin : y.margin;
      let hit: IAutoMovieContactReceipt | null;
      try {
        const firstCollider = x.geometry.collider;
        const secondCollider = y.geometry.collider;
        hit = readPhysicalGeometryContactReceipt(firstCollider, secondCollider, seconds, margin, x.bounds, y.bounds,
          () => AutoMovieGeometryPhysics.prepareShapePairContact(firstCollider.shape, secondCollider.shape)(
            firstCollider.pose, secondCollider.pose,
          ));
      } catch {
        unavailablePairs.push({ first, second });
        return true;
      }
      if (!hit) return true;
      const { point, separation } = hit;
      findings.push({ first, second, seconds, allowance, point, separation, basis,
        status: classifyContact(basis, -separation, margin, allowance) });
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
    if (!overlaps(a, b)) return true;
    if (refinement === "region") {
      sweepBipartiteBoundedPairs(regions(a), regions(b), (
        x: ICluster,
        y: ICluster,
        regionSeparated: boolean,
      ): boolean => {
        if (!spend("regions")) return false;
        if (regionSeparated) return true;
        if (overlaps(x, y)) compare(x, y);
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
  if (leaf.margin > cluster.margin) cluster.margin = leaf.margin;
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

function groupKey(group: Scene.IGroup | undefined, id: string): string {
  return group ? `g:${group.kind.length}:${group.kind}:${group.id}` : `i:${id}`;
}

function regions(cluster: ICluster): ICluster[] {
  if (cluster.children) return cluster.children;
  const map: Map<string, ICluster> = new Map();
  for (const leaf of cluster.leaves) append(map, regionKey(leaf.region), leaf);
  cluster.children = [...map.values()];
  return cluster.children;
}

function overlaps(a: ISweptBoundedItem, b: ISweptBoundedItem): boolean {
  const margin: number = a.margin > b.margin ? a.margin : b.margin;
  const ab: IAutoMovieSubjectBox = a.bounds;
  const bb: IAutoMovieSubjectBox = b.bounds;
  return (
    ab.min.x <= bb.max.x + margin &&
    bb.min.x <= ab.max.x + margin &&
    ab.min.y <= bb.max.y + margin &&
    bb.min.y <= ab.max.y + margin &&
    ab.min.z <= bb.max.z + margin &&
    bb.min.z <= ab.max.z + margin
  );
}
