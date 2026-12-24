import type {
  IAutoMovieCompilerInspection,
  IAutoMovieContactReceipt,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { isSingularTransform } from "../displayed-geometry/isSingularTransform";
import type { IAtOutcome } from "../inspection-identity/IAtOutcome";
import type { IObserveLayerSettled } from "../inspection-identity/IObserveLayerSettled";
import { samePlainValue } from "../scene-assembly/samePlainValue";
import { COLLISION_BOUND_BUDGET_REASON } from "./COLLISION_BOUND_BUDGET_REASON";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IContactScope } from "./IContactScope";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";
import { areLocalRigidSurfacesSeparated } from "./areLocalRigidSurfacesSeparated";
import { areRigidBoxesSeparated } from "./areRigidBoxesSeparated";
import { beforeAllowanceEnd } from "./beforeAllowanceEnd";
import { compareCodeUnits } from "./compareCodeUnits";
import { contactAllowancesAtLayer } from "./contactAllowancesAtLayer";
import { createCollisionFinding } from "./createCollisionFinding";
import { inspectPlacement } from "./inspectPlacement";
import { isLocalRigidSurfaceOutside } from "./isLocalRigidSurfaceOutside";
import { measureAffineDisplacement } from "./measureAffineDisplacement";
import { observeSweptCollision } from "./observeSweptCollision";
import { prepareCollisionSolidLookup } from "./prepareCollisionSolidLookup";
import { readCollisionAllowance } from "./readCollisionAllowance";
import { readCollisionRoundingBound } from "./readCollisionRoundingBound";
import { resolveCollisionHit } from "./resolveCollisionHit";

/**
 * Evaluate only dirty overlapping broadphase pairs in a synchronized persistent
 * collision world and emit bit-exact static collision findings, coverage, and
 * settled state for downstream motion checks.
 *
 * When `expired` ends the work, the pairs left over stay in the world's line
 * and the next frame goes on with them. Until then they are no finding and the
 * layer is reported as not checked.
 */
export function observePersistentLayerCollisions(
  world: IPersistentCollisionWorld,
  props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer,
): {
  readonly result: AutoMovieRenderInspection.IPlacedSceneCollisionResult;
  readonly settled: IObserveLayerSettled;
} {
  return inspectPlacement((inspection) =>
    readPersistentLayerCollisions(inspection, world, props, layer),
  );
}

