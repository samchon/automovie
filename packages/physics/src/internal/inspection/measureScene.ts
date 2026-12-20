import { AutoMovieGeometryMath, AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCollisionComparisonCounts,
  IAutoMovieCompilerInspection,
  IAutoMovieContactReceipt,
  IAutoMovieSceneCollision as Scene,
  IAutoMovieSubjectBox,
  IAutoMovieUnavailableCollisionPair,
} from "@automovie/interface";

import { readPhysicalGeometryContactReceipt } from "../physical-geometry/readPhysicalGeometryContactReceipt";
import { activeAllowances } from "./activeAllowances";
import { classifyContact } from "./classifyContact";

interface ILeaf {
  id: string;
  region: string | undefined;
  geometry: NonNullable<Scene.IPart["geometry"]>;
  bounds: IAutoMovieSubjectBox;
  margin: number;
}

interface ICluster {
  leaves: ILeaf[];
  bounds: IAutoMovieSubjectBox;
  margin: number;
  children?: ICluster[];
}

const axes = ["x", "y", "z"] as const;
const FLOAT32_EPSILON: number = AutoMovieGeometryMath.pow(2, -23);

function append(map: Map<string, ICluster>, key: string, leaf: ILeaf): void {
  const cluster: ICluster | undefined = map.get(key);
  if (!cluster) {
    map.set(key, { bounds: structuredClone(leaf.bounds), margin: leaf.margin, leaves: [leaf] });
    return;
  }
  cluster.leaves.push(leaf);
  cluster.margin = Math.max(cluster.margin, leaf.margin);
  for (const axis of axes) {
    cluster.bounds.min[axis] = Math.min(cluster.bounds.min[axis], leaf.bounds.min[axis]);
    cluster.bounds.max[axis] = Math.max(cluster.bounds.max[axis], leaf.bounds.max[axis]);
  }
}

function regions(cluster: ICluster): ICluster[] {
  if (cluster.children) return cluster.children;
  const map: Map<string, ICluster> = new Map();
  for (const leaf of cluster.leaves) append(map, JSON.stringify(leaf.region ?? null), leaf);
  cluster.children = [...map.values()];
  return cluster.children;
}

function overlaps(a: ICluster | ILeaf, b: ICluster | ILeaf): boolean {
  const margin: number = Math.max(a.margin, b.margin);
  return axes.every((axis) => a.bounds.min[axis] <= b.bounds.max[axis] + margin &&
    b.bounds.min[axis] <= a.bounds.max[axis] + margin);
}

export const measureScene: IAutoMovieCompilerInspection["scene"] = (request, exclusions) => {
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
    if (!(remaining >= 1)) {
      budgetExhausted = true;
      return false;
    }
    remaining--;
    compared[kind]++;
    return true;
  }
  const order = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
  const comparePair = (a: IAutoMovieUnavailableCollisionPair, b: IAutoMovieUnavailableCollisionPair): number =>
    order(a.first, b.first) || order(a.second, b.second);
  // Fix traversal before charging the finite budget, including group and region ties.
  for (const { id, geometry, group, region } of [...request.parts].sort((a, b) => order(a.id, b.id))) {
    if (!geometry) {
      unboundedParts.push(id);
      continue;
    }
    if (geometry.kind === "shape" && geometry.basis === "proxy") proxyParts.push(id);
    const bounds: IAutoMovieSubjectBox = geometry.kind === "envelope" ? geometry.bounds :
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(geometry.collider.shape)(geometry.collider.pose);
    if (axes.some((axis) => !Number.isFinite(bounds.min[axis]) || !Number.isFinite(bounds.max[axis]) ||
        bounds.min[axis] > bounds.max[axis])) {
      unboundedParts.push(id);
      continue;
    }
    // Same native float margin as placePersistentProxyGeometry in render.
    const margin: number = 32 * FLOAT32_EPSILON * Math.max(1,
      ...axes.flatMap((axis) => [Math.abs(bounds.min[axis]), Math.abs(bounds.max[axis])]));
    const key: string = JSON.stringify(group ? [group.kind, group.id] : [id]);
    if (group && groups.has(key)) internal.set(key, group);
    append(groups, key, { id, geometry, bounds, margin, region });
  }
  function compare(a: ICluster, b: ICluster): void {
    for (const p of a.leaves) for (const q of b.leaves) {
      const [x, y] = p.id < q.id ? [p, q] : [q, p];
      const first: string = x.id;
      const second: string = y.id;
      if (exclusions?.get(first)?.has(second) || exclusions?.get(second)?.has(first)) continue;
      if (!spend("parts")) return;
      if (!overlaps(x, y)) continue;
      const allowance: number | null = depths.get(first)?.get(second) ?? null;
      if (x.geometry.kind === "envelope" || y.geometry.kind === "envelope") {
        findings.push({ first, second, seconds, allowance, basis: "envelope", status: "candidate",
          separation: null, point: null });
        continue;
      }
      if (!spend("shapes")) return;
      const basis = x.geometry.basis === "displayed" && y.geometry.basis === "displayed" ? "displayed" : "proxy";
      const margin: number = Math.max(x.margin, y.margin);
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
        continue;
      }
      if (!hit) continue;
      const { point, separation } = hit;
      findings.push({ first, second, seconds, allowance, point, separation, basis,
        status: classifyContact(basis, -separation, margin, allowance) });
    }
  }
  const clusters: ICluster[] = [...groups.values()];
  pairs: for (let i: number = 0; i < clusters.length; i++) for (let j: number = i + 1; j < clusters.length; j++) {
    const a: ICluster = clusters[i]!;
    const b: ICluster = clusters[j]!;
    if (!spend("groups")) break pairs;
    if (!overlaps(a, b)) continue;
    if (refinement === "region") {
      for (const x of regions(a)) for (const y of regions(b)) {
        if (!spend("regions")) break pairs;
        if (overlaps(x, y)) compare(x, y);
        if (budgetExhausted) break pairs;
      }
    } else compare(a, b);
    if (budgetExhausted) break pairs;
  }
  findings.sort(comparePair);
  unavailablePairs.sort(comparePair);
  return { findings, unboundedParts, proxyParts, unavailablePairs, internalGroups: [...internal.values()],
    budgetExhausted, compared };
};
