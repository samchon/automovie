import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { findCollisionWitness } from "./findCollisionWitness";

/*
 * Resolve one candidate pair of the Engine layer search into evidence.
 *
 * A permitted pair stays permitted. Exact shapes touching within the native
 * query's precision are clear. Two parts of one jointed body that meet within
 * its give rest in contact: an exact pair no deeper than the give is clear, and
 * a drawn-surface search finds a witness only beyond it. A confirmed exact pair
 * otherwise keeps its measured witness. Any other pair is decided by a
 * drawn-surface witness, a complete search proving clearance, an exhausted
 * budget or an incomplete search.
 * Parameter props: The hit, the frame's parts and surfaces, the solid memo, the
 * named windows, the pair's give and the shared budget.
 * Returns: The resolution of the pair.
 */
export function resolveCollisionHit(
  props: resolveCollisionHit.IProps,
): resolveCollisionHit.IResolution {
  const { hit } = props;
  if (hit.status === "permitted") return { success: true, type: "permitted" };
  if (hit.status === "candidate" && hit.basis === "displayed")
    return { success: true, type: "clear" };
  if (hit.status === "confirmed")
    return hit.separation !== null && -hit.separation <= props.give
      ? { success: true, type: "clear" }
      : {
          success: true,
          type: "witness",
          point: hit.point!,
          separation: hit.separation!,
        };
  const named: findCollisionWitness.IProps["allowance"] = allowanceLaw(
    props.allowances,
    props.seconds,
    hit,
  );
  return findCollisionWitness({
    pair: hit,
    surfaces: props.surfaces,
    solidOf: props.solidOf,
    allowance:
      props.give > 0
        ? (
            mover: string,
            moverJoint: string | undefined,
            holderJoint: string | undefined,
          ): number =>
            Math.max(named(mover, moverJoint, holderJoint), props.give)
        : named,
    budget: props.budget,
  });
}

/*
 * Inputs and resolutions of one candidate pair.
 */
export namespace resolveCollisionHit {
  /*
   * One hit and the frame state that decides it.
   */
  export interface IProps {
    /*
     * The Engine search's observation of the pair.
     */
    readonly hit: IAutoMovieSceneCollision.IFinding;
    /*
     * Lazy drawn surfaces by part.
     */
    readonly surfaces: AutoMovieRenderInspectionGeometry.IResult["surfaces"];
    /*
     * Memoized solid of a part.
     */
    readonly solidOf: findCollisionWitness.IProps["solidOf"];
    /*
     * The layer's named windows.
     */
    readonly allowances: readonly IAutoMovieSceneCollision.IAllowance[];
    /*
     * Layer-local seconds of the placement.
     */
    readonly seconds: number;
    /*
     * How far, metres, the pair may pass into each other and rest in contact:
     * the give of the jointed body owning both parts
     * (`collectCollisionParts.give`), zero for any other pair.
     */
    readonly give: number;
    /*
     * Comparisons and triangle visits the observation may still spend.
     */
    readonly budget: findCollisionWitness.IProps["budget"];
  }

  /*
   * A permitted pair, or the witness search's outcome.
   */
  export type IResolution = IPermitted | findCollisionWitness.IOutcome;

  export interface IPermitted {
    readonly success: true;
    readonly type: "permitted";
  }
}

/*
 * The allowed depth of a witness on one part's surface: the tightest named
 * window active now for the pair whose scope admits the joint labelling the
 * witness on each side, or zero when none does. An unlabelled side meets only
 * windows that leave it unscoped.
 */
function allowanceLaw(
  allowances: readonly IAutoMovieSceneCollision.IAllowance[],
  seconds: number,
  pair: Pick<IAutoMovieSceneCollision.IFinding, "first" | "second">,
): findCollisionWitness.IProps["allowance"] {
  const active: IAutoMovieSceneCollision.IAllowance[] = allowances.filter(
    (entry: IAutoMovieSceneCollision.IAllowance): boolean =>
      seconds >= entry.startSeconds &&
      seconds < entry.endSeconds &&
      ((entry.first === pair.first && entry.second === pair.second) ||
        (entry.first === pair.second && entry.second === pair.first)),
  );
  function admits(
    scope: readonly string[] | undefined,
    joint: string | undefined,
  ): boolean {
    return (
      scope === undefined || (joint !== undefined && scope.includes(joint))
    );
  }
  return (
    mover: string,
    moverJoint: string | undefined,
    holderJoint: string | undefined,
  ): number => {
    let limit: number | null = null;
    for (const entry of active) {
      const moverScope: readonly string[] | undefined =
        entry.first === mover ? entry.firstJoints : entry.secondJoints;
      const holderScope: readonly string[] | undefined =
        entry.first === mover ? entry.secondJoints : entry.firstJoints;
      if (!admits(moverScope, moverJoint) || !admits(holderScope, holderJoint))
        continue;
      limit =
        limit === null
          ? entry.maxPenetration
          : Math.min(limit, entry.maxPenetration);
    }
    return limit ?? 0;
  };
}
