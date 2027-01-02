import type {
  IAutoMovieCompilerInspection,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { createCollisionFinding } from "../collision-inspection/createCollisionFinding";
import { createVersionedGeometryReadings } from "../collision-inspection/createVersionedGeometryReadings";
import { inspectPlacement } from "../collision-inspection/inspectPlacement";
import { placeRigidSurface } from "../collision-inspection/placeRigidSurface";
import { readCollisionInstances } from "../collision-inspection/readCollisionInstances";
import { readWholeSurface } from "../collision-inspection/readWholeSurface";
import { spendCollisionWork } from "../collision-inspection/spendCollisionWork";
import { writeSpentCollisionWork } from "../collision-inspection/writeSpentCollisionWork";
import type { IAtOutcome } from "./IAtOutcome";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ICollisionMotionReuse } from "./ICollisionMotionReuse";
import type { IHeldMotionStart } from "./IHeldMotionStart";
import type { ILayerState } from "./ILayerState";
import type { IOpenPair } from "./IOpenPair";
import type { IOutcome } from "./IOutcome";
import type { MotionWayReader } from "./MotionWayReader";
import type { StrayingReader } from "./StrayingReader";
import { admitHeldMotionStart } from "./admitHeldMotionStart";
import { candidates } from "./candidates";
import { findMotionCandidatePairs } from "./findMotionCandidatePairs";
import { findMotionGap } from "./findMotionGap";
import { isHeldPartChanged } from "./isHeldPartChanged";
import { isPosedAt } from "./isPosedAt";
import { prepareMotionWayReader } from "./prepareMotionWayReader";
import { prepareStrayingReader } from "./prepareStrayingReader";
import { readInstant } from "./readInstant";
import { readPairTravel } from "./readPairTravel";
import { searchPairMeeting } from "./searchPairMeeting";
import { witnessAt } from "./witnessAt";

/**
 * Check the motion between the preceding output instant and the placed one
 * for crossings that neither placed frame shows.
 *
 * Both endpoints are placed through the subject's own synchronous placement.
 * A pair is examined when it is external, a part of it moves and the boxes
 * around both endpoints, enlarged by the straying of each part, overlap.
 * Physics bounds the time in which the pair can meet, and the scene is placed
 * within that time alone, until an instant confirms the pair, every remaining
 * span is proven free of a crossing, or a work limit is reached. An unknown
 * straying only suggests where to look, so such a pair ends as a finding or as
 * not checked. Every row that is not checked names its cause. A pair that meets
 * at an endpoint is left to the check of that placed frame and told so. A
 * checked layer row covers the parts of both endpoints.
 *
 * The comparison budget covers broad pair visits as well as their contact and
 * witness queries. No interval crossing a cut or a declared break is examined.
 * The drawn instant is placed again before returning, so every host keeps
 * drawing it.
 *
 * Without a comparison limit, a start that `reuse` holds from an earlier drawn
 * second replaces the first placement. When `expired` ends the work, the layer
 * is reported as not checked. The held start keeps the outcomes, so the next
 * frame of the same instant goes on where this one stopped. A pair starts anew
 * when a part of it has another surface or another straying by then.
 *
 * @param props The span, its continuity, the placement and layer readers, the
 *   contact query, what is known of the motion and the work limits.
 * @returns Sub-frame findings with their bracketing span, and one coverage
 *   row per layer and per pair that is found, unresolved or excluded.
 */
export function observePlacedSceneCollisionMotion(
  props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  collectEnd?: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts,
  reuse?: ICollisionMotionReuse,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  return inspectPlacement((inspection) =>
    readPlacedSceneCollisionMotion(inspection, props, collectEnd, reuse),
  );
}

