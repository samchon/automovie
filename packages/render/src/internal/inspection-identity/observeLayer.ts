import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import { COLLISION_BOUND_BUDGET_REASON } from "../collision-inspection/COLLISION_BOUND_BUDGET_REASON";
import type { CollisionHitResolution } from "../collision-inspection/CollisionHitResolution";
import type { CollisionSolidResult } from "../collision-inspection/CollisionSolidResult";
import type { IFindCollisionWitnessProps } from "../collision-inspection/IFindCollisionWitnessProps";
import type { IRigidPairCacheEntry } from "../collision-inspection/IRigidPairCacheEntry";
import type { IRigidSurfaceSnapshot } from "../collision-inspection/IRigidSurfaceSnapshot";
import { collisionPairKey } from "../collision-inspection/collisionPairKey";
import { contactAllowancesAtLayer } from "../collision-inspection/contactAllowancesAtLayer";
import { inspectPlacement } from "../collision-inspection/inspectPlacement";
import { observeSweptCollision } from "../collision-inspection/observeSweptCollision";
import { prepareCollisionSolidLookup } from "../collision-inspection/prepareCollisionSolidLookup";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import { reportCollisionCoverage } from "../collision-inspection/reportCollisionCoverage";
import { reportCollisionHit } from "../collision-inspection/reportCollisionHit";
import { reportCollisionScope } from "../collision-inspection/reportCollisionScope";
import { resolveCollisionHit } from "../collision-inspection/resolveCollisionHit";
import { sameMatrix16 } from "../collision-inspection/sameMatrix16";
import { spendCollisionWork } from "../collision-inspection/spendCollisionWork";
import type { IAtOutcome } from "./IAtOutcome";
import type { IObserveLayerSettled } from "./IObserveLayerSettled";

/**
 * Collect, search and witness one layer, then check its motion cells.
 */
