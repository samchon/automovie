import { inspectPlacement } from "../collision-inspection/inspectPlacement";
import type { IAutoMovieCompilerInspection, IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { createCollisionFinding } from "../collision-inspection/createCollisionFinding";
import { createVersionedGeometryReadings } from "../collision-inspection/createVersionedGeometryReadings";
import { isDeformingPairSeparatedOverSpan } from "../collision-inspection/isDeformingPairSeparatedOverSpan";
import { isRigidPairSeparatedOverSpan } from "../collision-inspection/isRigidPairSeparatedOverSpan";
import { readCollisionInstances } from "../collision-inspection/readCollisionInstances";
import { spendCollisionWork } from "../collision-inspection/spendCollisionWork";
import type { IAtOutcome } from "./IAtOutcome";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ICollisionMotionReuse } from "./ICollisionMotionReuse";
import type { IHeldMotionStart } from "./IHeldMotionStart";
import type { ILayerState } from "./ILayerState";
import type { IOutcome } from "./IOutcome";
import { OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS } from "./OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS";
import { admitHeldMotionStart } from "./admitHeldMotionStart";
import { bisectCollisionMotion } from "./bisectCollisionMotion";
import { candidates } from "./candidates";
import { findMotionCandidatePairs } from "./findMotionCandidatePairs";
import { readInstant } from "./readInstant";
import { witnessAt } from "./witnessAt";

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
 * With a comparison limit, a start that `reuse` holds from an earlier drawn
 * second replaces the first placement, at the same charge to the limits. The
 * start is placed after all when a pair has to be examined. The result is
 * that of a check without the held start.
 *
 * @param props The span, its continuity, the placement and layer readers, the
 *   contact query and the work limits.
 * @returns Sub-frame findings with their bracketing span, and one coverage
 *   row per layer and per unresolved pair.
 */
export function observePlacedSceneCollisionMotion(
  props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  collectEnd: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    collectCollisionParts,
  reuse?: ICollisionMotionReuse,
): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
  return inspectPlacement((inspection) => readPlacedSceneCollisionMotion(inspection, props, collectEnd, reuse));
}

