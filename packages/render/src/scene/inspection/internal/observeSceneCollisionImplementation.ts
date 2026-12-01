import { AutoMovieEngineValidation } from "@automovie/engine";
import type {
  IAutoMovieSceneCollision as Collision,
  IAutoMovieInspectionDiagnostics as Diagnostic,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../AutoMovieRenderInspection";
import { AutoMovieRenderInspectionGeometry } from "../../AutoMovieRenderInspectionGeometry";
import { collectCollisionParts } from "./collectCollisionParts";
import { createCollisionFinding } from "./createCollisionFinding";
import { findCollisionWitness } from "./findCollisionWitness";
import { observeSweptCollision } from "./observeSweptCollision";
import { resolveCollisionHit } from "./resolveCollisionHit";

/*
 * Observe one already placed scene frame for external contact and certified
 * interval violations. The caller supplies its active world layers.
 *
 * Every drawn object of a layer is collected once and the Engine layer search
 * proposes candidate pairs. A pair a jointed body declares never colliding
 * (`AutoMovieRenderCollisionSource.bindJointedBody`: one link's parts, a
 * joint's two links, its profile's declared pairs) is dropped before its
 * witness search, as Bullet's near callback asks `needsCollision` between the
 * broad and narrow phases (bullet3 `d3afe76`,
 * `btCollisionDispatcher.cpp:158-182, 236`), and each declaring body reports
 * one excluded row. Every other pair of its parts is searched, and one within
 * the body's give rests in contact rather than counting as an error
 * (`resolveCollisionHit`). Displayed shapes that only touch within the native
 * query's precision are clear. Any other candidate is confirmed by a drawn
 * surface point inside the other part's solid beyond the allowance at that
 * point, or cleared when both directions are searched completely; a budget or
 * a missing solid leaves it unresolved with its reason. Every unresolved row
 * inherits the layer's delivery requirement.
 * Parameter props: The clock, layers, contact query, refinement and work limits.
 * Returns: Findings and coverage rows for the frame.
 */
export function observeSceneCollisionImplementation(
  props: IProps,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  const findings: Diagnostic.IFinding[] = [];
  const coverage: Diagnostic.ICoverage[] = [];
  const budget: ILimits = { ...props.limits };
  if (!Object.values(budget).every((n: number): boolean => n >= 0))
    throw new Error("Invalid placed collision clock or work limit");
  const layers: Set<string> = new Set();
  for (const layer of props.layers) {
    if (!layer.id.trim() || layers.has(layer.id))
      throw new Error(
        "Placed collision layers need distinct nonempty identities",
      );
    layers.add(layer.id);
    observeLayer(props, layer, budget, findings, coverage);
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
type ILimits = AutoMovieRenderInspection.IPlacedSceneCollisionLimits;
type ILayer = AutoMovieRenderInspection.IPlacedSceneCollisionLayer;
type IProps = AutoMovieRenderInspection.IPlacedSceneCollisionProps;

/*
 * Every kind of work an observation may spend.
 */
const LIMIT_KINDS: readonly (keyof ILimits)[] = [
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "sweptCells",
  "parts",
];

/*
 * Collect, search and witness one layer, then check its motion cells.
 */
function observeLayer(
  props: IProps,
  layer: ILayer,
  budget: ILimits,
  findings: Diagnostic.IFinding[],
  coverage: Diagnostic.ICoverage[],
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
    status: "checked" | Diagnostic.IUnperformedCoverage["type"],
    reason: string,
    obligation: boolean = required,
    location?: Pick<Diagnostic.ICoverage, "paths" | "basis">,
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
    AutoMovieRenderInspectionGeometry.collectCollisionParts(layer, budget);
  const byId: Map<string, Collision.IPart> = new Map(
    collected.parts.map((part: Collision.IPart): [string, Collision.IPart] => [
      part.id,
      part,
    ]),
  );
  const result: Collision.IResult =
    AutoMovieEngineValidation.measureSceneCollision({
      parts: collected.parts,
      geometry: props.geometry,
      seconds: layer.localSeconds,
      allowances: layer.allowances,
      refinement: props.refinement,
      maxComparisons: budget.comparisons,
    });
  budget.comparisons -= Object.values(result.compared).reduce(
    (a: number, b: number): number => a + b,
    0,
  );
  report(
    key("layer"),
    result.budgetExhausted || collected.truncated ? "deferred" : "checked",
    collected.truncated ? "part-limit" : "comparison-limit",
  );
  for (const id of result.unboundedParts)
    report(
      key("part", id),
      "unsupported",
      collected.reasons.get(id) ?? "no-displayed-geometry",
      required,
      { paths: [id], basis: "static" },
    );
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
  const solidOf: findCollisionWitness.IProps["solidOf"] =
    findCollisionWitness.createSolidLookup(byId, collected.surfaces);
  for (const hit of result.findings) {
    if (collected.exclusions.get(hit.first)?.has(hit.second) === true) continue;
    const paths = [hit.first, hit.second];
    const identity: string = key("frame", ...paths);
    const location = { paths, basis: "static" as const };
    const outcome: resolveCollisionHit.IResolution = resolveCollisionHit({
      hit,
      surfaces: collected.surfaces,
      solidOf,
      allowances: layer.allowances ?? [],
      seconds: layer.localSeconds,
      give: collectCollisionParts.give(collected, hit.first, hit.second),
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
              filmSeconds: props.time.filmSeconds,
              outputFrame: props.time.outputFrame,
              ...(shotPath === undefined
                ? {}
                : { shot: { path: shotPath, seconds: layer.localSeconds } }),
            },
          },
        ),
      );
  }
  observeSweptCollision({
    sweeps: layer.sweeps,
    allowances: layer.allowances ?? [],
    groups: new Map(
      collected.parts.flatMap(
        (part: Collision.IPart): [string, Collision.IGroup][] =>
          part.group === undefined ? [] : [[part.id, part.group]],
      ),
    ),
    exclusions: collected.exclusions,
    give: (first: string, second: string): number =>
      collectCollisionParts.give(collected, first, second),
    budget,
    key,
    report,
    findings,
    ...(shotPath === undefined ? {} : { shotPath }),
  });
}
