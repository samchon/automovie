import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_BONES_ARMS } from "../../internal/body-kinematics/HUMAN_BONES_ARMS";
import { preparePosedHumanArmClearance, prepareHumanArmObstacles } from "../../internal/arm-clearance/HumanArmClearance";
import { HumanArmMirror } from "./HumanArmMirror";
import { HumanArmOptimiser } from "./HumanArmOptimiser";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanLimbVanishedRefusal } from "../../internal/limb-chain-placement/HumanLimbVanishedRefusal";
import type { IHumanArmBase } from "../../internal/arm-trajectory/kinematics/IHumanArmBase";
import type { IHumanArmTrajectoryContextProblem } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryContextProblem";
import { clearHumanLimbGoal } from "../../internal/limb-chain-placement/clearHumanLimbGoal";
import { compareHumanLimbPair } from "../../internal/limb-chain-placement/compareHumanLimbPair";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";
import { prepareAdmitHumanLimbPose } from "../../internal/body-kinematics/prepareAdmitHumanLimbPose";
import { prepareApplyHumanLimbFit } from "../../internal/limb-chain-placement/prepareApplyHumanLimbFit";
import { prepareCompareHumanLimbPair } from "./prepareCompareHumanLimbPair";
import { prepareDecodeHumanArm } from "../../internal/arm-placement/prepareDecodeHumanArm";
import { prepareEncodeHumanArm } from "../../internal/arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmOvershoot } from "../../internal/arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { prepareHumanArmTrajectoryContext } from "./prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanLimbGoalWorld } from "../../internal/limb-chain-placement/prepareHumanLimbGoalWorld";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../internal/body-kinematics/prepareReadHumanLimbSeed";

/*
 * Two arms with goals fitted as one coupled problem, symmetric in the two arms
 * by construction.
 *
 * Each arm is first fitted on its own (`applyHumanLimbFit`), the other arm only
 * a coming wrist, so neither fit depends on the other's. Arms whose fits keep
 * clear of each other (`HumanArmClearance.overshoot` against the other arm's
 * segments alone) are done: their fits are independent and need no order. Arms
 * that meet are solved together, the still configuration of both arms
 * (`HumanArmTrajectoryModel`, the two arms' probes kept clear of each other)
 * drawn to the two independent fits, each hand held on its goal, by the
 * trajectory's own optimiser. Arms both placed at a prescribed swivel trajectory (a
 * display read of a trajectory or an anchor whose swivels the coupled solve left)
 * are decoupled: each hand's goal is the plan's own contact frame at that
 * second and each arm its own closed-form fit, so the coupled solve runs only
 * where the trajectory is made.
 *
 * The coupled solve is computed on a canonical representative of the pair and
 * its mirror image: of the posture and its mirror, the one whose inputs
 * serialise first, the other read as its mirror. A posture and its mirror image
 * so solve one problem and give mirror images to the bit, and a posture that is
 * its own mirror image is its own representative.
 *
 * Each arm's own fit may continue a nearby one (`IAutoMovieSwivelNear`), and
 * reports the seed it was chosen at; arms solved together report the swivel and
 * branch their coupled configuration sits at, so a placement prescribed there
 * reproduces it in closed form. Either representative solves an arm the same
 * way, as the right arm in its own side's frame (`fitHumanLimb`), so an
 * arm's seed and its `near` are that arm's whichever representative is taken.
 */
export namespace HumanLimbPair {
  /*
   * Observe the returned two-arm fit during this static posture request. In
   * analytic mode a trial that needs the general optimiser returns its direct
   * result and reports that result's residual for the caller to reject.
   */
  export interface Assessment {
    /*
     * Read the complete native model at the returned pair. Consume the
     * evaluation during the call if a stable observation is needed.
     */
    inspect(reading: Readonly<HumanArmTrajectoryModel.IEvaluation>): void;
    /*
     * Only certified ordinary analytic branches can win a speculative trial.
     */
    analytic: boolean;
  }

