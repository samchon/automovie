import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanLimbPair } from "./HumanLimbPair";
import { applyHumanLimbFit } from "./applyHumanLimbFit";
import { fitHumanLimbContact } from "./fitHumanLimbContact";
import { orderHumanLimbs } from "./orderHumanLimbs";
import { preparePoseBones } from "./preparePoseBones";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import type { IHumanPostureRoute } from "./IHumanPostureRoute";
import { prepareHumanLimbGoalWorld } from "./humanLimbGoalWorld";
import { prepareHumanLimbAt } from "./prepareHumanLimbAt";
import { humanLimbChain } from "./humanLimbChain";
import { admitHumanLimbPose } from "./HumanLimbView";

/*
 * Fit one person's already placed pose in attachment order, with independent
 * arms handled by the same coupled pair solver. The FK reader is prepared once
 * before the loop when a goal without a planned seed needs it; an explicit
 * parent may lend its reader within the same person evaluation. Reader
 * snapshots never enter returned poses, seeds or values. Every limb fit is
 * solved directly (`applyHumanLimbFit`); a route differs only in whether the
 * pose is the assembly's own, whose admission is known, in the limb fit's
 * solver policy and in the paired arms' assessment (`IHumanPostureRoute`).
 * Parameter body: The performer's body.
 * Parameter route: How the limbs are solved; the ordinary refit of any pose
 * when absent.
 * Returns: The reader of the pose, seeds and values, untouched records the
 * input's, from the pose to fit, the goals, world goals already turned, each
 * limb's nearby fit to continue, and the pair's assessment and incumbents.
 */
export function prepareRefitHumanPosture(
  body: IAutoMovieMotionHumanBody,
  route: Pick<IHumanPostureRoute, "assembled" | "policy"> = {},
): (
  pose: IAutoMoviePose,
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  near: IAutoMovieMotionHumanResolveHumanPosture.INear,
  live?: Pick<IHumanPostureRoute, "assess" | "incumbents">,
) => IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  const assembled: boolean = route.assembled ?? false;
  const policy: NonNullable<IHumanPostureRoute["policy"]> =
    route.policy ?? "ordinary";
  const planned: Record<AutoMovieHumanLimb, SeededAt> = {
    leftArm: prepareSeededAt(body, "leftArm"),
    rightArm: prepareSeededAt(body, "rightArm"),
    leftLeg: prepareSeededAt(body, "leftLeg"),
    rightLeg: prepareSeededAt(body, "rightLeg"),
  };
  const leftWorld = prepareHumanLimbGoalWorld(body, "leftArm");
  const rightWorld = prepareHumanLimbGoalWorld(body, "rightArm");
  return (pose, limbs, near, live = {}) => {
    if (
      limbs.leftLeg === undefined &&
      limbs.rightLeg === undefined &&
      limbs.leftArm === undefined &&
      limbs.rightArm === undefined
    )
      return { pose, seeds: {}, values: {} };
    const solved: boolean = (
      Object.values(limbs) as (IAutoMovieHumanLimbGoal | undefined)[]
    ).some(
      (goal: IAutoMovieHumanLimbGoal | undefined): boolean =>
        goal !== undefined && goal.seed === undefined,
    );

    // The limbs are fitted in turn on one pose, each fit's pose the last
    // one's with that limb's solved records, so the whole pose is admitted
    // once, by the first fit that reads it.
    //
    // A pose the assembly just made holds one record a bone, each with the
    // bone's own name and three angles, so its admission has nothing to
    // refuse and is not run. The root is read by every fit's own reduced pose.
    if (solved && !assembled) admitHumanLimbPose(body, pose);
    const { leftArm, rightArm } = limbs;
    const paired: boolean =
      leftArm !== undefined &&
      rightArm !== undefined &&
      leftArm.seed === undefined &&
      rightArm.seed === undefined &&
      !ridesRight(leftArm) &&
      !ridesLeft(rightArm);
    const start: IStage = {
      pose,
      seeds: {},
      values: {},
      placed: [
        ...(leftArm === undefined ? (["left"] as const) : []),
        ...(rightArm === undefined ? (["right"] as const) : []),
      ],
    };
    const { placed: _placed, ...fit } = orderHumanLimbs(limbs).reduce(
      (at: IStage, limb: AutoMovieHumanLimb): IStage => {
        const goal: IAutoMovieHumanLimbGoal | undefined = limbs[limb];
        if (goal === undefined) return at;

        // A goal that carries its law's own planned seed
        // (`IAutoMovieHumanLimbGoal.seed`) places its limb there in closed
        // form, over any seed the reader continues, with no search: the plan
        // is the one model every reader of the goal shares, and it stands by
        // the plan's construction.
        if (goal.seed !== undefined) {
          const seeded: IAutoMovieSeededChainFit | null = planned[limb](
            at.pose,
            goal,
            goal.seed,
          );
          if (seeded === null)
            throw new Error(
              `the ${limb}'s planned seed places no hinged chain at its goal`,
            );
          return advance(at, limb, seeded);
        }
        if (paired && limb === "leftArm") return pair(at, "left");
        if (paired && limb === "rightArm") return pair(at, "right");
        const rival: IAutoMovieVector3 | undefined =
          limb === "leftArm"
            ? rightArm === undefined || at.placed.includes("right")
              ? undefined
              : prepareRival(body, rightWorld)(at.pose, rightArm)
            : limb === "rightArm"
              ? leftArm === undefined || at.placed.includes("left")
                ? undefined
                : prepareRival(body, leftWorld)(at.pose, leftArm)
              : undefined;
        return advance(
          at,
          limb,
          applyHumanLimbFit(
            body,
            at.pose,
            limb,
            goal,
            at.placed,
            rival,
            near[limb],
            true,
            policy,
            live.incumbents?.[limb] ?? undefined,
          ),
        );
      },
      start,
    );
    return fit;

    // Both arms are solved together at the first of them.
    function pair(at: IStage, side: AutoMovieHumanSide): IStage {
      if (at.placed.length !== 0)
        return { ...at, placed: [...at.placed, side] };
      const pair: HumanLimbPair.IFitted = HumanLimbPair.fitted(
        body,
        at.pose,
        { left: leftArm!, right: rightArm! },
        {
          ...(near.leftArm === undefined ? {} : { left: near.leftArm }),
          ...(near.rightArm === undefined ? {} : { right: near.rightArm }),
        },
        live.assess,
      );
      return {
        pose: pair.pose,
        seeds: {
          ...at.seeds,
          leftArm: pair.seeds.left,
          rightArm: pair.seeds.right,
        },
        values: {
          ...at.values,
          leftArm: pair.values.left,
          rightArm: pair.values.right,
        },
        placed: [...at.placed, side],
      };
    }
  };
}