function readPersistentLayerCollisions(
  inspection: IAutoMovieCompilerInspection,
  world: IPersistentCollisionWorld,
  props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer,
): {
  readonly result: AutoMovieRenderInspection.IPlacedSceneCollisionResult;
  readonly settled: IObserveLayerSettled;
} {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const required: boolean = layer.required ?? false;
  const shotPath: string | undefined =
    layer.shotPath ??
    (props.layers.length === 1 ? props.time.shot?.path : undefined);

  function key(...parts: string[]): string {
    return JSON.stringify([layer.id, ...parts]);
  }
  function report(
    identity: string,
    status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
    reason: string,
    obligation: boolean = required,
    location?: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "paths" | "basis">,
  ): void {
    coverage.push(
      status === "checked"
        ? {
            check: "collision",
            key: identity,
            required: obligation,
            success: true,
            ...location,
          }
        : {
            check: "collision",
            key: identity,
            required: obligation,
            success: false,
            type: status,
            code: reason,
            reason,
            ...location,
          },
    );
  }

  // Snapshot the current frame's immutable parts/surfaces/reasons for downstream
  // motion span reuse (never mutated by subsequent frames).
  const proxies: readonly IPersistentBodyProxy[] = world.proxies;
  const parts: IAutoMovieSceneCollision.IPart[] = new Array(proxies.length);
  const surfaces: Map<string, ICollisionPartSurface> = new Map();
  const reasons: Map<string, string> = new Map();
  for (let i: number = 0; i < proxies.length; ++i) {
    const p: IPersistentBodyProxy = proxies[i]!;
    parts[i] = p.part;
    if (p.surface !== undefined) surfaces.set(p.id, p.surface);
    if (p.reason !== undefined) reasons.set(p.id, p.reason);
  }
  const collected: ICollectedCollisionParts = {
    parts,
    surfaces,
    reasons,
    boundsDeferred: false,
    truncated: false,
    exclusions: world.exclusions,
    owners: world.owners,
    bodies: world.bodies,
  };

  let readSolid: IFindCollisionWitnessProps["solidOf"] | undefined;
  function solidOf(id: string): CollisionSolidResult {
    if (readSolid === undefined) {
      const byId: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
      for (const part of parts) byId.set(part.id, part);
      readSolid = prepareCollisionSolidLookup(byId, surfaces);
    }
    return readSolid(id);
  }

  const budget: AutoMovieRenderInspection.IPlacedSceneCollisionLimits = {
    ...props.limits,
  };

  const allowances: readonly IAutoMovieSceneCollision.IAllowance[] =
    contactAllowancesAtLayer(
      layer.allowances,
      layer.filmContactAllowances,
      layer.localSeconds - props.time.filmTime,
      layer.localSeconds,
    );
  const depths: ReadonlyMap<string, ReadonlyMap<string, number>> =
    inspection.allowances(allowances, layer.localSeconds);
  const scopes: Map<string, IContactScope[]> = new Map();
  for (const entry of allowances) {
    if (entry.firstJoints === undefined && entry.secondJoints === undefined)
      continue;
    if (
      layer.localSeconds < entry.startSeconds ||
      !beforeAllowanceEnd(entry, layer.localSeconds)
    )
      continue;
    const ordered: boolean = entry.first < entry.second;
    const id: string = ordered
      ? `${entry.first}\u0000${entry.second}`
      : `${entry.second}\u0000${entry.first}`;
    const scope: IContactScope = {
      first: ordered ? entry.firstJoints : entry.secondJoints,
      second: ordered ? entry.secondJoints : entry.firstJoints,
      maxPenetration: entry.maxPenetration,
    };
    const active: IContactScope[] | undefined = scopes.get(id);
    if (active === undefined) scopes.set(id, [scope]);
    else active.push(scope);
  }
  // Contact depth and point belong to geometry. A clock change only
  // regrades that receipt. Surface witnesses can change with the scopes.
  for (const pair of world.pairCache.values()) {
    const active: readonly IContactScope[] | undefined = scopes.get(pair.key);
    const changed: boolean = !samePlainValue(active, pair.scopes);
    pair.scopes = active;
    const hit: IAutoMovieSceneCollision.IFinding | null = pair.hit;
    if (hit === null || world.dirtyPairs.has(pair)) continue;
    const allowance: number | null = depths.get(hit.first)?.get(hit.second) ??
      null;
    if (!changed && allowance === hit.allowance) continue;
    if (hit.basis !== "displayed") {
      pair.dirty = true;
      world.dirtyPairs.add(pair);
      continue;
    }
    pair.hit = {
      ...hit, allowance, seconds: layer.localSeconds,
      status: inspection.classify(
        hit.basis, -hit.separation!, Math.max(pair.first.margin, pair.second.margin), allowance,
      ),
    };
    pair.outcome = resolveCollisionHit({
      hit: pair.hit, surfaces, solidOf, allowances, seconds: layer.localSeconds,
      give: readGive(pair.first, pair.second), budget,
    });
  }
  const scratchInv: THREE.Matrix4 = new THREE.Matrix4();
  const scratchRel: THREE.Matrix4 = new THREE.Matrix4();
  // One pair is done in every frame, so the line gets shorter on any machine.
  let done: number = 0;
  const posed: Set<IPersistentBodyProxy> = new Set();
  for (const pair of world.dirtyPairs) {
    if (done > 0 && props.expired?.() === true) break;
    const vertices: number = countUnposedVertices(pair, posed);
    if (vertices > 0) {
      if (props.expired?.({ kind: "vertex", count: vertices }) === true)
        continue;
      posed.add(pair.first).add(pair.second);
    }
    ++done;
    world.dirtyPairs.delete(pair);
    pair.dirty = false;
    pair.unavailable = false;
    const first: IPersistentBodyProxy = pair.first;
    const second: IPersistentBodyProxy = pair.second;
    const firstGeom: IAutoMovieSceneCollision.IPart["geometry"] =
      first.part.geometry;
    const secondGeom: IAutoMovieSceneCollision.IPart["geometry"] =
      second.part.geometry;
    const give: number = readGive(first, second);
    const allowance: number | null = depths.get(first.id)?.get(second.id) ??
      null;

    if (firstGeom?.kind === "shape" && secondGeom?.kind === "shape") {
      pair.relElements = null;
      pair.certifiedGap = 0;
      const margin: number = Math.max(first.margin, second.margin);
      let contact: IAutoMovieContactReceipt | null;
      try {
        contact = props.geometry.contact(
          firstGeom.collider,
          secondGeom.collider,
          layer.localSeconds,
          margin,
        );
      } catch (_error) {
        pair.hit = null;
        pair.outcome = null;
        pair.unavailable = true;
        continue;
      }
      if (contact === null || contact.separation > margin) {
        pair.hit = null;
        pair.outcome = null;
        continue;
      }
      const basis: "displayed" | "proxy" =
        firstGeom.basis === "displayed" && secondGeom.basis === "displayed"
          ? "displayed"
          : "proxy";
      const hit: IAutoMovieSceneCollision.IFinding = {
        first: first.id,
        second: second.id,
        seconds: layer.localSeconds,
        basis,
        status: inspection.classify(
          basis,
          -contact.separation,
          margin,
          allowance,
        ),
        separation: contact.separation,
        point: { ...contact.point },
        allowance,
      };
      pair.hit = hit;
      pair.outcome = resolveCollisionHit({
        hit,
        surfaces,
        solidOf,
        allowances,
        seconds: layer.localSeconds,
        give,
        budget,
      });
      continue;
    }

    const hit: IAutoMovieSceneCollision.IFinding = {
      first: first.id,
      second: second.id,
      seconds: layer.localSeconds,
      basis: "envelope",
      status: "candidate",
      separation: null,
      point: null,
      allowance,
    };
    pair.hit = hit;

    const surfA: ICollisionPartSurface | undefined = first.surface;
    const surfB: ICollisionPartSurface | undefined = second.surface;
    const snapA: IRigidSurfaceSnapshot | undefined =
      surfA !== undefined && surfA.owns === undefined
        ? surfA.rigidSnapshot
        : undefined;
    const snapB: IRigidSurfaceSnapshot | undefined =
      surfB !== undefined && surfB.owns === undefined
        ? surfB.rigidSnapshot
        : undefined;
    // The margin both rigid proofs below failed at, so the witness search
    // does not run them again.
    let rejected: number | undefined;

    if (
      snapA !== undefined &&
      snapB !== undefined &&
      snapA.topology.closed &&
      snapB.topology.closed
    ) {
      const worldMargin: number = readCollisionRoundingBound([
        [snapA.topology.bounds, snapA.world],
        [snapB.topology.bounds, snapB.world],
      ]);

      if (
        tryReuseClearance(
          pair,
          snapA,
          snapB,
          give,
          worldMargin,
          scratchInv,
          scratchRel,
        )
      )
        continue;

      const boxGap: number | null = areRigidBoxesSeparated(
        snapA.topology.bounds,
        snapA.world,
        snapB.topology.bounds,
        snapB.world,
        worldMargin,
      );
      if (boxGap !== null) {
        pair.outcome = { success: true, type: "clear" };
        storeRigidClearanceProof(
          pair,
          snapA,
          snapB,
          give,
          boxGap,
          scratchInv,
          scratchRel,
        );
        continue;
      }

      const provenGap: number | null = areLocalRigidSurfacesSeparated(
        snapA.topology,
        snapA.world,
        snapB.topology,
        snapB.world,
        worldMargin,
      );
      if (
        provenGap !== null &&
        isLocalRigidSurfaceOutside(
          snapA.topology,
          snapA.world,
          snapB.topology,
          snapB.world,
        ) &&
        isLocalRigidSurfaceOutside(
          snapB.topology,
          snapB.world,
          snapA.topology,
          snapA.world,
        )
      ) {
        pair.outcome = { success: true, type: "clear" };
        storeRigidClearanceProof(
          pair,
          snapA,
          snapB,
          give,
          provenGap,
          scratchInv,
          scratchRel,
        );
        continue;
      }
      rejected = worldMargin;
    }

    pair.relElements = null;
    pair.certifiedGap = 0;
    pair.outcome = resolveCollisionHit({
      hit,
      surfaces,
      solidOf,
      allowances,
      seconds: layer.localSeconds,
      give,
      budget,
      ...(rejected === undefined ? {} : { rejected }),
    });
  }

  // Emit layer, part, group, and body coverage rows in exact `observeLayer` order.
  report(
    key("layer"),
    world.dirtyPairs.size === 0 ? "checked" : "deferred",
    world.dirtyPairs.size === 0 ? "" : "time-limit",
  );
  for (const id of world.unboundedParts) {
    const reason: string = reasons.get(id) ?? "no-displayed-geometry";
    report(
      key("part", id),
      reason === COLLISION_BOUND_BUDGET_REASON ? "deferred" : "unsupported",
      reason,
      required,
      { paths: [id], basis: "static" },
    );
  }
  for (const id of world.proxyParts)
    report(key("part", id, "proxy"), "deferred", "proxy-geometry-only", required, {
      paths: [id],
      basis: "static",
    });
  for (const group of world.internalGroups)
    report(key("group", group.kind, group.id), "excluded", group.kind);
  for (const body of world.bodies)
    report(key("body", body), "excluded", "jointed-body");

  const unavailablePairs: IPersistentBroadphasePair[] = [];
  const activeHits: IPersistentBroadphasePair[] = [];
  const settledOutcomes: Map<string, IAtOutcome> = new Map();
  for (const pair of world.pairCache.values()) {
    if (pair.dirty)
      settledOutcomes.set(pair.key, { kind: "limit", reason: "time-limit" });
    else if (pair.unavailable) unavailablePairs.push(pair);
    else if (
      pair.hit !== null &&
      pair.outcome !== null &&
      !(pair.outcome.success && pair.outcome.type === "clear")
    )
      activeHits.push(pair);
  }

  function sortPairs(
    a: IPersistentBroadphasePair,
    b: IPersistentBroadphasePair,
  ): number {
    return (
      compareCodeUnits(a.first.id, b.first.id) ||
      compareCodeUnits(a.second.id, b.second.id)
    );
  }
  unavailablePairs.sort(sortPairs);
  activeHits.sort(sortPairs);

  for (const pair of unavailablePairs) {
    settledOutcomes.set(pair.key, {
      kind: "limit",
      reason: "motion-pair-unavailable",
    });
    report(
      key("frame", pair.first.id, pair.second.id),
      "deferred",
      "native-query-unavailable",
      required,
      { paths: [pair.first.id, pair.second.id], basis: "static" },
    );
  }

  for (const pair of activeHits) {
    const hit: IAutoMovieSceneCollision.IFinding = pair.hit!;
    const outcome: CollisionHitResolution = pair.outcome!;
    const paths: readonly string[] = [hit.first, hit.second];
    const identity: string = key("frame", ...paths);
    const location: Pick<
      IAutoMovieInspectionDiagnostics.ICoverage,
      "paths" | "basis"
    > = { paths, basis: "static" };
    if (outcome.success && outcome.type === "permitted") {
      report(
        identity,
        outcome.separation < 0 ? "checked" : "excluded",
        "named-contact-allowance",
        required,
        location,
      );
      if (outcome.separation < 0)
        findings.push(createCollisionFinding(
          identity, paths, "frame", true, outcome.separation, outcome.allowance, outcome.point,
          { time: props.time }, true,
        ));
      continue;
    }
    const confirmed: boolean = outcome.success && outcome.type === "witness";
    if (outcome.success && outcome.type === "witness")
      settledOutcomes.set(pair.key, {
        kind: "witness",
        point: outcome.point,
        separation: outcome.separation,
      });
    else if (!outcome.success && outcome.type === "budget")
      settledOutcomes.set(pair.key, {
        kind: "limit",
        reason: "motion-surface-witness-limit",
      });
    else if (!outcome.success && outcome.type === "incomplete")
      settledOutcomes.set(pair.key, {
        kind: "limit",
        reason: "motion-surface-witness-incomplete",
      });
    report(
      identity,
      confirmed ? "checked" : "deferred",
      !outcome.success && outcome.type === "budget"
        ? "surface-witness-limit"
        : hit.basis === "displayed"
          ? "surface-witness-incomplete"
          : `${hit.basis}-geometry-without-solid`,
      required,
      location,
    );
    const separation: number | null =
      outcome.success && outcome.type === "witness"
        ? outcome.separation
        : hit.separation;
    const point: IAutoMovieVector3 | null =
      outcome.success && outcome.type === "witness" ? outcome.point : hit.point;
    if (confirmed || separation === null || separation < 0)
      findings.push(
        createCollisionFinding(
          identity,
          paths,
          "frame",
          confirmed,
          separation,
          hit.allowance ?? 0,
          point,
          {
            time: {
              filmTime: props.time.filmTime,
              outputFrame: props.time.outputFrame,
              ...(shotPath === undefined
                ? {}
                : { shot: { path: shotPath, time: layer.localSeconds } }),
            },
          },
          false,
          outcome.success && outcome.type === "witness" ? outcome.cut : undefined,
        ),
      );
  }

  observeSweptCollision(
    {
      sweeps: layer.sweeps,
      allowances: layer.allowances ?? [],
      filmContactAllowances: layer.filmContactAllowances,
      parts,
      exclusions: collected.exclusions,
      give: (first: string, second: string): number =>
        readCollisionAllowance(collected, first, second),
      budget,
      key,
      report,
      findings,
      ...(shotPath === undefined ? {} : { shotPath }),
    },
    inspection,
  );
  return {
    result: { findings, coverage },
    settled: {
      layerId: layer.id,
      localSeconds: layer.localSeconds,
      collected,
      solidOf,
      allowances,
      settledOutcomes,
    },
  };
}