  /*
   * The pose with both arms fitted.
   * Parameter body: The body.
   * Parameter ownedJoints: Whether the binding makes fresh joint records.
   * Returns: The reader, at the pose before the arms, its legs fitted, each
   * arm's goal and each arm's nearby fit to continue, if any, of the pose with
   * both arms fitted, and the seed each arm's own fit was chosen at.
   */
  export function prepareFitted(
    body: IAutoMovieMotionHumanBody,
    ownedJoints: boolean = false,
  ): (
    pose: IAutoMoviePose,
    goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
    near?: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>>,
    assess?: Assessment,
  ) => IFitted {
    const solved: ReturnType<typeof prepareSolved> = prepareSolved(body);
    const compare: typeof compareHumanLimbPair = ownedJoints
      ? prepareCompareHumanLimbPair(body.skeleton.bones.map(({ bone }) => bone))
      : compareHumanLimbPair;
    return (
    pose: IAutoMoviePose,
    goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
    near: Readonly<
      Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>
    > = {},
    assess?: Assessment,
  ): IFitted => {
      const mirrored: IAutoMoviePose = HumanArmMirror.mirrored({
        pose,
        others: [],
      }).pose;
      const image: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> = {
        left: mirrorHumanLimbGoal(goals.right),
        right: mirrorHumanLimbGoal(goals.left),
      };
    // Whole keys preserve every original getter/toJSON observation and key.
      if (compare(pose, goals, mirrored, image) <= 0)
      return solved(pose, goals, near, assess);
    // The image's left arm is this pose's right arm, solved alike.
      let out: IFitted;
      try {
        out = solved(
        mirrored,
        image,
        {
          ...(near.right === undefined ? {} : { left: near.right }),
          ...(near.left === undefined ? {} : { right: near.left }),
        },
        assess,
        ownedJoints,
      );
      } catch (error) {
        throw HumanLimbVanishedRefusal.reflected(error);
      }
      return {
        pose: HumanArmMirror.mirrored({ pose: out.pose, others: [] }).pose,
        seeds: { left: out.seeds.right, right: out.seeds.left },
        values: { left: out.values.right, right: out.values.left },
      };
    };
  }

  /*
   * Both arms fitted, with the seed each arm's own fit was chosen at.
   */
  export interface IFitted {
    /*
     * The pose with both arms fitted.
     */
    pose: IAutoMoviePose;

    /*
     * Each arm's seed.
     */
    seeds: Record<AutoMovieHumanSide, IAutoMovieSwivelSeed | null>;

    /*
     * Each arm's own fit's value (`IAutoMovieSeededChainFit.value`); absent
     * where the coupled solve replaced the arms' own fits.
     */
    values: Record<AutoMovieHumanSide, IAutoMovieSeededChainFit["value"]>;
  }
}

/*
 * The pair fitted on the representative: independent fits, or the coupled solve
 * where they meet.
 */
