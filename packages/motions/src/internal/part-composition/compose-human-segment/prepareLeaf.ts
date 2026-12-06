import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { humanCarriedGoal } from "../../assisted-transitions/humanCarriedGoal";
import { SIDES } from "../../reference-frames/SIDES";
import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";
import { ARM } from "./ARM";
import type { Build } from "./Build";
import type { Evaluate } from "./Evaluate";
import type { IBuilt } from "./IBuilt";
import type { IDisplay } from "./IDisplay";
import type { IDisplayOverlay } from "./IDisplayOverlay";
import type { IOverlayPath } from "./IOverlayPath";
import { continued } from "./continued";
import { joinedMotion } from "./joinedMotion";
import { placedAt } from "./placedAt";
import { prepareEvaluation } from "./prepareEvaluation";
import { writeOverlays } from "./writeOverlays";
import { written } from "./written";

/**
 * The pose under every overlay: the motion with the overlays used written over
 * it, and the hands none of them drives on what they carry. Both arms are
 * placed beside a later stage's fit.
 *
 * The goals of a carrying hand are its pose in a moving link's frame, as MoveIt
 * states a pose constraint in a robot link's frame (moveit/moveit@fdb79acafb24,
 * BSD-3-Clause, moveit_core/kinematic_constraints/src/kinematic_constraint.cpp).
 */
export function prepareLeaf(
  props: IDisplay,
  used: readonly IDisplayOverlay[],
): Build {
  const {
    source,
    body,
    base,
    layers,
    end,
    single,
    admitCarry,
    posed,
    beneath,
  }: IDisplay = props;
  let evaluate: Evaluate = props.evaluate;
  const free: Record<AutoMovieHumanSide, boolean> = { left: true, right: true };
  if (used.length !== 0) {
    const parts: IAutoMovieMotionHumanPreparedPart[] = [base];
    for (const { part, drives } of used) {
      parts.push(part);
      free.left &&= !drives.left;
      free.right &&= !drives.right;
    }
    for (const layer of layers) parts.push(layer);
    evaluate = prepareEvaluation(
      source,
      body,
      joinedMotion(parts, end),
      beneath,
    );
  }
  return (
    t: number,
    carried: readonly IAutoMovieMotionHumanSegment.IHeld[],
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    _entering: number | undefined,
    anchors: IAutoMovieMotionHumanComposed.IAnchors | undefined,
    path?: IOverlayPath,
  ): IBuilt => {
    const evaluated: ReturnType<Evaluate> = evaluate(t, undefined, near);
    const laid: IAutoMovieMotionHumanPosture = writeOverlays(
      path,
      t,
      evaluated.posture,
    );
    const own: readonly IAutoMovieMotionHumanSegment.IHeld[] = carried.filter(
      ({ side }: IAutoMovieMotionHumanSegment.IHeld): boolean => free[side],
    );
    let posture: IAutoMovieMotionHumanPosture = {
      ...laid,
      // A carrying hand keeps the grasp it took hold with.
      joints: Object.assign(
        { ...laid.joints },
        ...own.map(
          ({
            fingers,
            carry,
          }: IAutoMovieMotionHumanSegment.IHeld): IAutoMovieMotionHumanPosture["joints"] => ({
            ...fingers,
            ...carry?.digits,
          }),
        ),
      ),
    };
    const seeds: Partial<
      Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>
    > = {};
    for (const { side, carry } of own) {
      if (carry === undefined) continue;
      const limb: AutoMovieHumanLimb = ARM[side];
      const fitted: IAutoMovieSeededChainFit = single[limb](
        posed(posture),
        humanCarriedGoal(carry),
        SIDES,
        undefined,
        near === undefined
          ? anchors?.carried[limb]
          : near.placed === limb
            ? placedAt(near.fits.carried, limb)
            : continued(near.fits.carried, near.tolerance)[limb],
      );
      seeds[limb] = fitted.seed;
      admitCarry(side, carry, fitted.pose);
      posture = written(posture, fitted.pose);
    }
    return {
      posture,
      closed: evaluated.closed,
      contacts: {},
      fits: {
        leaf: evaluated.closed.reduce<
          (IAutoMovieMotionHumanComposed.Seeds | undefined)[]
        >(
          (
            list: (IAutoMovieMotionHumanComposed.Seeds | undefined)[],
            closed: IPreparedPostureClosed,
          ): (IAutoMovieMotionHumanComposed.Seeds | undefined)[] =>
            Object.assign([...list], { [closed.slot]: closed.seeds }),
          [],
        ),
        carried: seeds,
      },
    };
  };
}
