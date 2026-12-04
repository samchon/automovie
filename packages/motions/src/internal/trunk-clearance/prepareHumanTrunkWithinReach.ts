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
} from "@automovie/interface";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import { prepareReadHumanStance } from "../../authoring/internal/prepareReadHumanStance";
import { prepareHumanTrunkPoseHingeRanges } from "../trunk-pose/prepareHumanTrunkPoseHingeRanges";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import { influenceKeyTimes } from "../../authoring/internal/influenceKeyTimes";
import { prepareHumanTrunkPoseLean } from "../trunk-pose/prepareHumanTrunkPoseLean";
import type { IHumanTrunkPoseWrist } from "../trunk-pose/IHumanTrunkPoseWrist";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../prepared-tracks/prepareHumanChange";
import { isHumanTrunkHingeEffector } from "./isHumanTrunkHingeEffector";
import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";
import { readHumanHeadTargetTolerance } from "../head-placement/readHumanHeadTargetTolerance";
import { readHumanTrunkWithinArmReach } from "./readHumanTrunkWithinArmReach";
import type { IHumanTrunkWithinHinge } from "./IHumanTrunkWithinHinge";
import { prepareHumanTrunkWithinHinge } from "./prepareHumanTrunkWithinHinge";
import { HUMAN_TRUNK_BACK_HINGE } from "./HUMAN_TRUNK_BACK_HINGE";
import { prepareHumanTrunkHeldLeanAmount } from "./prepareHumanTrunkHeldLeanAmount";
import { readHumanTrunkLeanKey } from "./readHumanTrunkLeanKey";
import type { IHumanTrunkWithinHingeKey } from "./IHumanTrunkWithinHingeKey";
import { clampClosestTrunkHinge } from "./clampClosestTrunkHinge";
import { rightHumanHeadPlacement } from "../head-placement/rightHumanHeadPlacement";

/**
 * Leans the trunk by the least forward hinge about the hip joints that keeps
 * every goal of an act within reach: the lean
 * `AutoMovieMotionHumanAuthoring.act` adds once over every part's `leans`.
 *
 * A law rarely calls it: `act` calls it with the goals every part listed. To
 * ask for such a lean, give the goals to `lean`'s `within`, or let the
 * reaching part list them. For a stated angle use `lean` with `toward`.
 *
 * A hand goal's hinge at a second of its hold is the least that brings its
 * hand within its margin of the arm's reach (`IAutoMovieMotionGoal.margin`: a
 * share of the arm's length, or the reach at the elbow's least flexion; the
 * defaults' `reach.margin` when absent). A head goal's (a peek past a wall's
 * end) is the least that carries the head point to the goal within its
 * position tolerance (the defaults' `contact.point` when absent): the point
 * moves on a circle about the hip axis and the neck is not used, since a head
 * contact led by the neck is `head`'s. Both are closed forms on the posture
 * so far at that second, so the lean follows the goal and straightens as it
 * comes nearer. Before `time` the goal's hinge is the one at `time`, and after
 * `readEnd` (`holdEnd` when absent) the one at `readEnd`: a hold whose base and goal
 * are fixed keeps its pose, so a goal read at `time` alone holds one lean. The
 * hinge at a key is the least angle in the intersection of all fully held
 * goals' ranges. Goals ramping in or out can increase that angle within the
 * shared range. Each goal's minimum-jerk weight goes from 0 at `start` to 1 at
 * `time`, holds until `holdEnd`, then falls to 0 at `end`. The hip joints
 * stay where they are, so the legs keep their goals.
 *
 * The shared range is prepared at each boundary and tracking key. The
 * goal that empties the range identifies its own refusal axis.
 *
 * The part is one `aim`-stage modifier on the root and the trunk, named
 * `trunk.within`, and lists no `leans` of its own; it reports the default
 * `reach.margin` when a hand goal states no margin and `contact.point` when a
 * head goal states no tolerance, and names no events. A part with no goals
 * has no modifier.
 *
 * @param context The occurrence's context.
 * @param props The goals, each over its window, in part order.
 * @returns The part.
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
  const hinges: readonly IHumanTrunkWithinHinge[] = wrists.map((goal: IHumanTrunkWithinWristGoal): IHumanTrunkWithinHinge =>
    prepareHumanTrunkWithinHinge(context, goal),
  );
  const shared: ReturnType<typeof prepareHumanTrunkPoseHingeRanges> =
    prepareHumanTrunkPoseHingeRanges(
      context.body,
      hinges.map((hinge: IHumanTrunkWithinHinge): AutoMovieHumanSide | null => hinge.arm),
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
  const headLimits: IAutoMovieMotionHumanLimits["joints"] | undefined =
    surfaceGoals.length === 0
      ? undefined
      : AutoMovieMotionHumanLimits.of(context).joints;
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
  const fitted: readonly IHumanTrunkWithinHingeKey[] = keys.map(
    (key: IInfluenceKeyTime): IHumanTrunkWithinHingeKey => {
      const beneath: IAutoMovieMotionHumanPosture = before(key.time);
      const held: readonly (IHumanTrunkPoseWrist | undefined)[] = hinges.map(
        ({ lean, wrist }: IHumanTrunkWithinHinge): IHumanTrunkPoseWrist | undefined =>
          key.time >= lean.time && key.time <= (lean.holdEnd ?? lean.end)
            ? wrist(beneath, Math.min(key.time, readHumanTrunkLeanKey(lean)))
            : undefined,
      );
      const [low, high] = shared(beneath)(held).reduce((nearest, next) =>
        Math.abs(clampClosestTrunkHinge(next)) < Math.abs(clampClosestTrunkHinge(nearest))
          ? next
          : nearest,
      );
      return { key, beneath, held, low, high };
    },
  );
  const anchors: ReadonlyMap<number, number> = new Map(
    fitted.map(({ key, low, high }: IHumanTrunkWithinHingeKey): [number, number] => [
      key.time,
      clampClosestTrunkHinge([low, high]),
    ]),
  );
  const changes: readonly IHumanChangeKey[] = fitted.map(
    ({ key, beneath, held, low, high }: IHumanTrunkWithinHingeKey): IHumanChangeKey => {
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
        accepted === 0 ? beneath : leaning(beneath, accepted);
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
