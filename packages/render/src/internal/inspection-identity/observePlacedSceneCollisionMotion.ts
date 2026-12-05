import { AutoMovieEngineCollision, AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import { createCollisionFinding } from "../collision-inspection/createCollisionFinding";
import type { IFindCollisionWitnessProps } from "../collision-inspection/IFindCollisionWitnessProps";
import { prepareCollisionSolidLookup } from "../collision-inspection/prepareCollisionSolidLookup";
import { COLLISION_BOUND_BUDGET_REASON } from "../collision-inspection/COLLISION_BOUND_BUDGET_REASON";
import { readCollisionMotion } from "../collision-inspection/readCollisionMotion";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { measureCollisionDisplacement } from "../collision-inspection/measureCollisionDisplacement";
import { resolveCollisionHit } from "../collision-inspection/resolveCollisionHit";
import type { CollisionHitResolution } from "../collision-inspection/CollisionHitResolution";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

/**
 * Check the motion between the preceding output instant and the placed one
 * for crossings that neither placed frame shows, by bounded subdivision.
 *
 * Both endpoints are placed through the subject's own synchronous placement.
 * A pair is examined when it is external, neither endpoint confirms it, its
 * motion exceeds half the thinner part's thickness, and its conservative
 * swept bounds overlap: each endpoint box enlarged by half of the part's
 * largest feature displacement, which covers a rotation of up to half a turn.
 * The interval is bisected at placed instants until a midpoint confirms the
 * pair, every remaining span moves less than that half-thickness or leaves
 * the swept bounds apart, or a work limit is reached. The comparison budget
 * covers broad pair visits as well as their contact and witness queries.
 * No interval crossing a cut or a declared break is examined. The drawn
 * instant is placed again before returning, so every host keeps drawing it.
 *
 * @param props The span, its continuity, the placement and layer readers, the
 *   contact query and the work limits.
 * @returns Sub-frame findings with their bracketing span, and one coverage
 *   row per layer and per unresolved pair.
 */
export function observePlacedSceneCollisionMotion(
  props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  collectEnd: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    AutoMovieRenderInspectionGeometry.collectCollisionParts,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const to: number = props.time.filmTime;
  const from: number = props.fromSeconds;
  const endLayers: readonly AutoMovieRenderInspection.IPlacedSceneCollisionMotionLayer[] =
    props.layers(to);
  const required: Map<string, boolean> = new Map();
  for (const layer of endLayers) required.set(layer.id, layer.required ?? false);
  function row(
    key: string,
    layer: string,
    status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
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
    status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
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
  const budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits = {
    ...props.limits,
  };
  const instants: Map<number, IInstant> = new Map();
  let placed: IInstant;
  function place(seconds: number, readMotion: boolean): IInstant | "budget" {
    if (budget.placements === 0) return "budget";
    --budget.placements;
    props.place(seconds);
    return (placed = readInstant(
      seconds,
      props.layers(seconds),
      budget,
      props.geometry,
      readMotion,
    ));
  }
  function exact(state: ILayerState): ILayerState | "budget" | undefined {
    // A witness replay rebinds displayed parts and surfaces. The original
    // instant already holds the feature poses read by the swept search.
    if (
      placed.seconds !== state.seconds &&
      place(state.seconds, false) === "budget"
    )
      return "budget";
    const current: ILayerState | undefined = placed.layers.get(state.layerId);
    return current?.localSeconds === state.localSeconds ? current : undefined;
  }
  function at(seconds: number): IInstant | "budget" {
    const known: IInstant | undefined = instants.get(seconds);
    if (known !== undefined) return known;
    const instant: IInstant | "budget" = place(seconds, true);
    if (instant === "budget") return instant;
    instants.set(seconds, instant);
    return instant;
  }
  const limited: Map<string, string> = new Map();
  try {
    const end: IInstant = (placed = readInstant(
      to,
      endLayers,
      budget,
      props.geometry,
      true,
      collectEnd,
    ));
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
        limited.set(id, "motion-subdivision-limit");
        continue;
      }
      if (first.collected.boundsDeferred || last.collected.boundsDeferred)
        limited.set(id, "motion-posed-vertex-limit");
      for (const candidate of candidates(first, last, budget)) {
        if (candidate === "budget") {
          limited.set(id, "motion-comparison-limit");
          break;
        }
        const [a, b] = candidate;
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
                  { id, a, b, at, exact, budget, depth: props.limits.depth },
                  from,
                  to,
                );
        if (outcome.kind === "clear") continue;
        if (outcome.kind === "limit") {
          if (!limited.has(id)) limited.set(id, outcome.reason);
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
              time: { filmTime: outcome.seconds },
              interval: { start: outcome.from, end: outcome.to },
            },
          ),
        );
      }
    }
  } finally {
    props.place(to);
    if (props.spent !== undefined)
      for (const kind of OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS) {
        const limit: number | undefined = props.limits[kind];
        const left: number | undefined = budget[kind];
        if (limit !== undefined && left !== undefined)
          props.spent[kind] = limit - left;
      }
  }
  for (const id of required.keys()) {
    const reason: string | undefined = limited.get(id);
    row(
      JSON.stringify([id, "motion"]),
      id,
      reason === undefined ? "checked" : "deferred",
      reason ?? "",
    );
  }
  return { findings, coverage };
}