/*
 * The stage after a limb is fitted.
 */
function advance(
  at: IStage,
  limb: AutoMovieHumanLimb,
  fitted: IAutoMovieSeededChainFit,
): IStage {
  return {
    pose: fitted.pose,
    seeds: { ...at.seeds, [limb]: fitted.seed },
    values: { ...at.values, [limb]: fitted.value },
    placed:
      limb === "leftArm"
        ? [...at.placed, "left"]
        : limb === "rightArm"
          ? [...at.placed, "right"]
          : at.placed,
  };
}

/*
 * The limbs fitted so far, and the arms placed by then.
 */
interface IStage extends IAutoMovieMotionHumanResolveHumanPosture.ISeeded {
  placed: readonly AutoMovieHumanSide[];
}

/*
 * Whether a goal rides a bone of a side.
 */
function prepareRiding(
  side: AutoMovieHumanSide,
): (goal: IAutoMovieHumanLimbGoal) => boolean {
  return (goal: IAutoMovieHumanLimbGoal): boolean =>
    goal.on !== undefined && goal.on.startsWith(side);
}

const ridesLeft = prepareRiding("left");

const ridesRight = prepareRiding("right");

/*
 * Where an arm still to be fitted brings its wrist.
 */
function prepareRival(
  body: IAutoMovieMotionHumanBody,
  world: ReturnType<typeof prepareHumanLimbGoalWorld>,
): (pose: IAutoMoviePose, coming: IAutoMovieHumanLimbGoal) => IAutoMovieVector3 {
  return (
    pose: IAutoMoviePose,
    coming: IAutoMovieHumanLimbGoal,
  ): IAutoMovieVector3 =>
    world(
      pose,
      coming,
      (): IAutoMovieResolvedBones =>
        preparePoseBones(
          body,
          coming.on === undefined ? undefined : [coming.on],
        )(pose),
    ).point;
}

/*
 * A seeded limb placed in closed form at its goal (`prepareHumanLimbAt`). A goal
 * with a contact keeps that contact where the goal puts it when the range
 * turns the end off the goal's rotation, by the same re-aim a searched fit
 * takes (`fitHumanLimbContact`), each pass placing the limb again at the seed:
 * a foot whose ankle cannot hold it level on a peg pivots on its ball. The
 * limb is prepared once for all its passes (`prepareHumanLimbAt`), each
 * placement the same to the bit as one prepared alone.
 */
function prepareSeededAt(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): SeededAt {
  const at = prepareHumanLimbAt(body, limb);
  const fit = prepareHumanLimbFit(body, humanLimbChain(limb));
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const leg: boolean = limb === "leftLeg" || limb === "rightLeg";
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    seed: NonNullable<IAutoMovieHumanLimbGoal["seed"]>,
  ): IAutoMovieSeededChainFit | null => {
    const place = at(pose, goal);
    const first: IAutoMovieSeededChainFit | null = place(
      goal.point,
      seed.swivel,
      seed.branch,
    );
    if (
      first === null ||
      goal.contact === undefined ||
      goal.rotation === undefined ||
      goal.on !== undefined
    )
      return first;

    // A pass that places no chain gives the pass before it, of this one read.
    let last: IAutoMovieSeededChainFit = first;
    return fitHumanLimbContact(
      fit(pose, goal),
      goal,
      side,
      leg,
      (point: IAutoMovieVector3): IAutoMovieSeededChainFit => {
        if (point === goal.point) return first;
        last = place(point, seed.swivel, seed.branch) ?? last;
        return last;
      },
    );
  };
}

type SeededAt = (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  seed: NonNullable<IAutoMovieHumanLimbGoal["seed"]>,
) => IAutoMovieSeededChainFit | null;