export function observeLayer(
  props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionLimits,
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  coverage: IAutoMovieInspectionDiagnostics.ICoverage[],
  collect: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts,
  onSettled?: (settled: IObserveLayerSettled) => void,
  pairCache?: Map<string, IRigidPairCacheEntry>,
  stalePairs?: Set<string>,
): void {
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
    reportCollisionCoverage(coverage, identity, status, reason, obligation, location);
  }
  const collected: AutoMovieRenderInspectionGeometry.IResult =
    collect(layer, budget);
  let readSolid: IFindCollisionWitnessProps["solidOf"] | undefined;
  function solidOf(id: string): CollisionSolidResult {
    if (readSolid === undefined) {
      const byId: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
      for (const part of collected.parts) byId.set(part.id, part);
      readSolid = prepareCollisionSolidLookup(
        byId,
        collected.surfaces,
      );
    }
    return readSolid(id);
  }
  const allowances: readonly IAutoMovieSceneCollision.IAllowance[] =
    contactAllowancesAtLayer(
      layer.allowances,
      layer.filmContactAllowances,
      layer.localSeconds - props.time.filmTime,
      layer.localSeconds,
    );
  const result: IAutoMovieSceneCollision.IResult =
    inspectPlacement((inspection) =>
      inspection.scene(
        {
          parts: collected.parts,
          seconds: layer.localSeconds,
          allowances,
          refinement: props.refinement,
          maxComparisons: budget.comparisons ?? Number.MAX_SAFE_INTEGER,
        },
        collected.exclusions.size === 0 ? undefined : collected.exclusions,
      ),
    );
  spendCollisionWork(
    budget,
    "comparisons",
    Object.values(result.compared).reduce(
      (a: number, b: number): number => a + b,
      0,
    ),
  );
  const layerLimit: string | undefined = collected.truncated
    ? "part-limit"
    : collected.boundsDeferred
      ? COLLISION_BOUND_BUDGET_REASON
      : result.budgetExhausted
        ? "comparison-limit"
        : undefined;
  report(
    key("layer"),
    layerLimit === undefined ? "checked" : "deferred",
    layerLimit ?? "",
  );
  reportCollisionScope({
    scope: result,
    reasons: collected.reasons,
    bodies: collected.bodies,
    required,
    key,
    report,
  });
  const recordSettledOutcomes: boolean =
    onSettled !== undefined &&
    !result.budgetExhausted &&
    !collected.truncated &&
    !collected.boundsDeferred;
  const settledOutcomes: Map<string, IAtOutcome> | undefined =
    recordSettledOutcomes ? new Map() : undefined;
  for (const pair of result.unavailablePairs) {
    settledOutcomes?.set(collisionPairKey(pair.first, pair.second), {
      kind: "limit",
      reason: "motion-pair-unavailable",
    });
    report(
      key("frame", pair.first, pair.second),
      "deferred",
      "native-query-unavailable",
      required,
      { paths: [pair.first, pair.second], basis: "static" },
    );
  }
  const usePairCache: boolean = pairCache !== undefined;
  const namedPairs: Set<string> = new Set();
  if (usePairCache)
    for (const entry of allowances)
      namedPairs.add(collisionPairKey(entry.first, entry.second));
  let done: number = 0;
  let expired: boolean = false;
  for (const hit of result.findings) {
    expired ||= done > 0 && props.expired?.() === true;
    if (expired) {
      const waiting: string = collisionPairKey(hit.first, hit.second);
      // What an earlier frame found stays for the frame that gets this far.
      stalePairs?.delete(`${layer.id}\u0000${waiting}`);
      settledOutcomes?.set(waiting, { kind: "limit", reason: "time-limit" });
      report(
        key("frame", hit.first, hit.second),
        "deferred",
        "time-limit",
        required,
        {
          paths: [hit.first, hit.second],
          basis: "static",
        },
      );
      continue;
    }
    ++done;
    const give: number = readCollisionAllowance(
      collected,
      hit.first,
      hit.second,
    );
    const pair: string | undefined = usePairCache
      ? collisionPairKey(hit.first, hit.second)
      : undefined;
    const cacheKey: string | undefined = pair !== undefined && !namedPairs.has(pair)
      ? `${layer.id}\u0000${pair}`
      : undefined;
    const firstSurf:
      | AutoMovieRenderInspectionGeometry.IPartSurface
      | undefined = usePairCache
        ? collected.surfaces.get(hit.first)
        : undefined;
    const secondSurf:
      | AutoMovieRenderInspectionGeometry.IPartSurface
      | undefined = usePairCache
        ? collected.surfaces.get(hit.second)
        : undefined;
    const snapA: IRigidSurfaceSnapshot | undefined =
      firstSurf !== undefined && firstSurf.owns === undefined
        ? firstSurf.rigidSnapshot
        : undefined;
    const snapB: IRigidSurfaceSnapshot | undefined =
      secondSurf !== undefined && secondSurf.owns === undefined
        ? secondSurf.rigidSnapshot
        : undefined;
    const cached: IRigidPairCacheEntry | undefined =
      cacheKey !== undefined && snapA !== undefined && snapB !== undefined
        ? pairCache!.get(cacheKey)
        : undefined;
    let outcome: CollisionHitResolution;
    if (
      cached !== undefined &&
      cached.topologyA === snapA!.topology &&
      cached.topologyB === snapB!.topology &&
      cached.give === give &&
      cached.status === hit.status &&
      cached.basis === hit.basis &&
      cached.separation === hit.separation &&
      sameMatrix16(cached.worldA, snapA!.world.elements) &&
      sameMatrix16(cached.worldB, snapB!.world.elements)
    ) {
      outcome = cached.outcome;
      stalePairs?.delete(cacheKey!);
    } else {
      outcome = resolveCollisionHit({
        hit,
        surfaces: collected.surfaces,
        solidOf,
        allowances,
        seconds: layer.localSeconds,
        give,
        budget,
      });
      if (
        cacheKey !== undefined &&
        snapA !== undefined &&
        snapB !== undefined &&
        (outcome.success || outcome.type !== "budget")
      ) {
        stalePairs?.delete(cacheKey);
        pairCache!.set(cacheKey, {
          topologyA: snapA.topology,
          topologyB: snapB.topology,
          worldA: snapA.world.elements.slice(),
          worldB: snapB.world.elements.slice(),
          give,
          status: hit.status,
          basis: hit.basis,
          separation: hit.separation,
          outcome,
        });
      }
    }
    reportCollisionHit({
      hit,
      outcome,
      time: props.time,
      localSeconds: layer.localSeconds,
      ...(shotPath === undefined ? {} : { shotPath }),
      required,
      settledOutcomes,
      key,
      report,
      findings,
    });
  }
  onSettled?.({
    layerId: layer.id,
    localSeconds: layer.localSeconds,
    collected,
    solidOf,
    allowances,
    ...(settledOutcomes === undefined ? {} : { settledOutcomes }),
  });
  observeSweptCollision({
    sweeps: layer.sweeps,
    allowances: layer.allowances ?? [],
    filmContactAllowances: layer.filmContactAllowances,
    parts: collected.parts,
    exclusions: collected.exclusions,
    give: (first: string, second: string): number =>
      readCollisionAllowance(collected, first, second),
    budget,
    key,
    report,
    findings,
    ...(shotPath === undefined ? {} : { shotPath }),
  });
}
