import { beforeAllowanceEnd } from "./beforeAllowanceEnd";
import { inspectPlacement } from "./inspectPlacement";
import type { IAutoMovieCompilerInspection,
  IAutoMovieContactReceipt,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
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
import { compareCodeUnits } from "./compareCodeUnits";
import { contactAllowancesAtLayer } from "./contactAllowancesAtLayer";
import { createCollisionFinding } from "./createCollisionFinding";
import { isLocalRigidSurfaceOutside } from "./isLocalRigidSurfaceOutside";
import { observeSweptCollision } from "./observeSweptCollision";
import { prepareCollisionSolidLookup } from "./prepareCollisionSolidLookup";
import { readCollisionAllowance } from "./readCollisionAllowance";
import { resolveCollisionHit } from "./resolveCollisionHit";

/**
 * Evaluate only dirty overlapping broadphase pairs in a synchronized persistent
 * collision world and emit bit-exact static collision findings, coverage, and
 * settled state for downstream motion checks.
 */
export function observePersistentLayerCollisions(
  world: IPersistentCollisionWorld,
  props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer,
): {
  readonly result: AutoMovieRenderInspection.IPlacedSceneCollisionResult;
  readonly settled: IObserveLayerSettled;
} {
  return inspectPlacement((inspection) => readPersistentLayerCollisions(inspection, world, props, layer));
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
  for (const pair of world.dirtyPairs) {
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
      const scale: number = Math.max(
        1,
        Math.abs(first.rawMinX),
        Math.abs(first.rawMinY),
        Math.abs(first.rawMinZ),
        Math.abs(first.rawMaxX),
        Math.abs(first.rawMaxY),
        Math.abs(first.rawMaxZ),
        Math.abs(second.rawMinX),
        Math.abs(second.rawMinY),
        Math.abs(second.rawMinZ),
        Math.abs(second.rawMaxX),
        Math.abs(second.rawMaxY),
        Math.abs(second.rawMaxZ),
      );
      const worldMargin: number = EPS_SCALE * scale;

      if (
        tryReuseCoMovingClearance(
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

      if (
        areRigidBoxesSeparated(
          snapA.topology.bounds,
          snapA.world,
          snapB.topology.bounds,
          snapB.world,
          worldMargin,
        )
      ) {
        pair.outcome = { success: true, type: "clear" };
        storeRigidClearanceProof(
          pair,
          snapA,
          snapB,
          give,
          Math.max(worldMargin * 2, 1e-4),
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
          provenGap < 1e30 ? provenGap : Math.max(worldMargin * 2, 1e-4),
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
  report(key("layer"), "checked", "");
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
  for (const pair of world.pairCache.values()) {
    if (pair.unavailable) unavailablePairs.push(pair);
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

  const settledOutcomes: Map<string, IAtOutcome> = new Map();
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
        ),
      );
  }

  observeSweptCollision({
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
  }, inspection);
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

function readGive(a: IPersistentBodyProxy, b: IPersistentBodyProxy): number {
  return a.owner !== undefined &&
    b.owner !== undefined &&
    a.owner.body === b.owner.body
    ? Math.min(a.owner.give, b.owner.give)
    : 0;
}

function sameRelativeMatrix(
  cached: Float64Array,
  current: readonly number[],
): boolean {
  for (let i: number = 0; i < 16; ++i) {
    const scale: number = Math.max(
      1,
      Math.abs(cached[i]!),
      Math.abs(current[i]!),
    );
    if (Math.abs(cached[i]! - current[i]!) > 1e-10 * scale) return false;
  }
  return true;
}

function sameScale(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
}

/** Exact binary64 value of `64 * 2^-23` (`2^-17`). */
const EPS_SCALE: number = 64 / 8_388_608;

function norm3(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= 1e-300 && sq <= 1e300 ? Math.sqrt(sq) : Math.hypot(x, y, z);
}

function tryReuseCoMovingClearance(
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
    pair.certifiedGap <= worldMargin
  )
    return false;
  const ea: readonly number[] = snapA.world.elements;
  const eb: readonly number[] = snapB.world.elements;
  if (
    !sameScale(norm3(ea[0]!, ea[1]!, ea[2]!), pair.scaleAx) ||
    !sameScale(norm3(ea[4]!, ea[5]!, ea[6]!), pair.scaleAy) ||
    !sameScale(norm3(ea[8]!, ea[9]!, ea[10]!), pair.scaleAz) ||
    !sameScale(norm3(eb[0]!, eb[1]!, eb[2]!), pair.scaleBx) ||
    !sameScale(norm3(eb[4]!, eb[5]!, eb[6]!), pair.scaleBy) ||
    !sameScale(norm3(eb[8]!, eb[9]!, eb[10]!), pair.scaleBz)
  )
    return false;
  if (Math.abs(snapA.world.determinant()) <= 1e-18) return false;
  inv.copy(snapA.world).invert();
  rel.multiplyMatrices(inv, snapB.world);
  return sameRelativeMatrix(pair.relElements, rel.elements);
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
  if (Math.abs(snapA.world.determinant()) <= 1e-18) {
    pair.relElements = null;
    return;
  }
  const ea: readonly number[] = snapA.world.elements;
  const eb: readonly number[] = snapB.world.elements;
  pair.scaleAx = norm3(ea[0]!, ea[1]!, ea[2]!);
  pair.scaleAy = norm3(ea[4]!, ea[5]!, ea[6]!);
  pair.scaleAz = norm3(ea[8]!, ea[9]!, ea[10]!);
  pair.scaleBx = norm3(eb[0]!, eb[1]!, eb[2]!);
  pair.scaleBy = norm3(eb[4]!, eb[5]!, eb[6]!);
  pair.scaleBz = norm3(eb[8]!, eb[9]!, eb[10]!);
  inv.copy(snapA.world).invert();
  rel.multiplyMatrices(inv, snapB.world);
  if (pair.relElements === null)
    pair.relElements = new Float64Array(rel.elements);
  else pair.relElements.set(rel.elements);
}
