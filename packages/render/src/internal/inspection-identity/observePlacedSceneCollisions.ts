import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { IRigidPairCacheEntry } from "../collision-inspection/IRigidPairCacheEntry";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import type { IObserveLayerSettled } from "./IObserveLayerSettled";
import { LIMIT_KINDS } from "./LIMIT_KINDS";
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
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const budget: AutoMovieRenderInspection.IPlacedSceneCollisionLimits = {
    ...props.limits,
  };
  if (!Object.values(budget).every((n: number): boolean => n >= 0))
    throw new Error("Invalid placed collision clock or work limit");
  const layers: Set<string> = new Set();
  for (const layer of props.layers) {
    if (!layer.id.trim() || layers.has(layer.id))
      throw new Error(
        "Placed collision layers need distinct nonempty identities",
      );
    layers.add(layer.id);
    observeLayer(
      props,
      layer,
      budget,
      findings,
      coverage,
      collect,
      onSettled,
      pairCache,
    );
  }
  if (props.spent !== undefined)
    for (const kind of LIMIT_KINDS) {
      const limit: number | undefined = props.limits[kind];
      const left: number | undefined = budget[kind];
      if (limit !== undefined && left !== undefined)
        props.spent[kind] = limit - left;
    }
  return { findings, coverage };
}
