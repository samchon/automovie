import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMovieContactReceipt,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import { type AutoMoviePhysicsSurfaceCrossing, AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAtOutcome } from "../inspection-identity/IAtOutcome";
import type { IObserveLayerSettled } from "../inspection-identity/IObserveLayerSettled";
import { COLLISION_TOLERANCE } from "./COLLISION_TOLERANCE";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import { changedContactWindows } from "./changedContactWindows";
import { collectPersistentParts } from "./collectPersistentParts";
import { compareCollisionPairs } from "./compareCollisionPairs";
import { contactAllowancesAtLayer } from "./contactAllowancesAtLayer";
import { indexContactAllowances } from "./indexContactAllowances";
import { inspectPlacement } from "./inspectPlacement";
import { observeSweptCollision } from "./observeSweptCollision";
import { placeRigidSurface } from "./placeRigidSurface";
import { queueCollisionPairs } from "./queueCollisionPairs";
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

  const collected: ICollectedCollisionParts = collectPersistentParts(world);
  const { parts, surfaces, reasons } = collected;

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
  // A settled frame can change its clock without reopening a single hit.
  // Only a surface judgment needs the per-pair windows.
  let windows: ReturnType<typeof indexContactAllowances> | undefined;
  function windowsFor(pair: string): readonly IAutoMovieSceneCollision.IAllowance[] {
    windows ??= indexContactAllowances(allowances);
    return windows.get(pair) ?? [];
  }
  function record(pair: IPersistentBroadphasePair): void {
    if (pair.unavailable || (pair.outcome !== null && !(pair.outcome.success && pair.outcome.type === "clear")))
      world.reported.add(pair);
    else world.reported.delete(pair);
  }
  // Contact depth and point belong to geometry. A clock change only
  // regrades that receipt. Surface witnesses can change with the scopes.
  const reopened: IPersistentBroadphasePair[] = [];
  for (const id of changedContactWindows(world, allowances, depths, layer.localSeconds)) {
    const pair: IPersistentBroadphasePair | undefined = world.pairCache.get(id);
    if (!pair || pair.dirty) continue;
    const hit: IAutoMovieSceneCollision.IFinding | null = pair.hit;
    if (hit === null) continue;
    const allowance: number | null = depths.get(hit.first)?.get(hit.second) ??
      null;
    if (hit.basis !== "displayed") {
      pair.dirty = true;
      reopened.push(pair);
      continue;
    }
    pair.hit = {
      ...hit, allowance, seconds: layer.localSeconds,
      status: inspection.classify(
        hit.basis, -hit.separationLower!, COLLISION_TOLERANCE, allowance,
      ),
    };
    pair.outcome = resolveCollisionHit({
      hit: pair.hit, surfaces, allowances: windowsFor(id), seconds: layer.localSeconds,
      give: readCollisionAllowance(collected, hit.first, hit.second), budget,
    });
    record(pair);
  }
  queueCollisionPairs(world.dirtyPairs, reopened);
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
          // Only a bounded proxy forms a pair, and one with a shape then holds its outward box.
          {
            a: first.placedBox!,
            b: second.placedBox!,
            read: () =>
              readPairShapes(pair, firstGeom.collider.shape, secondGeom.collider.shape),
          },
        );
      } catch (_error) {
        pair.hit = null;
        pair.outcome = null;
        pair.unavailable = true;
        record(pair);
        continue;
      }
      // Physics admits a pair by its exact gap, so null alone means apart.
      if (contact === null) {
        pair.hit = null;
        pair.outcome = null;
        record(pair);
        continue;
      }
      // Without the directed bound the depth cannot be judged at a limit.
      if (contact.separationLower === undefined) {
        pair.hit = null;
        pair.outcome = null;
        pair.unavailable = true;
        record(pair);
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
          -contact.separationLower,
          COLLISION_TOLERANCE,
          allowance,
        ),
        separation: contact.separation,
        separationLower: contact.separationLower,
        point: { ...contact.point },
        allowance,
      };
      pair.hit = hit;
      pair.outcome = resolveCollisionHit({
        hit,
        surfaces,
        allowances: windowsFor(pair.key),
        seconds: layer.localSeconds,
        give,
        budget,
      });
      record(pair);
      continue;
    }

    const hit: IAutoMovieSceneCollision.IFinding = {
      first: first.id,
      second: second.id,
      seconds: layer.localSeconds,
      basis: "envelope",
      status: "candidate",
      separation: null,
      separationLower: null,
      point: null,
      allowance,
    };
    pair.hit = hit;

    pair.proof = proveOutside(pair);
    if (pair.proof !== null) {
      pair.outcome = { success: true, type: "clear" };
      record(pair);
      continue;
    }
    pair.outcome = resolveCollisionHit({
      hit,
      surfaces,
      allowances: windowsFor(pair.key),
      seconds: layer.localSeconds,
      give,
      budget,
    });
    record(pair);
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
  for (const pair of world.dirtyPairs)
    settledOutcomes.set(pair.key, { kind: "limit", reason: "time-limit" });
  for (const pair of world.reported) {
    if (pair.dirty) continue;
    if (pair.unavailable) unavailablePairs.push(pair);
    else activeHits.push(pair);
  }

  unavailablePairs.sort(compareCollisionPairs);
  activeHits.sort(compareCollisionPairs);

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
      ...(collected.placedBoxes && { placedBoxes: collected.placedBoxes }),
      allowances,
      settledOutcomes,
    },
  };
}

/**
 * The contact reader of a pair's shapes, prepared again only when one of them changes.
 *
 * A proxy keeps its `shapeBounds` exactly while its shape has the same values, although each
 * collection builds a new shape object.
 */
function readPairShapes(
  pair: IPersistentBroadphasePair,
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
): IAutoMoviePreparePhysicalGeometry.IPairReader {
  const { first, second, reader } = pair;
  if (reader && reader.a === first.shapeBounds && reader.b === second.shapeBounds)
    return reader.read;
  const read: IAutoMoviePreparePhysicalGeometry.IPairReader =
    AutoMovieGeometryPhysics.prepareShapePairContact(a, b);
  pair.reader = { a: first.shapeBounds, b: second.shapeBounds, read };
  return read;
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