/**
 * Every kind of work an observation may spend.
 */
const OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS: readonly (keyof AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits)[] = [
  "placements",
  "depth",
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "parts",
];

/**
 * One placed instant: the collected parts and their memoized solids per layer.
 */
interface IInstant {
  readonly seconds: number;
  readonly layers: ReadonlyMap<string, ILayerState>;
}

/**
 * One layer at one placed instant.
 */
interface ILayerState {
  readonly seconds: number;
  readonly layerId: string;
  readonly localSeconds: number;
  readonly allowances: readonly IAutoMovieSceneCollision.IAllowance[] | undefined;
  readonly collected: AutoMovieRenderInspectionGeometry.IResult;
  readonly parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>;
  readonly motion: ReadonlyMap<string, ICollisionMotionPose>;
  readonly solidOf: IFindCollisionWitnessProps["solidOf"];
  readonly geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
}

/**
 * Result of bisecting one pair's span.
 */
type IOutcome = IClearCollisionCheck | ICollisionCheckLimit | ICollisionCheckWitness;

interface ICollisionCheckWitness {
  kind: "witness";
  seconds: number;
  from: number;
  to: number;
  point: IAutoMovieVector3;
  separation: number;
}

interface IClearCollisionCheck {
  kind: "clear";
}

interface ICollisionCheckLimit {
  kind: "limit";
  reason: string;
}

/**
 * Collect every layer at this placement and record feature poses for a swept
 * search.
 */
function readInstant(
  seconds: number,
  layers: readonly AutoMovieRenderInspection.IPlacedSceneCollisionMotionLayer[],
  budget: IReadInstantBudget,
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">,
  readMotion: boolean,
  collect: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    AutoMovieRenderInspectionGeometry.collectCollisionParts,
): IInstant {
  const states: Map<string, ILayerState> = new Map();
  for (const layer of layers) {
    const collected: AutoMovieRenderInspectionGeometry.IResult =
      collect(layer, budget);
    const parts: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
    const motion: Map<string, ICollisionMotionPose> = new Map();
    for (const part of collected.parts) {
      parts.set(part.id, part);
      if (readMotion) {
        const pose: ICollisionMotionPose | null = readCollisionMotion(
          part,
        );
        if (pose !== null) motion.set(part.id, pose);
      }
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
      solidOf: prepareCollisionSolidLookup(
        parts,
        collected.surfaces,
      ),
    });
  }
  return { seconds, layers: states };
}

/**
 * External pairs whose motion over the span can carry one through the other:
 * moving more than half the thinner part's thickness, with overlapping swept
 * bounds. A pair inside one managed group, or one a jointed body declares
 * never colliding (`collectCollisionParts`' `exclusions`), is not external.
 * Visit pairs in sorted X order and charge every attempted comparison before
 * testing it. Stop at the first unaffordable visit.
 */