function readPlacedSceneCollisionMotion(
  inspection: IAutoMovieCompilerInspection,
  props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  collectEnd: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    collectCollisionParts,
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
  let placed: ICollisionMotionInstant;
  let placedDirty: boolean = false;
  function place(
    seconds: number,
    readMotion: boolean,
  ): ICollisionMotionInstant | "budget" {
    return spendCollisionWork(budget, "placements", 1)
      ? visit(seconds, readMotion)
      : "budget";
  }
  function visit(seconds: number, readMotion: boolean): ICollisionMotionInstant {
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
  // Without a limit there is no visit to charge, so the search uses its tree.
  const unboundedBudget: boolean = budget.comparisons === null;
  /** The start whose placement the check has not needed yet. */
  let held: IHeldMotionStart | undefined;
  function begin(end: ICollisionMotionInstant): ICollisionMotionInstant | "budget" {
    if (unboundedBudget) return at(from);
    if (reuse?.heldStart !== undefined && admitHeldMotionStart(reuse.heldStart, from, end, budget)) {
      held = reuse.heldStart;
      Object.assign(budget, held.after);
      reuse.onStart?.({ ...held, to });
      return held.instant;
    }
    const before: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits = { ...budget };
    const instant: ICollisionMotionInstant | "budget" = at(from);
    if (instant !== "budget")
      reuse?.onStart?.({
        instant, to, before, after: { ...budget },
        parts: new Map(Array.from(end.layers, ([id, { collected }]) => [id, collected.parts.map((part) => part.id)])),
      });
    return instant;
  }
  /** Place the held start with the work that was left when it was first read. */
  function release({ before }: IHeldMotionStart): void {
    const left: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits = { ...budget };
    Object.assign(budget, before);
    instants.set(from, visit(from, true));
    Object.assign(budget, left);
    held = undefined;
  }
  const limited: Map<string, string> = new Map();
  try {
    const end: ICollisionMotionInstant = (placed = readInstant(
      to,
      endLayers,
      budget,
      props.geometry,
      true,
      collectEnd,
      reuse?.settledEnd,
      undefined,
      reuse?.previousInstant,
    ));
    instants.set(to, end);
    reuse?.onEndInstant?.(end);
    const start: ICollisionMotionInstant | "budget" =
      reuse?.previousInstant !== undefined &&
      reuse.previousInstant.seconds === from
        ? (() => {
            instants.set(from, reuse.previousInstant!);
            return reuse.previousInstant!;
          })()
        : begin(end);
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
      const prunedIndices: Set<number> = new Set();
      const deformingCandidates: {
        readonly index: number;
        readonly a: string;
        readonly b: string;
      }[] = [];

      const iterable: Iterable<readonly [string, string] | "budget"> =
        unboundedBudget
          ? (() => {
              const pairList: readonly (readonly [string, string])[] =
                findMotionCandidatePairs(first, last);
              for (let index: number = 0; index < pairList.length; ++index) {
                const [ca, cb] = pairList[index]!;
                const sA0:
                  | AutoMovieRenderInspectionGeometry.IPartSurface
                  | undefined = first.collected.surfaces.get(ca);
                const sA1:
                  | AutoMovieRenderInspectionGeometry.IPartSurface
                  | undefined = last.collected.surfaces.get(ca);
                const sB0:
                  | AutoMovieRenderInspectionGeometry.IPartSurface
                  | undefined = first.collected.surfaces.get(cb);
                const sB1:
                  | AutoMovieRenderInspectionGeometry.IPartSurface
                  | undefined = last.collected.surfaces.get(cb);
                if (
                  isRigidPairSeparatedOverSpan(
                    sA0,
                    sA1,
                    sB0,
                    sB1,
                    true,
                  )
                ) {
                  prunedIndices.add(index);
                } else if (
                  sA0 !== undefined &&
                  sA1 !== undefined &&
                  sB0 !== undefined &&
                  sB1 !== undefined &&
                  sA0.owns === undefined &&
                  sB0.owns === undefined &&
                  (sA0.rigidSnapshot === undefined ||
                    sB0.rigidSnapshot === undefined)
                ) {
                  deformingCandidates.push({ index, a: ca, b: cb });
                } else {
                  activeMidpointIds ??= new Set();
                  activeMidpointIds.add(ca);
                  activeMidpointIds.add(cb);
                }
              }

              // Capture live deforming/skinned endpoint surfaces at their exact
              // instants before testing Tight-Inclusion CCD over `[from, to]`.
              if (deformingCandidates.length > 0) {
                const needFromRead: boolean = deformingCandidates.some(
                  ({ a, b }): boolean =>
                    first.collected.surfaces.get(a)?.snapshot !== true ||
                    first.collected.surfaces.get(b)?.snapshot !== true,
                );
                if (needFromRead && placed.seconds !== first.seconds)
                  exact(first);
                if (!needFromRead || placed.seconds === first.seconds) {
                  for (const { a, b } of deformingCandidates) {
                    first.collected.surfaces.get(a)?.read();
                    first.collected.surfaces.get(b)?.read();
                  }
                }
                const needToRead: boolean = deformingCandidates.some(
                  ({ a, b }): boolean =>
                    last.collected.surfaces.get(a)?.snapshot !== true ||
                    last.collected.surfaces.get(b)?.snapshot !== true,
                );
                if (needToRead && placed.seconds !== last.seconds) exact(last);
                if (!needToRead || placed.seconds === last.seconds) {
                  for (const { a, b } of deformingCandidates) {
                    last.collected.surfaces.get(a)?.read();
                    last.collected.surfaces.get(b)?.read();
                  }
                }
                for (const { index, a, b } of deformingCandidates) {
                  if (
                    isDeformingPairSeparatedOverSpan(
                      first.collected.surfaces.get(a),
                      last.collected.surfaces.get(a),
                      first.collected.surfaces.get(b),
                      last.collected.surfaces.get(b),
                      0,
                    )
                  ) {
                    prunedIndices.add(index);
                  } else {
                    activeMidpointIds ??= new Set();
                    activeMidpointIds.add(a);
                    activeMidpointIds.add(b);
                  }
                }
              }
              return pairList;
            })()
          : candidates(first, last, budget);

      let candidateIndex: number = 0;
      for (const candidate of iterable) {
        const currentIndex: number = candidateIndex++;
        if (candidate === "budget") {
          limited.set(id, "motion-comparison-limit");
          break;
        }
        if (held !== undefined) release(held);
        const opening: ILayerState = instants.get(from)!.layers.get(id)!;
        const [a, b] = candidate;
        const paths: readonly string[] = [a, b];
        const key: string = JSON.stringify([id, "motion", ...paths]);
        const beginning: IAtOutcome = witnessAt(opening, a, b, budget, exact, inspection);
        if (beginning.kind === "witness") continue;
        const finish: IAtOutcome = witnessAt(last, a, b, budget, exact, inspection);
        if (finish.kind === "witness") continue;
        const outcome: IOutcome =
          beginning.kind === "limit"
            ? beginning
            : finish.kind === "limit"
              ? finish
              : prunedIndices.has(currentIndex)
                ? { kind: "clear" }
                : bisectCollisionMotion(
                    { id, a, b, at, exact, budget, depth: props.limits.depth },
                    from,
                    to,
                    inspection,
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
    if (placedDirty) props.place(to);
    if (props.spent !== undefined)
      for (const kind of OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS) {
        const limit: number | null | undefined = props.limits[kind];
        const left: number | null | undefined = budget[kind];
        if (typeof limit === "number" && typeof left === "number")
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
