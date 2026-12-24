import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IPersistentCollisionWorld } from "../collision-inspection/IPersistentCollisionWorld";
import type { IRigidPairCacheEntry } from "../collision-inspection/IRigidPairCacheEntry";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { createPersistentCollisionWorld } from "../collision-inspection/createPersistentCollisionWorld";
import { observePersistentLayerCollisions } from "../collision-inspection/observePersistentLayerCollisions";
import { syncPersistentCollisionWorld } from "../collision-inspection/syncPersistentCollisionWorld";
import type { IFilmProductionCollisionCache } from "../production-admission/IFilmProductionCollisionCache";
import type { IObserveLayerSettled } from "./IObserveLayerSettled";
import { LIMIT_KINDS } from "./LIMIT_KINDS";
import { nameFindingSubjects } from "./nameFindingSubjects";
import { observeLayer } from "./observeLayer";

/**
 * Observe one already placed scene frame for external contact and certified
 * interval violations. Every drawn object of a layer is collected once; the
 * result reports confirmed findings and unresolved coverage under the
 * supplied work limits.
 *
 * @param props The clock, layers, contact query, refinement and work limits.
 * @returns Findings and coverage rows for the frame.
 */
export function observePlacedSceneCollisions(
  props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  collect: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    collectCollisionParts,
  onSettled?: (settled: IObserveLayerSettled) => void,
  pairCache?: Map<string, IRigidPairCacheEntry>,
  cache?: IFilmProductionCollisionCache,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const budget: AutoMovieRenderInspection.IPlacedSceneCollisionLimits = {
    ...props.limits,
  };
  if (
    !Object.values(budget).every((n: number | null | undefined): boolean => n === null || n === undefined || n >= 0)
  )
    throw new Error("Invalid placed collision clock or work limit");
  const layers: Set<string> = new Set();
  const stalePairs: Set<string> | undefined =
    pairCache?.size ? new Set(pairCache.keys()) : undefined;
  for (const layer of props.layers) {
    if (!layer.id.trim() || layers.has(layer.id))
      throw new Error(
        "Placed collision layers need distinct nonempty identities",
      );
    layers.add(layer.id);
    // Whether the layer's owner gave identities of its own: explicit
    // replacement parts or ownership overrides.
    let named: boolean = (layer.ownership?.size ?? 0) !== 0;
    if (!named && layer.opaque !== undefined)
      for (const parts of layer.opaque.values())
        if (parts.length !== 0) {
          named = true;
          break;
        }
    // Only settled samples supply a cache. A layer with identities of its own
    // retains its source's full collection semantics.
    if (cache !== undefined) {
      let world: IPersistentCollisionWorld | undefined = cache.worlds.get(
        layer.id,
      );
      if (!named) {
        if (world === undefined || world.root !== layer.root ||
            !syncPersistentCollisionWorld(world, layer.opaque))
          world =
            createPersistentCollisionWorld(layer.root, layer.id, cache.readings, layer.opaque);
        cache.worlds.set(layer.id, world);
        const observed: ReturnType<typeof observePersistentLayerCollisions> =
          observePersistentLayerCollisions(world, props, layer);
        for (const finding of observed.result.findings) findings.push(finding);
        for (const row of observed.result.coverage) coverage.push(row);
        onSettled?.(observed.settled);
        continue;
      }
      cache.worlds.delete(layer.id);
    }
    // Only this layer knows the identities its owner gave, so its findings are
    // named here. Every other is named with the whole placed scene.
    const own: IAutoMovieInspectionDiagnostics.IFinding[] = named
      ? []
      : findings;
    observeLayer(
      props,
      layer,
      budget,
      own,
      coverage,
      collect,
      onSettled,
      pairCache,
      stalePairs,
    );
    if (named) findings.push(...nameFindingSubjects(own, layer.root, layer));
  }
  if (stalePairs !== undefined && pairCache !== undefined)
    for (const key of stalePairs) pairCache.delete(key);
  if (cache !== undefined)
    for (const id of cache.worlds.keys())
      if (!layers.has(id)) cache.worlds.delete(id);
  if (props.spent !== undefined)
    for (const kind of LIMIT_KINDS) {
      const limit: number | null | undefined = props.limits[kind];
      const left: number | null | undefined = budget[kind];
      if (typeof limit === "number" && typeof left === "number")
        props.spent[kind] = limit - left;
    }
  return { findings, coverage };
}