function* candidates(
  first: ILayerState,
  last: ILayerState,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
): Generator<readonly [string, string] | "budget", void> {
  const swept: ICandidatesSweptItem[] = [];
  for (const [id, end] of last.motion) {
    const begin: ICollisionMotionPose | undefined = first.motion.get(id);
    if (begin === undefined) continue;
    const group: IAutoMovieSceneCollision.IGroup | undefined = last.parts.get(
      id,
    )?.group;
    const moved: number = measureCollisionDisplacement(begin, end);
    swept.push({
      id,
      box: boundSweptCollision(begin, end, moved),
      moved,
      thickness: end.thickness,
      ...(group === undefined ? {} : { group: `${group.kind}:${group.id}` }),
    });
  }
  swept.sort((x, y): number => x.box.min.x - y.box.min.x);
  for (let i: number = 0; i < swept.length; ++i)
    for (let j: number = i + 1; j < swept.length; ++j) {
      if (budget.comparisons < 1) {
        yield "budget";
        return;
      }
      --budget.comparisons;
      const a = swept[i]!;
      const b = swept[j]!;
      if (b.box.min.x > a.box.max.x) break;
      if (a.group !== undefined && a.group === b.group) continue;
      if (last.collected.exclusions.get(a.id)?.has(b.id) === true) continue;
      if (!AutoMovieEngineGeometry.subjectBoxesOverlap(a.box, b.box)) continue;
      if (a.moved + b.moved < Math.min(a.thickness, b.thickness) / 2) continue;
      yield a.id < b.id ? [a.id, b.id] : [b.id, a.id];
    }
}

/**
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
    // A span still moving at the depth limit is unproven: it is reported as
    // deferred coverage, never as clear, so the resolution and every interval
    // it leaves open are stated.
    if (span.depth >= pair.depth)
      return { kind: "limit", reason: "motion-subdivision-limit" };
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

/**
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
  const aMoved: number = measureCollisionDisplacement(a0, a1);
  const bMoved: number = measureCollisionDisplacement(b0, b1);
  return (
    aMoved + bMoved >= Math.min(a1.thickness, b1.thickness) / 2 &&
    AutoMovieEngineGeometry.subjectBoxesOverlap(
      boundSweptCollision(a0, a1, aMoved),
      boundSweptCollision(b0, b1, bMoved),
    )
  );
}

/** The outcome of resolving one pair at its actual placed instant. */
type IAtOutcome =
  | IClearPlacedCollision
  | IPlacedCollisionLimit
  | IPlacedCollisionWitness;

interface IPlacedCollisionWitness {
  kind: "witness";
  point: IAutoMovieVector3;
  separation: number;
}

interface IClearPlacedCollision {
  kind: "clear";
}

interface IPlacedCollisionLimit {
  kind: "limit";
  reason: string;
}

/** Resolve the saved broad pair, replaying only when it needs a drawn surface. */
function witnessAt(
  state: ILayerState,
  a: string,
  b: string,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
  exact: (state: ILayerState) => ILayerState | "budget" | undefined,
): IAtOutcome {
  const first: IAutoMovieSceneCollision.IPart | undefined = state.parts.get(a);
  const second: IAutoMovieSceneCollision.IPart | undefined = state.parts.get(b);
  if (first === undefined || second === undefined || state.collected.truncated)
    return { kind: "limit", reason: "motion-part-unavailable" };
  if (
    state.collected.reasons.get(a) === COLLISION_BOUND_BUDGET_REASON ||
    state.collected.reasons.get(b) === COLLISION_BOUND_BUDGET_REASON
  )
    return { kind: "limit", reason: "motion-posed-vertex-limit" };
  const result: IAutoMovieSceneCollision.IResult =
    AutoMovieEngineCollision.measureSceneCollision({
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
    const outcome: CollisionHitResolution = resolveCollisionHit({
      hit,
      surfaces: state.collected.surfaces,
      solidOf: state.solidOf,
      allowances: state.allowances ?? [],
      seconds: state.localSeconds,
      give: readCollisionAllowance(state.collected, a, b),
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

/**
 * Whether a part's drawn surface reads the same at any later placement: it has
 * none, or its surface was snapshotted at collection
 * (`ICollisionPartSurface.snapshot`).
 */
function snapshot(state: ILayerState, part: string): boolean {
  const surface: ICollisionPartSurface | undefined =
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
  moved: number;
  thickness: number;
  group?: string;
}

interface IBisectPair {
  id: string;
  a: string;
  b: string;
  at: (seconds: number) => IInstant | "budget";
  exact: (state: ILayerState) => ILayerState | "budget" | undefined;
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
  depth: number;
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