function readPlacedSceneCollisionMotion(
  inspection: IAutoMovieCompilerInspection,
  props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  collectEnd?: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts,
  reuse?: ICollisionMotionReuse,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const to: number = props.time.filmTime;
  const from: number = props.fromSeconds;
  const endLayers: readonly AutoMovieRenderInspection.IPlacedSceneCollisionMotionLayer[] =
    props.layers(to);
  const required: Map<string, boolean> = new Map();
  for (const layer of endLayers)
    required.set(layer.id, layer.required ?? false);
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
            code: reason,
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
  const readings: ICollisionGeometryReadings =
    reuse?.readings ?? createVersionedGeometryReadings();
  const unboundedParts: boolean = typeof budget.parts !== "number";
  let activeMidpointIds: Set<string> | undefined;
  let collectActiveIds: ReadonlySet<string> | undefined;
  const collectPlaced: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    (layer, layerBudget) =>
      collectCollisionParts(
        layer,
        layerBudget,
        readCollisionInstances,
        readings,
        activeMidpointIds !== undefined,
        unboundedParts ? collectActiveIds : undefined,
      );
  const instants: Map<number, ICollisionMotionInstant> = new Map();
  const wayOf: MotionWayReader = prepareMotionWayReader();
  const strays: StrayingReader = prepareStrayingReader(props.straying);
  let placed: ICollisionMotionInstant;
  let placedDirty: boolean = false;
  // The first pair of a frame that stands still is examined whatever it takes,
  // so every pair is reached after enough frames.
  let patient: boolean = false;
  let timedOut: boolean = false;
  function stop(
    next?: AutoMovieRenderInspection.IPlacedSceneCollisionWork,
  ): boolean {
    return !patient && props.expired?.(next) === true;
  }
  function place(
    seconds: number,
    readMotion: boolean,
  ): ICollisionMotionInstant | "budget" {
    if (stop({ kind: "placement", count: 1 })) {
      timedOut = true;
      return "budget";
    }
    return spendCollisionWork(budget, "placements", 1)
      ? visit(seconds, readMotion)
      : "budget";
  }
  function visit(
    seconds: number,
    readMotion: boolean,
  ): ICollisionMotionInstant {
    placedDirty = true;
    props.place(seconds);
    collectActiveIds = readMotion ? activeMidpointIds : undefined;
    try {
      return (placed = readInstant(
        seconds,
        props.layers(seconds),
        budget,
        props.geometry,
        readMotion,
        collectPlaced,
        undefined,
        readMotion ? activeMidpointIds : undefined,
      ));
    } finally {
      collectActiveIds = undefined;
    }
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
  function at(seconds: number): ICollisionMotionInstant | "budget" {
    const known: ICollisionMotionInstant | undefined = instants.get(seconds);
    if (known !== undefined) return known;
    const instant: ICollisionMotionInstant | "budget" = place(seconds, true);
    if (instant === "budget") return instant;
    instants.set(seconds, instant);
    return instant;
  }
  /** Read the poses of these parts too at every instant between the ends from now on. */
  function watch(parts: readonly string[]): void {
    if (parts.length === 0) return;
    activeMidpointIds ??= new Set<string>();
    const watched: Set<string> = activeMidpointIds;
    const { size } = watched;
    for (const id of parts) watched.add(id);
    if (watched.size === size) return;
    // An instant that was read before for fewer parts has no pose of the new ones.
    for (const seconds of [...instants.keys()])
      if (seconds !== from && seconds !== to) instants.delete(seconds);
  }
  // Without a limit there is no visit to charge, so the search uses its tree.
  const unboundedBudget: boolean = budget.comparisons === null;
  const span: { held?: IHeldMotionStart } = {};
  function begin(
    end: ICollisionMotionInstant,
  ): ICollisionMotionInstant | "budget" {
    // The frame drawn before may be the start itself.
    if (reuse?.previousInstant?.seconds === from)
      instants.set(from, reuse.previousInstant);
    if (!unboundedBudget) return at(from);
    const kept: IHeldMotionStart | null =
      reuse?.heldStart === undefined
        ? null
        : admitHeldMotionStart(reuse.heldStart, from, end, strays);
    if (kept === null) {
      patient = reuse?.still === true;
      const instant: ICollisionMotionInstant | "budget" = at(from);
      patient = false;
      if (instant === "budget") return instant;
      span.held = { instant, end, strays, outcomes: new Map(), open: new Map() };
    } else {
      span.held = kept;
      instants.set(from, kept.instant);
    }
    reuse?.onStart?.(span.held);
    return span.held.instant;
  }
  /** Read the live surfaces of some parts while the scene stands at the state. */
  function pose(state: ILayerState, ...parts: string[]): boolean {
    const waiting: ICollisionPartSurface[] = [];
    for (const id of parts) {
      const surface: ICollisionPartSurface | undefined = state.collected.surfaces.get(
        id,
      );
      if (surface === undefined || surface.owns !== undefined) return false;
      if (!isPosedAt(state, id)) waiting.push(surface);
    }
    if (waiting.length === 0) return true;
    if (placed.seconds !== state.seconds) exact(state);
    if (placed.seconds !== state.seconds) return false;
    const vertices: number = waiting.reduce(
      (sum, { vertices = 0 }) => sum + vertices,
      0,
    );
    if (stop({ kind: "vertex", count: vertices })) {
      timedOut = true;
      return false;
    }
    for (const surface of waiting) surface.read();
    for (const id of parts) state.posed.add(id);
    return true;
  }
  /**
   * Decide the pairs of a layer that nothing has decided yet: all rigid pairs
   * first, which needs no placement, then the deforming ones and then what is
   * left by placing the instants between.
   *
   * @returns False when the time ended before every pair was decided.
   */
  function settle(
    first: ILayerState,
    last: ILayerState,
    pairs: readonly (readonly [string, string])[],
    { outcomes, open }: Pick<IHeldMotionStart, "outcomes" | "open">,
    keyOf: (a: string, b: string) => string,
  ): boolean {
    let done: number = 0;
    function next(): boolean {
      patient = false;
      if (done === 0 && reuse?.still === true) patient = true;
      else if (stop()) return false;
      ++done;
      return true;
    }
    function decide(key: string, outcome: IOutcome): void {
      outcomes.set(key, outcome);
      open.delete(key);
    }
    /** What a pair is that physics finds apart all the way, which an unknown straying leaves open. */
    const apart = ([a, b]: readonly [string, string]): IOutcome =>
      strays(first, last, a) === Infinity || strays(first, last, b) === Infinity
        ? { kind: "limit", reason: "motion-unbounded" }
        : { kind: "clear" };
    /** The time in which a pair may meet, `null` when it never does and `undefined` when unknown. */
    const boundMeeting = (
      pair: readonly [string, string],
      read: typeof readWholeSurface,
    ): AutoMoviePhysicsSurfaceGap.IMeeting | null | undefined => {
      const travel: AutoMoviePhysicsSurfaceGap.ITravel | null =
        readPairTravel(first, last, pair, read, wayOf, strays);
      return travel === null ? undefined : AutoMoviePhysicsSurfaceGap.boundMeeting(travel);
    };
    const between = (
      meeting: AutoMoviePhysicsSurfaceGap.IMeeting | undefined,
    ): IOpenPair => ({ next: "between", ...(meeting === undefined ? {} : { meeting }) });
    const isWhole = (id: string): boolean =>
      [first, last].every(({ collected }: ILayerState): boolean => {
        const surface: ICollisionPartSurface | undefined = collected.surfaces.get(id);
        return surface !== undefined && surface.owns === undefined;
      });
    const isRigid = (id: string): boolean =>
      first.collected.surfaces.get(id)?.rigidSnapshot !== undefined;
    const waiting = (way: IOpenPair["next"]): (readonly [string, string])[] =>
      pairs.filter(([a, b]) => open.get(keyOf(a, b))?.next === way);
    try {
      for (const pair of pairs) {
        const [a, b] = pair;
        const key = keyOf(a, b);
        if (outcomes.has(key) || open.has(key)) continue;
        if (!next()) return false;
        const meeting: AutoMoviePhysicsSurfaceGap.IMeeting | null | undefined =
          boundMeeting(pair, placeRigidSurface);
        if (meeting === null) outcomes.set(key, apart(pair));
        else if (isWhole(a) && isWhole(b) && !(isRigid(a) && isRigid(b)))
          open.set(key, { next: "deforming" });
        else open.set(key, between(meeting));
      }
      if (open.size === 0) return true;
      const deforming: (readonly [string, string])[] = waiting("deforming");
      // With no clock one visit to each end serves every deforming pair.
      const visits: readonly (readonly (readonly [string, string])[])[] =
        props.expired === undefined
          ? [deforming]
          : deforming.map((pair) => [pair]);
      for (const visit of visits) {
        if (visit.length === 0) continue;
        if (!next()) return false;
        const parts: string[] = [...new Set(visit.flat())];
        const ready: boolean = pose(first, ...parts) && pose(last, ...parts);
        if (timedOut) return false;
        for (const pair of visit) {
          const [a, b] = pair;
          const meeting: AutoMoviePhysicsSurfaceGap.IMeeting | null | undefined =
            ready ? boundMeeting(pair, readWholeSurface) : undefined;
          if (meeting === null) decide(keyOf(a, b), apart(pair));
          else open.set(keyOf(a, b), between(meeting));
        }
      }
      if (open.size === 0) return true;
      const rest: (readonly [string, string])[] = waiting("between");
      watch(rest.flat());
      for (const [a, b] of rest) {
        if (!next()) return false;
        const key = keyOf(a, b);
        const outcome: IOutcome = examine(first, last, a, b, open.get(key)?.meeting);
        if (timedOut) return false;
        decide(key, outcome);
      }
      return true;
    } finally {
      patient = false;
      timedOut = false;
    }
  }
  /** Decide one pair by its ends and, when both are free, by the instants between. */
  function examine(
    first: ILayerState,
    last: ILayerState,
    a: string,
    b: string,
    meeting?: AutoMoviePhysicsSurfaceGap.IMeeting,
  ): IOutcome {
    // Read each end while the scene stands there, for the proofs between them.
    if (unboundedBudget) pose(first, a, b);
    const beginning: IAtOutcome = witnessAt(
      first,
      a,
      b,
      budget,
      exact,
      inspection,
    );
    // Contact at an instant itself is left to the check of the placed frame.
    if (beginning.kind === "witness") return ENDPOINT_CONTACT;
    if (unboundedBudget) pose(last, a, b);
    const finish: IAtOutcome = witnessAt(last, a, b, budget, exact, inspection);
    if (finish.kind === "witness") return ENDPOINT_CONTACT;
    if (beginning.kind === "limit") return beginning;
    if (finish.kind === "limit") return finish;
    return searchPairMeeting(
      {
        id: first.layerId,
        a,
        b,
        at,
        exact,
        way: wayOf,
        strays,
        meeting,
        budget,
        depth: props.limits.depth,
        pose: (state: ILayerState): void => {
          if (unboundedBudget) pose(state, a, b);
        },
      },
      { from, to },
      inspection,
    );
  }
  const limited: Map<string, string> = new Map();
  try {
    const end: ICollisionMotionInstant = readInstant(
      to,
      endLayers,
      budget,
      props.geometry,
      true,
      // Without a reader of its own the end shares the readings of the other instants, so
      // physics knows a surface at both ends by its one shape.
      collectEnd ?? collectPlaced,
      reuse?.settledEnd,
      undefined,
      reuse?.previousInstant ?? reuse?.poses,
    );
    placed = end;
    instants.set(to, end);
    reuse?.onEndInstant?.(end);
    const start: ICollisionMotionInstant | "budget" = begin(end);
    if (start === "budget") {
      layerRow("deferred", timedOut ? "time-limit" : "motion-placement-limit");
      return { findings, coverage };
    }
    for (const [id, first] of start.layers)
      if (!end.layers.has(id)) {
        required.set(id, first.required ?? false);
        limited.set(id, "motion-layer-unavailable");
      }
    for (const [id, last] of end.layers) {
      const first: ILayerState | undefined = start.layers.get(id);
      if (first === undefined) {
        limited.set(id, "motion-layer-unavailable");
        continue;
      }
      if (first.collected.truncated || last.collected.truncated) {
        limited.set(id, "motion-subdivision-limit");
        continue;
      }
      if (first.collected.boundsDeferred || last.collected.boundsDeferred)
        limited.set(id, "motion-posed-vertex-limit");
      const found: Pick<IHeldMotionStart, "outcomes" | "open"> =
        span.held ?? { outcomes: new Map(), open: new Map() };
      const { outcomes } = found;
      const keyOf = (a: string, b: string): string => JSON.stringify([
        id,
        "motion",
        a,
        b,
      ]);
      let pairs: readonly (readonly [string, string])[];
      if (unboundedBudget) {
        pairs = findMotionCandidatePairs(first, last, strays);
        const earlier: IHeldMotionStart | undefined = reuse?.heldStart;
        if (earlier !== undefined && earlier.outcomes === found.outcomes) {
          const changed: ReadonlySet<string> = new Set([...last.parts.keys()].filter(
            (part): boolean => isHeldPartChanged(earlier, last, strays, part),
          ));
          for (const [a, b] of pairs)
            if (changed.has(a) || changed.has(b)) {
              const key = keyOf(a, b);
              outcomes.delete(key);
              found.open.delete(key);
            }
        }
        if (!settle(first, last, pairs, found, keyOf))
          limited.set(id, "time-limit");
      } else {
        const visited: (readonly [string, string])[] = [];
        pairs = visited;
        for (const candidate of candidates(first, last, budget, strays)) {
          if (candidate === "budget") {
            limited.set(id, "motion-comparison-limit");
            break;
          }
          const [a, b] = candidate;
          visited.push(candidate);
          const outcome: IOutcome = examine(first, last, a, b);
          if (timedOut) {
            limited.set(id, "time-limit");
            break;
          }
          outcomes.set(keyOf(a, b), outcome);
        }
      }
      for (const paths of pairs) {
        const key: string = keyOf(...paths);
        const outcome: IOutcome | undefined = outcomes.get(key);
        if (outcome === undefined || outcome.kind === "clear") continue;
        if (outcome.kind === "limit") {
          if (!limited.has(id)) limited.set(id, outcome.reason);
          row(key, id, "deferred", outcome.reason, paths);
          continue;
        }
        if (outcome.kind === "excluded") {
          row(key, id, "excluded", outcome.reason, paths);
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
      const gap: string | null = limited.has(id)
        ? null
        : findMotionGap(first, last, strays);
      if (gap !== null) limited.set(id, gap);
    }
  } finally {
    if (placedDirty) props.place(to);
    if (props.spent !== undefined)
      writeSpentCollisionWork(props.limits, budget, props.spent);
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

/** The frame check reports a pair that meets where the span begins or ends. */
const ENDPOINT_CONTACT: IOutcome = {
  kind: "excluded",
  reason: "motion-endpoint-contact",
};