function prepareSolved(
  body: IAutoMovieMotionHumanBody,
): (
  pose: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  near: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>>,
  assess?: HumanLimbPair.Assessment,
  ownedPose?: boolean,
) => HumanLimbPair.IFitted {
  const admit: ReturnType<typeof prepareAdmitHumanLimbPose> =
    prepareAdmitHumanLimbPose(body);
  const leftArm: IPairArm = preparePairArm(body, "left");
  const rightArm: IPairArm = preparePairArm(body, "right");
  const sides: readonly [IPairArm, IPairArm] = [rightArm, leftArm];
  const armBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_ARMS,
  );
  const contextOf: ReturnType<typeof prepareHumanArmTrajectoryContext> =
    prepareHumanArmTrajectoryContext(body, ["right", "left"]);
  return (
    pose: IAutoMoviePose,
    goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
    near: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieSwivelNear>>>,
    assess?: HumanLimbPair.Assessment,
    ownedPose: boolean = false,
  ): HumanLimbPair.IFitted => {
    const requested: AutoMovieHumanoidBone[] = [];
    if (goals.left.on !== undefined) requested.push(goals.left.on);
    if (goals.right.on !== undefined && goals.right.on !== goals.left.on)
    requested.push(goals.right.on);
  // The bones the goals ride, resolved once for both, where the first goal that
  // rides one does not ride its own chain.
    const rides: boolean =
    goals.left.on === undefined
      ? goals.right.on !== undefined && !rightArm.chain(goals.right.on)
      : !leftArm.chain(goals.left.on);
    const authored: IAutoMovieResolvedBones | undefined = rides
      ? preparePoseBones(body, requested)(pose)
      : undefined;
    function readAuthored(): IAutoMovieResolvedBones {
      return authored!;
    }
    const world: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal> = {
      left: leftArm.world(pose, goals.left, readAuthored),
      right: rightArm.world(pose, goals.right, readAuthored),
    };
  // Both arms are fitted on this one pose, so it is admitted once for both.
    admit(pose);
    const own: Record<AutoMovieHumanSide, IAutoMovieSeededChainFit> = {
      left: leftArm.apply(
        pose,
        goals.left,
        [],
        world.right.point,
        near.left,
        true,
      ),
      right: rightArm.apply(
        pose,
        goals.right,
        [],
        world.left.point,
        near.right,
        true,
      ),
    };
    const seeds: Record<AutoMovieHumanSide, IAutoMovieSwivelSeed | null> = {
      left: own.left.seed,
      right: own.right.seed,
    };
    const fits: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanArmClearance.IArm
  > = {
    left: leftArm.read(own.left.pose),
    right: rightArm.read(own.right.pose),
  };
    const both: IAutoMoviePose = rightArm.posed(
      leftArm.posed(pose, fits.left),
      fits.right,
    );

  // Both arms placed at a prescribed trajectory (a display read): the trajectory's
  // swivels come from coupled solves at its knots and anchors, and each
  // hand's goal is the plan's own contact frame at this second, so the arms
  // are decoupled, each its own closed-form fit clear of its obstruction,
  // and the coupled solve never runs per displayed second.
    if (
    assess === undefined &&
    near.left?.prescribed === true &&
    near.right?.prescribed === true
  )
    return {
      pose: both,
      seeds,
      values: { left: own.left.value, right: own.right.value },
    };

  // Each arm's forearm against the other arm's segments alone.
    const bones: IAutoMovieResolvedBones = armBones(both);
    const independent: boolean = !leftArm.meets(bones) && !rightArm.meets(bones);
    if (independent && assess === undefined)
    return {
      pose: both,
      seeds,
      values: { left: own.left.value, right: own.right.value },
    };

  // The arms meet: one still configuration of both, drawn to their fits,
  // each hand on its goal, the two arms' probes clear of each other.
    function site(side: AutoMovieHumanSide): HumanArmTrajectoryModel.ISite {
      const goal: IAutoMovieHumanLimbGoal = world[side];
      const contact: IAutoMovieVector3 = goal.contact ?? { x: 0, y: 0, z: 0 };
      return {
        point: AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(
            goal.rotation ?? AutoMovieEngineQuaternion.identity(),
            contact,
          ),
        ),
        contact,
        disc: HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
        ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
        ...(goal.freedom === undefined ? {} : { freedom: goal.freedom }),
      };
    }
    const others: IAutoMovieMotionHumanColliders.IPlaced[] = (
    ["left", "right"] as const
  ).flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanColliders.IPlaced[] => [
      ...clearHumanLimbGoal(goals[side]),
      ...(goals[side].rests ?? []),
    ],
  );
    const rests: IAutoMovieMotionHumanColliders.IPlaced[] = (
    ["left", "right"] as const
  ).flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanColliders.IPlaced[] => [
      ...(goals[side].rests ?? []),
    ],
  );
    const base: IHumanArmBase = {
      pose,
      others,
      ...(rests.length === 0 ? {} : { rests }),
    };
    const problem: IHumanArmTrajectoryContextProblem = {
    body,
    times: [0, 1, 2],
    bases: [base, base, base],
    arms: sides.map(
      ({
        side,
        read,
      }: IPairArm): IHumanArmTrajectoryContextProblem["arms"][number] => ({
        side,
        rest: read(pose),
        sites: [undefined, site(side), undefined],
        anchor: fits[side],
      }),
    ),
    still: true,
  };
  // The owned mirror also snapshots the root's translation and rotation.
  // The original may still observe an authored root through its references.
    const context: HumanArmTrajectoryModel.IContext = contextOf(
      problem,
      undefined,
      ownedPose
        ? { base, bones: body.poseResolution.resolveMap(pose) }
        : undefined,
    );
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
    prepareHumanArmTrajectoryEvaluate(context);
    const encode: readonly ReturnType<typeof prepareEncodeHumanArm>[] =
    context.setups.map((setup) => prepareEncodeHumanArm(setup));
    const start: number[][][] = sides.map(
      ({ side }: IPairArm, a: number): number[][] => [
        [...context.rest[a]!],
        encode[a]!(fits[side]),
        [...context.back[a]!],
      ],
    );
  // The segment clearance precheck is conservative. Admission by the
  // complete posed two-arm model is sufficient at this static instant.
    const initial: HumanArmTrajectoryModel.IEvaluation = evaluate(start);
    if (independent || initial.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
      assess?.inspect(initial);
      return {
        pose: both,
        seeds,
        values: { left: own.left.value, right: own.right.value },
      };
    }

  // A free elbow swivel can separate a pair with both hands already on
  // their sites. Keep one arm fixed, fit the other around its actual
  // colliders, and require the same two-arm model before using the pose.
    for (const { side, other, apply, read } of sides) {
      const fitted: IAutoMovieSeededChainFit = apply(
        both,
        goals[side],
        [other],
        world[other].point,
        own[side].seed === null
          ? near[side]
          : {
              ...own[side].seed,
              tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
            },
      );
      const candidate: number[][][] = start.map(
        (frames: number[][], a: number): number[][] =>
          sides[a]!.side === side
            ? [frames[0]!, encode[a]!(read(fitted.pose)), frames[2]!]
            : frames,
      );
      const checked: HumanArmTrajectoryModel.IEvaluation = evaluate(candidate);
      if (checked.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
        assess?.inspect(checked);
        return {
        pose: fitted.pose,
        seeds:
          side === "left"
            ? { ...seeds, left: fitted.seed }
            : { ...seeds, right: fitted.seed },
        values: { left: undefined, right: undefined },
      };
      }
    }

  // A speculative posture which no ordinary direct branch admits is a
  // rejected proposal. Only the selected candidate needs the general solve.
    if (assess?.analytic) {
      assess.inspect(initial);
      return {
        pose: both,
        seeds,
        values: { left: own.left.value, right: own.right.value },
      };
    }

    const result: HumanArmOptimiser.IOptimised =
    HumanArmOptimiser.prepareOptimise(context)(start);
    assess?.inspect(result.evaluation);
    const out: IAutoMoviePose = sides.reduce(
      (posed: IAutoMoviePose, arm: IPairArm, a: number): IAutoMoviePose =>
        arm.posed(
          posed,
          prepareDecodeHumanArm(context.setups[a]!)(result.x[a]![1]!),
        ),
      pose,
    );

  // Each arm's seed is the swivel and branch the coupled solve left it at,
  // the one free parameter of an arm on its goal (Tolani, Goswami and Badler
  // 2000, §3.2.4), so a placement prescribed at it, or between two such
  // solves, reproduces the pair's clear configuration in closed form and
  // needs this solve again only where it does not stay clear.
    return {
      pose: out,
      seeds: {
        left: leftArm.seed(out) ?? seeds.left,
        right: rightArm.seed(out) ?? seeds.right,
      },
      values: { left: undefined, right: undefined },
    };
  };
}

