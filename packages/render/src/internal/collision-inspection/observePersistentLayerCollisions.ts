import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMovieContactReceipt,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import { type AutoMoviePhysicsSurfaceCrossing, AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAtOutcome } from "../inspection-identity/IAtOutcome";
import type { IObserveLayerSettled } from "../inspection-identity/IObserveLayerSettled";
import { samePlainValue } from "../scene-assembly/samePlainValue";
import { COLLISION_TOLERANCE } from "./COLLISION_TOLERANCE";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IContactScope } from "./IContactScope";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import { beforeAllowanceEnd } from "./beforeAllowanceEnd";
import { collisionPairKey } from "./collisionPairKey";
import { contactAllowancesAtLayer } from "./contactAllowancesAtLayer";
import { inspectPlacement } from "./inspectPlacement";
import { observeSweptCollision } from "./observeSweptCollision";
import { placeRigidSurface } from "./placeRigidSurface";
import { readCollisionAllowance } from "./readCollisionAllowance";
import { reportCollisionCoverage } from "./reportCollisionCoverage";
import { reportCollisionHit } from "./reportCollisionHit";
import { reportCollisionScope } from "./reportCollisionScope";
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
    reportCollisionCoverage(
      coverage,
      identity,
      status,
      reason,
      obligation,
      location,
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
    const id: string = collisionPairKey(entry.first, entry.second);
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
        hit.basis, -hit.separation!, COLLISION_TOLERANCE, allowance,
      ),
    };
    pair.outcome = resolveCollisionHit({
      hit: pair.hit, surfaces, allowances, seconds: layer.localSeconds,
      give: readCollisionAllowance(collected, hit.first, hit.second), budget,
    });
  }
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
    const give: number = readCollisionAllowance(collected, first.id, second.id);
    const allowance: number | null = depths.get(first.id)?.get(second.id) ??
      null;

    if (firstGeom?.kind === "shape" && secondGeom?.kind === "shape") {
      pair.proof = null;
      let contact: IAutoMovieContactReceipt | null;
      try {
        contact = props.geometry.contact(
          firstGeom.collider,
          secondGeom.collider,
          layer.localSeconds,
          COLLISION_TOLERANCE,
        );
      } catch (_error) {
        pair.hit = null;
        pair.outcome = null;
        pair.unavailable = true;
        continue;
      }
      if (contact === null || contact.separation > COLLISION_TOLERANCE) {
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
          COLLISION_TOLERANCE,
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

    pair.proof = proveOutside(pair);
    if (pair.proof !== null) {
      pair.outcome = { success: true, type: "clear" };
      continue;
    }
    pair.outcome = resolveCollisionHit({
      hit,
      surfaces,
      allowances,
      seconds: layer.localSeconds,
      give,
      budget,
    });
  }

  // Emit layer, part, group, and body coverage rows in exact `observeLayer` order.
  report(
    key("layer"),
    world.dirtyPairs.size === 0 ? "checked" : "deferred",
    world.dirtyPairs.size === 0 ? "" : "time-limit",
  );
  reportCollisionScope({
    scope: world,
    reasons,
    bodies: world.bodies,
    required,
    key,
    report,
  });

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
      AutoMovieGeometryText.compareCodeUnits(a.first.id, b.first.id) ||
      AutoMovieGeometryText.compareCodeUnits(a.second.id, b.second.id)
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

  for (const pair of activeHits)
    reportCollisionHit({
      hit: pair.hit!,
      outcome: pair.outcome!,
      time: props.time,
      localSeconds: layer.localSeconds,
      ...(shotPath === undefined ? {} : { shotPath }),
      required,
      settledOutcomes,
      key,
      report,
      findings,
    });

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

/**
 * The proof that two rigid parts lie outside each other, the earlier one while it holds.
 *
 * @returns `null` for a pair that has to be judged.
 */
function proveOutside(
  { first, second, proof }: IPersistentBroadphasePair,
): AutoMoviePhysicsSurfaceGap.IProof | null {
  const a: AutoMoviePhysicsSurfaceCrossing.ISurface | null = placeRigidSurface(first.surface);
  const b: AutoMoviePhysicsSurfaceCrossing.ISurface | null = placeRigidSurface(second.surface);
  if (a === null || b === null) return null;
  if (proof !== null && AutoMoviePhysicsSurfaceGap.holds({ proof, a, b })) return proof;
  const found: AutoMoviePhysicsSurfaceGap.IProof | null = AutoMoviePhysicsSurfaceGap.prove({ a, b });
  return found?.nested === false ? found : null;
}