/** Vertices of deforming surfaces that a pair's surface search would pose first. */
function countUnposedVertices(
  pair: IPersistentBroadphasePair,
  posed: ReadonlySet<IPersistentBodyProxy>,
): number {
  const exact: boolean =
    pair.first.part.geometry?.kind === "shape" &&
    pair.second.part.geometry?.kind === "shape";
  if (exact) return 0;
  let count: number = 0;
  for (const proxy of [pair.first, pair.second])
    if (proxy.isPosed && !posed.has(proxy))
      count += proxy.surface?.vertices ?? 0;
  return count;
}

function readGive(a: IPersistentBodyProxy, b: IPersistentBodyProxy): number {
  return a.owner !== undefined &&
    b.owner !== undefined &&
    a.owner.body === b.owner.body
    ? Math.min(a.owner.give, b.owner.give)
    : 0;
}

/** Largest relative error of rounding to the 32-bit format of drawn vertices. */
const DRAWN_ROUNDOFF: number = 2 ** -24;

/** Write the dot products of a transform's columns: xx, yy, zz, xy, xz, yz. */
function writeMetric(world: THREE.Matrix4, out: Float64Array): void {
  const e: readonly number[] = world.elements;
  const dot = (a: number, b: number): number =>
    e[a]! * e[b]! + e[a + 1]! * e[b + 1]! + e[a + 2]! * e[b + 2]!;
  out[0] = dot(0, 0);
  out[1] = dot(4, 4);
  out[2] = dot(8, 8);
  out[3] = dot(0, 4);
  out[4] = dot(0, 8);
  out[5] = dot(4, 8);
}

