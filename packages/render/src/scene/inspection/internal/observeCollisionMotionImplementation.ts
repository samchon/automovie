import {
  AutoMovieEngineGeometry,
  AutoMovieEngineValidation,
} from "@automovie/engine";
import type {
  IAutoMovieSceneCollision as Collision,
  IAutoMovieInspectionDiagnostics as Diagnostic,
  IAutoMoviePreparePhysicalGeometry as Geometry,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../AutoMovieRenderInspection";
import { AutoMovieRenderInspectionGeometry } from "../../AutoMovieRenderInspectionGeometry";
import { collectCollisionParts } from "./collectCollisionParts";
import { createCollisionFinding } from "./createCollisionFinding";
import { findCollisionWitness } from "./findCollisionWitness";
import { readCollisionMotion } from "./readCollisionMotion";
import { resolveCollisionHit } from "./resolveCollisionHit";

/*
 * Check the motion between the preceding output instant and the placed one for
 * crossings that neither placed frame shows, by bounded subdivision.
 *
 * Both endpoints are placed through the subject's own synchronous placement. A
 * pair is examined when it is external, neither endpoint confirms it, its
 * motion exceeds half the thinner part's thickness, and its conservative swept
 * bounds overlap: each endpoint box enlarged by half of the part's largest
 * feature displacement, which covers a rotation of up to half a turn. The
 * interval is bisected at placed instants until a midpoint confirms the pair,
 * every remaining span moves less than that half-thickness or leaves the swept
 * bounds apart, or the placement or depth limit is reached. No interval
 * crossing a cut or a declared break is examined. Cached bounds only select
 * candidates; a requested surface is read from its snapshot when collection
 * took one (a rigid mesh), else with its sample's scene placed again.
 * The drawn instant is placed
 * again before returning, so every host keeps drawing it.
 * Parameter props: The span, its continuity, the placement and layer readers, the
 * contact query and the work limits.
 * Returns: Sub-frame findings with their bracketing span, and one coverage row
 * per layer and per unresolved pair.
 */
export function observeCollisionMotionImplementation(
  props: IProps,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  const findings: Diagnostic.IFinding[] = [];
  const coverage: Diagnostic.ICoverage[] = [];
  const to: number = props.time.filmSeconds;
  const from: number = props.fromSeconds;
  const required: Map<string, boolean> = new Map();
  for (const layer of props.layers(to))
    required.set(layer.id, layer.required ?? false);
  function row(
    key: string,
    layer: string,
    status: "checked" | Diagnostic.IUnperformedCoverage["type"],
    reason: string,
    paths?: readonly string[],
  ): void {
    const obligation: boolean = required.get(layer) ?? false;
    const location = {
      basis: "swept" as const,
      ...(paths === undefined ? {} : { paths }),
    };
    coverage.push(
      status === "checked"
        ? {
            check: "collision",
            key,
            required: obligation,
            success: true,
            ...location,
          }
        : {
            check: "collision",
            key,
            required: obligation,
            success: false,
            type: status,
            reason,
          },
    );
  }
  function layerRow(
    status: "checked" | Diagnostic.IUnperformedCoverage["type"],
    reason: string,
  ): void {
    for (const id of required.keys())
      row(JSON.stringify([id, "motion"]), id, status, reason);
  }
  if (from >= to) {
    layerRow("excluded", "no-preceding-motion");
    return { findings, coverage };
  }
  if (!props.continuous) {
    layerRow("excluded", "cut");
    return { findings, coverage };
  }
  const budget: ILimits = { ...props.limits };
  const instants: Map<number, IInstant> = new Map();
  let placed: IInstant;
  function readPlaced(seconds: number): IInstant {
    return readInstant(seconds, props.layers(seconds), budget, props.geometry);
  }
  function place(seconds: number): IInstant | "budget" {
    if (budget.placements === 0) return "budget";
    --budget.placements;
    props.place(seconds);
    return (placed = readPlaced(seconds));
  }
  function exact(state: ILayerState): ILayerState | "budget" | undefined {
    if (placed.seconds !== state.seconds && place(state.seconds) === "budget")
      return "budget";
    const current: ILayerState | undefined = placed.layers.get(state.layerId);
    return current?.localSeconds === state.localSeconds ? current : undefined;
  }
  function at(seconds: number): IInstant | "budget" {
    const known: IInstant | undefined = instants.get(seconds);
    if (known !== undefined) return known;
    const instant: IInstant | "budget" = place(seconds);
    if (instant === "budget") return instant;
    instants.set(seconds, instant);
    return instant;
  }
  const limited: Set<string> = new Set();
  try {
    const end: IInstant = (placed = readPlaced(to));
    instants.set(to, end);
    const start: IInstant | "budget" = at(from);
    if (start === "budget") {
      layerRow("deferred", "motion-placement-limit");
      return { findings, coverage };
    }
    for (const [id, last] of end.layers) {
      const first: ILayerState | undefined = start.layers.get(id);
      if (first === undefined) continue;
      if (first.collected.truncated || last.collected.truncated) {
        limited.add(id);
        continue;
      }
      for (const [a, b] of candidates(first, last)) {
        const paths: readonly string[] = [a, b];
        const key: string = JSON.stringify([id, "motion", ...paths]);
        const begin: IAtOutcome = witnessAt(first, a, b, budget, exact);
        if (begin.kind === "witness") continue;
        const finish: IAtOutcome = witnessAt(last, a, b, budget, exact);
        if (finish.kind === "witness") continue;
        const outcome: IOutcome =
          begin.kind === "limit"
            ? begin
            : finish.kind === "limit"
              ? finish
              : bisect(
                  {
                    id,
                    a,
                    b,
                    at,
                    exact,
                    budget,
                    depth: props.limits.depth,
                    resolved: props.limits.resolved === true,
                  },
                  from,
                  to,
                );
        if (outcome.kind === "clear") continue;
        if (outcome.kind === "limit") {
          limited.add(id);
          row(key, id, "deferred", outcome.reason, paths);
          continue;
        }
        row(key, id, "checked", "", paths);
        findings.push(
          createCollisionFinding(
            key,
            paths,
            "sweep",
            true,
            outcome.separation,
            0,
            outcome.point,
            {
              time: { filmSeconds: outcome.seconds },
              interval: { from: outcome.from, to: outcome.to },
            },
          ),
        );
      }
    }
  } finally {
    props.place(to);
  }
  for (const id of required.keys())
    row(
      JSON.stringify([id, "motion"]),
      id,
      limited.has(id) ? "deferred" : "checked",
      "motion-subdivision-limit",
    );
  if (props.spent !== undefined)
    for (const kind of LIMIT_KINDS) {
      const limit: number | undefined = props.limits[kind];
      const left: number | undefined = budget[kind];
      if (limit !== undefined && left !== undefined)
        props.spent[kind] = limit - left;
    }
  return { findings, coverage };
}
type ILayer = AutoMovieRenderInspection.IPlacedSceneCollisionMotionLayer;
type ILimits = AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;

type IProps = AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps;

/*
 * One placed instant: the collected parts and their memoized solids per layer.
 */
interface IInstant {
  readonly seconds: number;
  readonly layers: ReadonlyMap<string, ILayerState>;
}

/*
 * One layer at one placed instant.
 */
interface ILayerState {
  readonly seconds: number;
  readonly layerId: string;
  readonly localSeconds: number;
  readonly allowances: readonly Collision.IAllowance[] | undefined;
  readonly collected: AutoMovieRenderInspectionGeometry.IResult;
  readonly parts: ReadonlyMap<string, Collision.IPart>;
  readonly motion: ReadonlyMap<string, readCollisionMotion.IPose>;
  readonly solidOf: findCollisionWitness.IProps["solidOf"];
  readonly geometry: Pick<Geometry.IQueries, "contact">;
}

/*
 * Every kind of work an observation may spend: the limits that count work, not
 * the `resolved` flag.
 */
const LIMIT_KINDS: readonly Exclude<keyof ILimits, "resolved">[] = [
  "placements",
  "depth",
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "parts",
];

/*
 * Result of bisecting one pair's span.
 */
type IOutcome = IOutcome.IClear | IOutcome.ILimit | IOutcome.IWitness;

/** Named shapes of `IOutcome`. */
namespace IOutcome {
  export interface IWitness {
    kind: "witness";
    seconds: number;
    from: number;
    to: number;
    point: IAutoMovieVector3;
    separation: number;
  }

  export interface IClear {
    kind: "clear";
  }

  export interface ILimit {
    kind: "limit";
    reason: string;
  }
}

/*
 * Collect every layer at the placed instant and record its feature poses.
 */
function readInstant(
  seconds: number,
  layers: readonly ILayer[],
  budget: IReadInstantBudget,
  geometry: Pick<Geometry.IQueries, "contact">,
): IInstant {
  const states: Map<string, ILayerState> = new Map();
  for (const layer of layers) {
    const collected: AutoMovieRenderInspectionGeometry.IResult =
      AutoMovieRenderInspectionGeometry.collectCollisionParts(layer, budget);
    const parts: Map<string, Collision.IPart> = new Map(
      collected.parts.map(
        (part: Collision.IPart): [string, Collision.IPart] => [part.id, part],
      ),
    );
    const motion: Map<string, readCollisionMotion.IPose> = new Map();
    for (const part of collected.parts) {
      const pose: readCollisionMotion.IPose | null = readCollisionMotion(part);
      if (pose !== null) motion.set(part.id, pose);
    }
    states.set(layer.id, {
      seconds,
      layerId: layer.id,
      localSeconds: layer.localSeconds,
      allowances: layer.allowances,
      geometry,
      collected,
      parts,
      motion,
      solidOf: findCollisionWitness.createSolidLookup(
        parts,
        collected.surfaces,
      ),
    });
  }
  return { seconds, layers: states };
}

/*
 * External pairs whose motion over the span can carry one through the other:
 * moving more than half the thinner part's thickness, with overlapping swept
 * bounds. A pair inside one managed group, or one a jointed body declares
 * never colliding (`collectCollisionParts`' `exclusions`), is not external.
 * Sorted sweep on X keeps the search near-linear.
 */
function candidates(
  first: ILayerState,
  last: ILayerState,
): readonly (readonly [string, string])[] {
  const swept: ICandidatesSweptItem[] = [];
  for (const [id, end] of last.motion) {
    const begin: readCollisionMotion.IPose | undefined = first.motion.get(id);
    if (begin === undefined) continue;
    const group: Collision.IGroup | undefined = last.parts.get(id)?.group;
    swept.push({
      id,
      box: readCollisionMotion.swept(begin, end),
      ...(group === undefined ? {} : { group: `${group.kind}:${group.id}` }),
    });
  }
  swept.sort((x, y): number => x.box.min.x - y.box.min.x);
  const pairs: [string, string][] = [];
  for (let i: number = 0; i < swept.length; ++i)
    for (let j: number = i + 1; j < swept.length; ++j) {
      const a = swept[i]!;
      const b = swept[j]!;
      if (b.box.min.x > a.box.max.x) break;
      if (a.group !== undefined && a.group === b.group) continue;
      if (last.collected.exclusions.get(a.id)?.has(b.id) === true) continue;
      if (!AutoMovieEngineGeometry.subjectBoxesOverlap(a.box, b.box)) continue;
      const moved: number =
        readCollisionMotion.displacement(
          first.motion.get(a.id)!,
          last.motion.get(a.id)!,
        ) +
        readCollisionMotion.displacement(
          first.motion.get(b.id)!,
          last.motion.get(b.id)!,
        );
      const thinner: number = Math.min(
        last.motion.get(a.id)!.thickness,
        last.motion.get(b.id)!.thickness,
      );
      if (moved < thinner / 2) continue;
      pairs.push(a.id < b.id ? [a.id, b.id] : [b.id, a.id]);
    }
  return pairs;
}

/*
 * Bisect a pair's span at placed instants until a witness, clearance or a
 * limit.
 */
function bisect(pair: IBisectPair, from: number, to: number): IOutcome {
  const spans: IBisectSpan[] = [{ from, to, depth: 0 }];
  while (spans.length !== 0) {
    const span = spans.shift()!;
    const begin: IInstant | "budget" = pair.at(span.from);
    const end: IInstant | "budget" = pair.at(span.to);
    if (begin === "budget" || end === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    if (!needsSplit(pair, begin, end)) continue;
    if (span.depth >= pair.depth) {
      // At the film's resolution a span still moving is one no frame shows a
      // crossing in.
      if (pair.resolved) continue;
      return { kind: "limit", reason: "motion-subdivision-limit" };
    }
    const middle: number = (span.from + span.to) / 2;
    if (middle <= span.from || middle >= span.to) continue;
    const placed: IInstant | "budget" = pair.at(middle);
    if (placed === "budget")
      return { kind: "limit", reason: "motion-placement-limit" };
    const state: ILayerState | undefined = placed.layers.get(pair.id);
    if (state !== undefined) {
      const found: IAtOutcome = witnessAt(
        state,
        pair.a,
        pair.b,
        pair.budget,
        pair.exact,
      );
      if (found.kind === "limit") return found;
      if (found.kind === "witness")
        return { ...found, seconds: middle, from: span.from, to: span.to };
    }
    spans.push(
      { from: span.from, to: middle, depth: span.depth + 1 },
      { from: middle, to: span.to, depth: span.depth + 1 },
    );
  }
  return { kind: "clear" };
}

/*
 * Whether the pair's motion over a span can still hide a crossing.
 */
function needsSplit(
  pair: INeedsSplitPair,
  begin: IInstant,
  end: IInstant,
): boolean {
  const first: ILayerState | undefined = begin.layers.get(pair.id);
  const last: ILayerState | undefined = end.layers.get(pair.id);
  const a0 = first?.motion.get(pair.a);
  const a1 = last?.motion.get(pair.a);
  const b0 = first?.motion.get(pair.b);
  const b1 = last?.motion.get(pair.b);
  if (!a0 || !a1 || !b0 || !b1) return false;
  if (
    !AutoMovieEngineGeometry.subjectBoxesOverlap(
      readCollisionMotion.swept(a0, a1),
      readCollisionMotion.swept(b0, b1),
    )
  )
    return false;
  const moved: number =
    readCollisionMotion.displacement(a0, a1) +
    readCollisionMotion.displacement(b0, b1);
  return moved >= Math.min(a1.thickness, b1.thickness) / 2;
}

/* The outcome of resolving one pair at its actual placed instant. */
type IAtOutcome =
  | IAtOutcome.IAtOutcomeClear
  | IAtOutcome.IAtOutcomeLimit
  | IAtOutcome.IAtOutcomeWitness;

/** Named shapes of `IAtOutcome`. */
namespace IAtOutcome {
  export interface IAtOutcomeWitness {
    kind: "witness";
    point: IAutoMovieVector3;
    separation: number;
  }

  export interface IAtOutcomeClear {
    kind: "clear";
  }

  export interface IAtOutcomeLimit {
    kind: "limit";
    reason: string;
  }
}

/* Resolve the saved broad pair, replaying only when it needs a drawn surface. */
function witnessAt(
  state: ILayerState,
  a: string,
  b: string,
  budget: ILimits,
  exact: (state: ILayerState) => ILayerState | "budget" | undefined,
): IAtOutcome {
  const first: Collision.IPart | undefined = state.parts.get(a);
  const second: Collision.IPart | undefined = state.parts.get(b);
  if (first === undefined || second === undefined || state.collected.truncated)
    return { kind: "limit", reason: "motion-part-unavailable" };
  const result: Collision.IResult =
    AutoMovieEngineValidation.measureSceneCollision({
      parts: [first, second],
      geometry: state.geometry,
      seconds: state.localSeconds,
      allowances: state.allowances,
      maxComparisons: Math.min(budget.comparisons, 16),
    });
  budget.comparisons -= Object.values(result.compared).reduce(
    (x: number, y: number): number => x + y,
    0,
  );
  for (const hit of result.findings) {
    // A drawn surface is read at the state's instant: from its snapshot when
    // both parts' surfaces were taken at collection, else from the scene
    // placed there again.
    if (
      (hit.status === "proxy" ||
        (hit.status === "candidate" && hit.basis !== "displayed")) &&
      !(snapshot(state, a) && snapshot(state, b))
    ) {
      const replay: ILayerState | "budget" | undefined = exact(state);
      if (replay === "budget")
        return { kind: "limit", reason: "motion-placement-limit" };
      if (replay === undefined)
        return { kind: "limit", reason: "motion-layer-unavailable" };
      // Rebind IDs against the replayed graph; a seek may replace a mesh or a layer root.
      if (replay !== state) return witnessAt(replay, a, b, budget, exact);
    }
    const outcome: resolveCollisionHit.IResolution = resolveCollisionHit({
      hit,
      surfaces: state.collected.surfaces,
      solidOf: state.solidOf,
      allowances: state.allowances ?? [],
      seconds: state.localSeconds,
      give: collectCollisionParts.give(state.collected, a, b),
      budget,
    });
    if (outcome.success && outcome.type === "witness")
      return {
        kind: "witness",
        point: outcome.point,
        separation: outcome.separation,
      };
    if (!outcome.success && outcome.type === "budget")
      return { kind: "limit", reason: "motion-surface-witness-limit" };
    if (!outcome.success && outcome.type === "incomplete")
      return { kind: "limit", reason: "motion-surface-witness-incomplete" };
  }
  return result.budgetExhausted || result.unavailablePairs.length !== 0
    ? {
        kind: "limit",
        reason: result.budgetExhausted
          ? "motion-comparison-limit"
          : "motion-pair-unavailable",
      }
    : { kind: "clear" };
}

/*
 * Whether a part's drawn surface reads the same at any later placement: it has
 * none, or its surface was snapshotted at collection
 * (`collectCollisionParts.IPartSurface.snapshot`).
 */
function snapshot(state: ILayerState, part: string): boolean {
  const surface: collectCollisionParts.IPartSurface | undefined =
    state.collected.surfaces.get(part);
  return surface === undefined || surface.snapshot === true;
}

interface IReadInstantBudget {
  posedVertices: number;
  parts?: number;
}

interface ICandidatesSweptItem {
  id: string;
  box: IAutoMovieSubjectBox;
  group?: string;
}

interface IBisectPair {
  id: string;
  a: string;
  b: string;
  at: (seconds: number) => IInstant | "budget";
  exact: (state: ILayerState) => ILayerState | "budget" | undefined;
  budget: ILimits;
  depth: number;
  resolved: boolean;
}

interface IBisectSpan {
  from: number;
  to: number;
  depth: number;
}

interface INeedsSplitPair {
  id: string;
  a: string;
  b: string;
}
