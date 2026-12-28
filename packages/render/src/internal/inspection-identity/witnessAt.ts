import { AutoMovieGeometrySingleRounding } from "@automovie/geometry";
import type {
  IAutoMovieCompilerInspection,
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { COLLISION_BOUND_BUDGET_REASON } from "../collision-inspection/COLLISION_BOUND_BUDGET_REASON";
import { COLLISION_TOLERANCE } from "../collision-inspection/COLLISION_TOLERANCE";
import type { CollisionHitResolution } from "../collision-inspection/CollisionHitResolution";
import { collisionPairKey } from "../collision-inspection/collisionPairKey";
import { readCollisionAllowance } from "../collision-inspection/readCollisionAllowance";
import { resolveCollisionHit } from "../collision-inspection/resolveCollisionHit";
import { spendCollisionWork } from "../collision-inspection/spendCollisionWork";
import type { IAtOutcome } from "./IAtOutcome";
import type { ILayerState } from "./ILayerState";
import { snapshot } from "./snapshot";

/** Resolve the saved broad pair, replaying only when it needs a drawn surface. */
export function witnessAt(
  state: ILayerState,
  a: string,
  b: string,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
  exact: (state: ILayerState) => ILayerState | "budget" | undefined,
  inspection: IAutoMovieCompilerInspection,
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
  if (state.settledOutcomes !== undefined) {
    return state.settledOutcomes.get(collisionPairKey(a, b)) ??
      { kind: "clear" };
  }
  if (
    first.geometry?.kind === "envelope" &&
    second.geometry?.kind === "envelope" &&
    (first.group === undefined ||
      second.group === undefined ||
      first.group.id !== second.group.id ||
      first.group.kind !== second.group.kind)
  ) {
    const ab: IAutoMovieSubjectBox = first.geometry.bounds;
    const bb: IAutoMovieSubjectBox = second.geometry.bounds;
    if (
      ab.min.x <= ab.max.x &&
      ab.min.y <= ab.max.y &&
      ab.min.z <= ab.max.z &&
      bb.min.x <= bb.max.x &&
      bb.min.y <= bb.max.y &&
      bb.min.z <= bb.max.z
    ) {
      const pad: number =
        AutoMovieGeometrySingleRounding.reach(
          ab.min.x, ab.min.y, ab.min.z, ab.max.x, ab.max.y, ab.max.z,
        ) +
        AutoMovieGeometrySingleRounding.reach(
          bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z,
        );
      if (
        ab.max.x + pad < bb.min.x ||
        bb.max.x + pad < ab.min.x ||
        ab.max.y + pad < bb.min.y ||
        bb.max.y + pad < ab.min.y ||
        ab.max.z + pad < bb.min.z ||
        bb.max.z + pad < ab.min.z
      ) {
        return spendCollisionWork(budget, "comparisons", 1)
          ? { kind: "clear" }
          : { kind: "limit", reason: "motion-comparison-limit" };
      }
    }
  }
  const pair: string = collisionPairKey(a, b);
  const result: IAutoMovieSceneCollision.IResult =
    inspection.scene({
      parts: [first, second],
      seconds: state.localSeconds,
      allowances: state.allowances.get(pair),
      tolerance: COLLISION_TOLERANCE,
      maxComparisons: Math.min(budget.comparisons ?? 16, 16),
    });
  spendCollisionWork(
    budget,
    "comparisons",
    Object.values(result.compared).reduce(
      (x: number, y: number): number => x + y,
      0,
    ),
  );
  let live: ILayerState = state;
  for (const hit of result.findings) {
    // A drawn surface is read at the state's instant: from its snapshot when
    // both parts' surfaces were taken at collection, else from the scene
    // placed there again.
    if (
      live === state &&
      (hit.status === "proxy" ||
        (hit.status === "candidate" && hit.basis !== "displayed")) &&
      !(snapshot(state, a) && snapshot(state, b))
    ) {
      const replay: ILayerState | "budget" | undefined = exact(state);
      if (replay === "budget")
        return { kind: "limit", reason: "motion-placement-limit" };
      if (replay === undefined)
        return { kind: "limit", reason: "motion-layer-unavailable" };
      if (!replay.parts.has(a) || !replay.parts.has(b))
        return { kind: "limit", reason: "motion-part-unavailable" };
      // The hit names its parts by ID, and a seek may replace a mesh or a layer root. So it is
      // resolved on the replayed graph. The instant is the same, so the hit is as well.
      live = replay;
    }
    const outcome: CollisionHitResolution = resolveCollisionHit({
      hit,
      surfaces: live.collected.surfaces,
      allowances: live.allowances.get(pair) ?? [],
      seconds: live.localSeconds,
      give: readCollisionAllowance(live.collected, a, b),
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