/** Whether two transforms measure every local length alike as drawn. */
function sameMetric(a: Float64Array, b: Float64Array): boolean {
  const x: number = Math.sqrt(a[0]!);
  const y: number = Math.sqrt(a[1]!);
  const z: number = Math.sqrt(a[2]!);
  return [x * x, y * y, z * z, x * y, x * z, y * z].every(
    (size: number, index: number): boolean =>
      Math.abs(a[index]! - b[index]!) <= DRAWN_ROUNDOFF * size,
  );
}

/**
 * Whether the clearance proven earlier still holds.
 *
 * In the first part's frame the second part has moved by at most `d` at any
 * point, so a proven distance `g` leaves at least `g - d`. While that exceeds
 * the rounding margin the surfaces have not met on the way, and a part that was
 * outside the other is outside still. The proof keeps its first placement, so
 * slow drift adds up instead of being forgiven frame by frame.
 */
function tryReuseClearance(
  pair: IPersistentBroadphasePair,
  snapA: IRigidSurfaceSnapshot,
  snapB: IRigidSurfaceSnapshot,
  give: number,
  worldMargin: number,
  inv: THREE.Matrix4,
  rel: THREE.Matrix4,
): boolean {
  if (
    pair.outcome === null ||
    !pair.outcome.success ||
    pair.outcome.type !== "clear" ||
    pair.relElements === null ||
    pair.give !== give ||
    pair.topologyA !== snapA.topology ||
    pair.topologyB !== snapB.topology ||
    pair.certifiedGap <= worldMargin ||
    isSingularTransform(snapA.world)
  )
    return false;
  const metric: Float64Array = new Float64Array(6);
  writeMetric(snapA.world, metric);
  if (!sameMetric(pair.metricA, metric)) return false;
  inv.copy(snapA.world).invert();
  rel.multiplyMatrices(inv, snapB.world);
  // A transform lengthens no vector by more than its Frobenius norm.
  const moved: number =
    Math.sqrt(metric[0]! + metric[1]! + metric[2]!) *
    measureAffineDisplacement(
      snapB.topology.bounds,
      pair.relElements,
      rel.elements,
    );
  return pair.certifiedGap - moved > worldMargin;
}

function storeRigidClearanceProof(
  pair: IPersistentBroadphasePair,
  snapA: IRigidSurfaceSnapshot,
  snapB: IRigidSurfaceSnapshot,
  give: number,
  certifiedGap: number,
  inv: THREE.Matrix4,
  rel: THREE.Matrix4,
): void {
  pair.give = give;
  pair.topologyA = snapA.topology;
  pair.topologyB = snapB.topology;
  pair.certifiedGap = certifiedGap;
  if (isSingularTransform(snapA.world)) {
    pair.relElements = null;
    return;
  }
  writeMetric(snapA.world, pair.metricA);
  inv.copy(snapA.world).invert();
  rel.multiplyMatrices(inv, snapB.world);
  if (pair.relElements === null)
    pair.relElements = new Float64Array(rel.elements);
  else pair.relElements.set(rel.elements);
}
