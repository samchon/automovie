import { AutoMovieEngineCollision } from "@automovie/engine";
import type { IAutoMovieInspectionDiagnostics, IAutoMovieSceneCollision, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import { createCollisionFinding } from "../collision-inspection/createCollisionFinding";
import type { CollisionSolidResult } from "../collision-inspection/CollisionSolidResult";
import type { IFindCollisionWitnessProps } from "../collision-inspection/IFindCollisionWitnessProps";
import { prepareCollisionSolidLookup } from "../collision-inspection/prepareCollisionSolidLookup";
import { observeSweptCollision } from "../collision-inspection/observeSweptCollision";
import { COLLISION_BOUND_BUDGET_REASON } from "../collision-inspection/COLLISION_BOUND_BUDGET_REASON";
import { resolveCollisionHit } from "../collision-inspection/resolveCollisionHit";
import type { CollisionHitResolution } from "../collision-inspection/CollisionHitResolution";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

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
  const result: IAutoMovieSceneCollision.IResult =
    AutoMovieEngineCollision.measureSceneCollision(
      {
        parts: collected.parts,
        geometry: props.geometry,
        seconds: layer.localSeconds,
        allowances: layer.allowances,
        refinement: props.refinement,
        maxComparisons: budget.comparisons,
      },
      collected.exclusions.size === 0 ? undefined : collected.exclusions,
    );
  budget.comparisons -= Object.values(result.compared).reduce(
    (a: number, b: number): number => a + b,
    0,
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
  for (const id of result.unboundedParts) {
    const reason: string = collected.reasons.get(id) ?? "no-displayed-geometry";
    report(
      key("part", id),
      reason === COLLISION_BOUND_BUDGET_REASON
        ? "deferred"
        : "unsupported",
      reason,
      required,
      { paths: [id], basis: "static" },
    );
  }
  for (const id of result.proxyParts)
    report(
      key("part", id, "proxy"),
      "deferred",
      "proxy-geometry-only",
      required,
      { paths: [id], basis: "static" },
    );
  for (const group of result.internalGroups)
    report(key("group", group.kind, group.id), "excluded", group.kind);
  for (const body of collected.bodies)
    report(key("body", body), "excluded", "jointed-body");
  for (const pair of result.unavailablePairs)
    report(
      key("frame", pair.first, pair.second),
      "deferred",
      "native-query-unavailable",
      required,
      { paths: [pair.first, pair.second], basis: "static" },
    );
  for (const hit of result.findings) {
    const paths = [hit.first, hit.second];
    const identity: string = key("frame", ...paths);
    const location = { paths, basis: "static" as const };
    const outcome: CollisionHitResolution = resolveCollisionHit({
      hit,
      surfaces: collected.surfaces,
      solidOf,
      allowances: layer.allowances ?? [],
      seconds: layer.localSeconds,
      give: readCollisionAllowance(collected, hit.first, hit.second),
      budget,
    });
    if (outcome.success && outcome.type === "permitted") {
      report(
        identity,
        "excluded",
        "named-contact-allowance",
        required,
        location,
      );
      continue;
    }
    if (outcome.success && outcome.type === "clear") {
      report(identity, "checked", "", required, location);
      continue;
    }
    const confirmed: boolean = outcome.success && outcome.type === "witness";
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
