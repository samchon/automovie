import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareReadHumanStance } from "../foot-support/prepareReadHumanStance";
import { readHumanHeadTargetTolerance } from "../head-placement/readHumanHeadTargetTolerance";
import { rightHumanHeadPlacement } from "../head-placement/rightHumanHeadPlacement";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import type { IInfluenceKeyTime } from "../trunk-authoring/IInfluenceKeyTime";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import type { IHumanTrunkPoseWrist } from "../trunk-pose/IHumanTrunkPoseWrist";
import { prepareHumanTrunkPoseHingeRanges } from "../trunk-pose/prepareHumanTrunkPoseHingeRanges";
import { prepareHumanTrunkPoseLean } from "../trunk-pose/prepareHumanTrunkPoseLean";
import { HUMAN_TRUNK_BACK_HINGE } from "./HUMAN_TRUNK_BACK_HINGE";
import type { IHumanTrunkWithinHinge } from "./IHumanTrunkWithinHinge";
import type { IHumanTrunkWithinHingeKey } from "./IHumanTrunkWithinHingeKey";
import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";
import { clampClosestTrunkHinge } from "./clampClosestTrunkHinge";
import { isHumanTrunkHingeEffector } from "./isHumanTrunkHingeEffector";
import { prepareHumanTrunkHeldLeanAmount } from "./prepareHumanTrunkHeldLeanAmount";
import { prepareHumanTrunkWithinHinge } from "./prepareHumanTrunkWithinHinge";
import { prepareHumanTrunkWithinTuck } from "./prepareHumanTrunkWithinTuck";
import { readHumanTrunkLeanKey } from "./readHumanTrunkLeanKey";
import { readHumanTrunkWithinArmReach } from "./readHumanTrunkWithinArmReach";

/**
 * Leans the trunk by the least forward hinge about the hip joints that keeps
 * every goal of an act within reach: the lean
 * `AutoMovieMotionHumanAuthoring.act` adds once over every part's `leans`.
 * While a head goal is held and lies nearer the hip axis than its head point,
 * by more than the goal's tolerance, the neck and then the head flex first by
 * the least angles that bring the point's circle about that axis within that
 * tolerance of it (`prepareHumanTrunkWithinTuck`), and the hinge turns the
 * tucked posture. A goal the circle already passes within its tolerance, such
 * as a peek's, leaves the neck and head to the posture beneath.
 *
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on
 *   `leans[i].goal.effector` for an effector other than a hand, a head point
 *   or a held prop (fix: name one of these goals, or state the lean with
 *   `toward` and `angle`); `reach` on `leans[i].goal.target` when no hinge
 *   within the hips' remaining flexion (and the hinges the earlier goals
 *   admit) reaches the goal, with `value` 0 and `feasible` the range up to
 *   the largest offset, metres along the goal's `approach` (the line from the
 *   carried shoulder or head point toward the goal when absent), at which the
 *   goal would be reached at that second: negative when it must come nearer
 *   (fix: move the goal by that offset, or step or kneel closer first).
 */
export function prepareHumanTrunkWithinReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.IWithin,
): IAutoMovieMotionHumanPreparedPart {
  if (props.leans.length === 0) return prepareHumanPart({});
  props.leans.forEach(
    (lean: IAutoMovieMotionHumanTrunk.IWithinLean, i: number): void => {
      const type: IAutoMovieMotionHumanEffector["type"] =
        lean.goal.effector.type;
      if (type !== "hand" && type !== "held" && !isHumanTrunkHingeEffector(type))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `leans[${i}].goal.effector`,
          value: type,
          feasible: {
            kind: "alternatives",
            values: ["hand", "head", "held", "back", "chest"],
          },
          reason: `a hinge cannot carry the ${type} effector onto a goal`,
          fix: "name a hand, held prop, head, chest or back",
        });
    },
  );
  const influence: IAutoMovieMotionInfluence = {
    start: Math.min(
      ...props.leans.map(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): number => lean.start,
      ),
    ),
    end: Math.max(
      ...props.leans.map(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): number => lean.end,
      ),
    ),
    // Each goal's own weight ramps its hinge, so the whole stays at one
    // and the output equals the posture before it at both ends.
    rise: 0,
    fall: 0,
    peak: 1,
  };
  // Each goal's reach is fixed with the plan: a hand's own margin, or the
  // defaults' least elbow flexion when it gives none; a head point's
  // tolerance, its own or the defaults' contact point.
  const least: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.leans.some(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean =>
        !isHumanTrunkHingeEffector(lean.goal.effector.type) && lean.goal.margin === undefined,
    )
      ? AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" })
      : undefined;
  const contact: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.leans.some(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean =>
        isHumanTrunkHingeEffector(lean.goal.effector.type) &&
        lean.goal.tolerance?.position === undefined,
    )
      ? AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" })
      : undefined;
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [
    ...(least === undefined ? [] : [least.use]),
    ...(contact === undefined ? [] : [contact.use]),
  ];
  const wrists: readonly IHumanTrunkWithinWristGoal[] = props.leans.map(
    (lean: IAutoMovieMotionHumanTrunk.IWithinLean): IHumanTrunkWithinWristGoal => {
      const effector: IAutoMovieMotionHumanEffector = lean.goal.effector;
      const reach: number =
        isHumanTrunkHingeEffector(effector.type)
          ? readHumanHeadTargetTolerance(lean.goal, contact?.value ?? 0)
          : readHumanTrunkWithinArmReach(
              context,
              lean.goal.margin ?? { type: "bend", least: least?.value ?? 0 },
            );
      if (effector.type !== "held") return { lean, reach };
      const side: AutoMovieHumanSide =
        lean.side ??
        (context.entry.holds.left === effector.prop ? "left" : "right");
      return {
        lean,
        reach,
        held: {
          side,
          read: prepareHumanReachTrajectoryArm(context, {
            side,
            goal: { ...lean.goal, delay: 0 },
            shape: "relaxed",
            opening: lean.time,
            contact: lean.time,
            back: 0,
            uses,
            variations: [],
          }),
        },
      };
    },
  );
  const before: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const hinges: readonly IHumanTrunkWithinHinge[] = wrists.map(
    (goal: IHumanTrunkWithinWristGoal): IHumanTrunkWithinHinge =>
      prepareHumanTrunkWithinHinge(context, goal),
  );
  const shared: ReturnType<typeof prepareHumanTrunkPoseHingeRanges> =
    prepareHumanTrunkPoseHingeRanges(
      context.body,
      hinges.map(
        (hinge: IHumanTrunkWithinHinge): AutoMovieHumanSide | null => hinge.arm,
      ),
      context.subject,
      (i: number): string => `leans[${i}].goal.target`,
      props.leans.some((lean): boolean => lean.goal.effector.type === "back")
        ? HUMAN_TRUNK_BACK_HINGE
        : 0,
    );
  const weights: readonly ((t: number) => number)[] = props.leans.map(
    prepareHumanTrunkHeldLeanAmount,
  );
  const surfaceGoals: readonly number[] = props.leans.flatMap(
    (lean: IAutoMovieMotionHumanTrunk.IWithinLean, index: number): number[] =>
      lean.goal.effector.type === "back" || lean.goal.effector.type === "chest"
        ? [index]
        : [],
  );
  const headGoals: readonly number[] = props.leans.flatMap(
    (lean: IAutoMovieMotionHumanTrunk.IWithinLean, index: number): number[] =>
      lean.goal.effector.type === "head" ? [index] : [],
  );
  const headLimits: IAutoMovieMotionHumanLimits["joints"] | undefined =
    surfaceGoals.length === 0 && headGoals.length === 0
      ? undefined
      : AutoMovieMotionHumanLimits.of(context).joints;
  const tuck: ReturnType<typeof prepareHumanTrunkWithinTuck> | undefined =
    headGoals.length === 0
      ? undefined
      : prepareHumanTrunkWithinTuck(context.body, headLimits!);
  // Every goal is read at its own keys, and between them where it moves; the
  // lean holds the hinge read at `time` while it rises and the one at
  // `readEnd` after it.
  const keys: readonly IInfluenceKeyTime[] = props.leans
    .flatMap((lean: IAutoMovieMotionHumanTrunk.IWithinLean): IInfluenceKeyTime[] =>
      influenceKeyTimes(
        {
          start: lean.start,
          end: lean.end,
          rise: lean.time - lean.start,
          fall: lean.end - readHumanTrunkLeanKey(lean),
          peak: 1,
        },
        readHumanTrunkLeanKey(lean) > lean.time,
      ).filter((key: IInfluenceKeyTime): boolean =>
        key.type === "pass" && key.time > lean.time && key.time < readHumanTrunkLeanKey(lean),
      ).concat(
        [lean.start, lean.time, readHumanTrunkLeanKey(lean), lean.holdEnd ?? lean.end, lean.end].map(
          (time: number): IInfluenceKeyTime => ({ type: "stop", time }),
        ),
      ),
    )
    .sort(
      (a: IInfluenceKeyTime, b: IInfluenceKeyTime): number =>
        a.time - b.time || Number(b.type === "stop") - Number(a.type === "stop"),
    )
    .filter(
      (
        key: IInfluenceKeyTime,
        i: number,
        all: readonly IInfluenceKeyTime[],
      ): boolean => i === 0 || key.time > all[i - 1]!.time,
    );
  const leaning: ReturnType<typeof prepareHumanTrunkPoseLean> =
    prepareHumanTrunkPoseLean(context.body);
  const holds = (lean: IAutoMovieMotionHumanTrunk.IWithinLean, time: number): boolean =>
    time >= lean.time && time <= (lean.holdEnd ?? lean.end);
  const fitted: readonly IHumanTrunkWithinHingeKey[] = keys.map(
    (key: IInfluenceKeyTime): IHumanTrunkWithinHingeKey => {
      const beneath: IAutoMovieMotionHumanPosture = before(key.time);
      // A held head goal nearer the hip axis than its point, by more than
      // its tolerance, tucks the neck and head first, since no hinge brings
      // the point nearer that axis.
      const carried: IAutoMovieMotionHumanPosture = headGoals.reduce(
        (posture: IAutoMovieMotionHumanPosture, i: number): IAutoMovieMotionHumanPosture => {
          const { lean, wrist }: IHumanTrunkWithinHinge = hinges[i]!;
          if (!holds(lean, key.time)) return posture;
          const second: number = Math.min(key.time, readHumanTrunkLeanKey(lean));
          const read: IHumanTrunkPoseWrist = wrist(posture, second);
          return tuck!(
            posture,
            (tucked: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
              wrist(tucked, second).from!,
            read.point,
            read.reach ?? 0,
          );
        },
        beneath,
      );
      const held: readonly (IHumanTrunkPoseWrist | undefined)[] = hinges.map(
        ({ lean, wrist }: IHumanTrunkWithinHinge): IHumanTrunkPoseWrist | undefined =>
          holds(lean, key.time)
            ? wrist(carried, Math.min(key.time, readHumanTrunkLeanKey(lean)))
            : undefined,
      );
      const [low, high] = shared(carried)(held).reduce((nearest, next) =>
        Math.abs(clampClosestTrunkHinge(next)) < Math.abs(clampClosestTrunkHinge(nearest))
          ? next
          : nearest,
      );
      return { key, beneath, carried, held, low, high };
    },
  );
  const anchors: ReadonlyMap<number, number> = new Map(
    fitted.map(
      ({ key, low, high }: IHumanTrunkWithinHingeKey): [number, number] => [
        key.time,
        clampClosestTrunkHinge([low, high]),
      ],
    ),
  );
  const changes: readonly IHumanChangeKey[] = fitted.map(
    ({ key, beneath, carried, held, low, high }: IHumanTrunkWithinHingeKey): IHumanChangeKey => {
      let pitch: number = clampClosestTrunkHinge([low, high]);
      for (const [i, lean] of props.leans.entries()) {
        if (held[i] !== undefined) continue;
        const weight: number = weights[i]!(key.time);
        if (weight === 0) continue;
        const anchor: number =
          key.time < lean.time ? lean.time : (lean.holdEnd ?? lean.end);
        const approach: number = weight * anchors.get(anchor)!;
        if (Math.abs(approach) > Math.abs(pitch)) pitch = approach;
      }
      const accepted: number = Math.min(high, Math.max(low, pitch));
      const changed: IAutoMovieMotionHumanPosture =
        accepted === 0 ? carried : leaning(carried, accepted);
      return {
        ...key,
        beneath,
        changed:
          headLimits !== undefined && accepted !== 0 &&
          surfaceGoals.some((i: number): boolean =>
            held[i] !== undefined || weights[i]!(key.time) > 0,
          )
            ? rightHumanHeadPlacement(changed, -accepted, headLimits)
            : changed,
      };
    },
  );
  // A neutral hinge leaves the base in charge of its leg tracks and plants.
  if (
    changes.every(
      ({ beneath, changed }: IHumanChangeKey): boolean => changed === beneath,
    )
  )
    return prepareHumanPart({ defaults: uses });
  return prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      changes,
      influence.start,
      influence.end,
    ),
    defaults: uses,
  });
}