/*
 * One arm of the pair, with what the body fixes of it.
 */
interface IPairArm {
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;

  /*
   * Whether a bone is one of its own chain.
   */
  chain: (bone: AutoMovieHumanoidBone) => boolean;
  world: ReturnType<typeof prepareHumanLimbGoalWorld>;
  apply: ReturnType<typeof prepareApplyHumanLimbFit>;
  seed: ReturnType<typeof prepareReadHumanLimbSeed>;
  posed: ReturnType<typeof preparePosedHumanArmClearance>;
  read: (pose: IAutoMoviePose) => IAutoMovieMotionHumanArmClearance.IArm;

  /*
   * Whether its forearm meets the other arm's segments.
   */
  meets: (bones: IAutoMovieResolvedBones) => boolean;
}

function preparePairArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IPairArm {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const mine: IPairBones = side === "left" ? LEFT : RIGHT;
  const theirs: IPairBones = side === "left" ? RIGHT : LEFT;
  const elbow: number = AutoMovieEngineBoneIndex[mine.lower];
  const wrist: number = AutoMovieEngineBoneIndex[mine.hand];
  const obstacles: ReturnType<typeof prepareHumanArmObstacles> =
    prepareHumanArmObstacles(body, [other]);
  const overshoot: ReturnType<typeof prepareHumanArmOvershoot> =
    prepareHumanArmOvershoot(body, side);
  return {
    side,
    other,
    chain: (bone: AutoMovieHumanoidBone): boolean =>
      bone === mine.upper || bone === mine.lower || bone === mine.hand,
    world: prepareHumanLimbGoalWorld(body, limb),
    apply: prepareApplyHumanLimbFit(body, limb),
    seed: prepareReadHumanLimbSeed(body, limb),
    posed: preparePosedHumanArmClearance(side),
    read: (pose: IAutoMoviePose): IAutoMovieMotionHumanArmClearance.IArm => {
      const placed: (IAutoMovieJointPose | undefined)[] = [];
      for (const joint of pose.joints) {
        const at: number = AutoMovieEngineBoneIndex[joint.bone];
        if (placed[at] === undefined) placed[at] = joint;
      }
      return {
        upper: triple(placed[AutoMovieEngineBoneIndex[mine.upper]]),
        lower: triple(placed[elbow]),
        hand: triple(placed[wrist]),
      };
    },
    meets: (bones: IAutoMovieResolvedBones): boolean =>
      overshoot(
        obstacles(bones).filter(
          ({ bone }: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            bone === theirs.upper ||
            bone === theirs.lower ||
            bone === theirs.hand,
        ),
      )(bones[elbow]!.worldPosition, bones[wrist]!.worldPosition) > 0,
  };
}

/*
 * A joint's clinical triple as a pose records it.
 */
function triple(
  j: IAutoMovieJointPose | undefined,
): readonly [number, number, number] {
  return [j?.flexion ?? 0, j?.abduction ?? 0, j?.twist ?? 0];
}

/*
 * An arm's three bones.
 */
interface IPairBones {
  upper: AutoMovieHumanoidBone;
  lower: AutoMovieHumanoidBone;
  hand: AutoMovieHumanoidBone;
}

const LEFT: IPairBones = {
  upper: "leftUpperArm",
  lower: "leftLowerArm",
  hand: "leftHand",
};

const RIGHT: IPairBones = {
  upper: "rightUpperArm",
  lower: "rightLowerArm",
  hand: "rightHand",
};
