import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHead,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanWeaponStrikeTracking } from "../reference-frames/prepareHumanWeaponStrikeTracking";
import { STRAIGHT } from "./STRAIGHT";
import { landing } from "./landing";
import { trackingRefusal } from "./trackingRefusal";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * A head strike (`AutoMovieMotionHumanWeapon.strike` with a head effector): the
 * head point carried onto its goal by the trunk's hinge about the hips
 * (`AutoMovieMotionHumanTrunk.lean`'s `within`), with the neck and head flexed
 * first when the goal lies nearer the hip axis than the point, full from
 * `time`, released by `end`; `contact`, `passed` or `shown` at `time`. A stop and a graze are refused:
 * a head offers no limb capsules, and a graze needs an effector width.
 */
export function headed<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWeapon.IStrike<Instant>,
  effector: IAutoMovieMotionHumanEffectorHead,
  start: number,
  time: number,
  end: number,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome = props.outcome;
  if (outcome.type === "stop" || outcome.type === "graze")
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "outcome",
      value: outcome.type,
      feasible: { kind: "alternatives", values: ["land", "miss", "feint", "extend"] },
      reason: `a head strike cannot ${outcome.type}: the head offers no limb capsules to the contact resolution and no width to glance by`,
      fix: "use land, whose contact is authored, for a head butt",
    }]);
  if (outcome.type === "feint" && (outcome.share <= 0 || outcome.share >= 1))
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "outcome.share",
      value: outcome.share,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: "a feint shows part of a delivery, neither none nor all of it",
      fix: "show part of the delivery, such as 0.4",
    }]);
  if (outcome.type === "miss" && outcome.clearance <= 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "outcome.clearance",
      value: outcome.clearance,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m", open: "minimum" },
      reason: "a miss passes clear of its target by a positive gap",
      fix: "state the gap in metres, such as 0.15 across a face",
    }]);
  const tracking: ReturnType<typeof prepareHumanWeaponStrikeTracking> =
    prepareHumanWeaponStrikeTracking(
      context,
      props.target,
      props.tracking,
      start,
      time,
    );
  if (tracking?.corrections.length) return trackingRefusal("head strike", context.offset + start);
  const target: IAutoMovieMotionFrameTarget = tracking?.target ?? props.target;
  const through: IAutoMovieVector3 = props.through ?? STRAIGHT;
  const aim: IAutoMovieMotionHumanWeapon.IAim = props.aim ?? { x: 0, z: 0 };
  // The head's travel to the target, the distance its feint shares.
  const travel: number = AutoMovieEngineVector3.distance(
    prepareHumanFrame(context, { type: "link", link: "head" })().at(start)
      .position,
    prepareHumanFrame(context, target)().at(time).position,
  );
  const place: IAutoMovieVector3 = landing(
    outcome,
    through,
    travel,
    0,
    { x: aim.x, y: 0, z: aim.z },
    0,
  );
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector,
    target: {
      type: "offset",
      of: target,
      transform: { position: place, rotation: IDENTITY },
    },
    track: "live",
  };
  const name: string =
    outcome.type === "miss"
      ? "passed"
      : outcome.type === "extend"
        ? "extended"
        : outcome.type === "feint"
          ? "shown"
          : "contact";
  const leaned: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> =
    readHumanValidation(context, (): IAutoMovieMotionHumanPreparedPart => AutoMovieMotionHumanTrunk.lean(context, {
      phases: props.phases,
      start: props.start,
      end: props.end,
      rise: time - start,
      fall: end - time,
      within: [goal],
    }), time);
  if (!leaned.success) return leaned;
  const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    leaned.value,
    prepareHumanPart({
      events: [{ name, time }],
      ...(tracking === undefined ? {} : { variations: tracking.variations }),
    }),
  ]);
  return { ...leaned, value };
}
