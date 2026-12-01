import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineMotionPlanting,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmClearance } from "./HumanArmClearance";
import { readHumanArmObstacleBones } from "./readHumanArmObstacleBones";
import type { HumanLimbFitPolicy } from "./HumanLimbFitPolicy";
import { HumanLimbVanishedRefusal } from "./HumanLimbVanishedRefusal";
import { fitHumanLimbContact } from "./fitHumanLimbContact";
import { humanLimbChain } from "./humanLimbChain";
import { clearHumanLimbGoal, clearHumanLimbGoalExternal } from "./humanLimbGoalClear";
import { prepareHumanLimbGoalWorld } from "./humanLimbGoalWorld";
import { preparePoseBones } from "./preparePoseBones";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { prepareHumanArmOvershoot } from "./HumanArmOvershoot";

/*
 * The fit of a limb's own chain in the pose and frame given, with no mirror
 * image and no reduction of the pose: what `solveHumanLimbFit` runs on the
 * reduced pose of a right limb, or of a left limb's mirror image, after
 * moving it into the frame it solves in.
 * Parameter body: The performer's body.
 * Parameter limb: The limb whose own chain is solved.
 * Parameter policy: The ordinary fit, or the owned continuous curve's current
 * hinged correction.
 * Returns: The reader of the given pose with the limb fitted, and the seed that
 * continues it, from: the pose the chain is solved in, holding at least the
 * records the fit reads (`HumanLimbView.of`); its goal, attached or not; the
 * arms already placed; where the other arm's wrist will be, while it is still
 * to be fitted; a nearby fit of the same limb to continue, the fit solved cold
 * when omitted; and a nearby target's seed that starts a swept fit's bounded
 * search and never changes its answer.
 */
export function prepareSolveHumanLimbChain(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  policy: HumanLimbFitPolicy,
): (
  pose: IAutoMoviePose,
  attached: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  rival: IAutoMovieVector3 | undefined,
  near: IAutoMovieSwivelNear | undefined,
  incumbent?: IAutoMovieSwivelSeed,
) => IAutoMovieSeededChainFit {
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const arm: boolean = limb === "leftArm" || limb === "rightArm";
  const chain: IAutoMoviePlantChain = humanLimbChain(limb);

  // The chain as the rig alone fixes it: placed under this pose from the
  // frame of its root's parent, which the source's one read gives, in
  // place of a second read of the whole pose with the chain left out.
  const constants: IAutoMovieMotionHumanBody["chains"][AutoMovieHumanLimb] =
    body.chains[limb];
  const plant =
    constants === undefined ? undefined : preparePlant(constants);

  // Every consumer reads the one unchanged source pose: the body's bound
  // demand of the chain's bones (`IHumanBody.reads`) for a goal on no bone, or
  // on one the demand already holds; another attachment reads its own set.
  const [alone, beside] = body.reads[limb];
  const aloneHead: readonly AutoMovieHumanoidBone[] = [
    ...(arm ? readHumanArmObstacleBones([]) : []),
    chain.effector,
  ];
  const besideHead: readonly AutoMovieHumanoidBone[] = [
    ...(arm
      ? readHumanArmObstacleBones([side === "left" ? "right" : "left"])
      : []),
    chain.effector,
  ];
  const tail: readonly AutoMovieHumanoidBone[] =
    constants === undefined ||
    constants.parent === null ||
    aloneHead.includes(constants.parent) ||
    besideHead.includes(constants.parent)
      ? []
      : [constants.parent];
  const world = prepareHumanLimbGoalWorld(body, limb);
  const fit = prepareHumanLimbFit(body, chain);
  const pass = preparePass(policy);
  return (
    pose: IAutoMoviePose,
    attached: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    rival: IAutoMovieVector3 | undefined,
    near: IAutoMovieSwivelNear | undefined,
    incumbent?: IAutoMovieSwivelSeed,
  ): IAutoMovieSeededChainFit => {
    const others: readonly AutoMovieHumanSide[] = placed.filter(
      (other: AutoMovieHumanSide): boolean => other !== side,
    );
    const kept: typeof alone = arm && others.length !== 0 ? beside : alone;
    const authored: IAutoMovieResolvedBones =
      attached.on === undefined || kept.requested.includes(attached.on)
        ? kept.demand.map(pose)
        : preparePoseBones(body, [
            ...(kept === alone ? aloneHead : besideHead),
            attached.on,
            ...tail,
          ])(pose);
    function readAuthored(): IAutoMovieResolvedBones {
      return authored;
    }
    const goal: IAutoMovieHumanLimbGoal = world(pose, attached, readAuthored);
    // An arm's forearm stays clear of the trunk, the thighs and an arm fitted
    // before it as the pose being fitted places them (`HumanArmClearance`),
    // whatever the hint or the hand's turn prefer.
    const trunk: IAutoMovieMotionHumanColliders.IPlaced[] | null =
      arm ? HumanArmClearance.obstacles(body, authored, others) : null;
    const clear: IObstruction | undefined =
      trunk === null
        ? undefined
        : prepareHumanArmOvershoot(
            body,
            trunk,
            side,
            // Another body's colliders and those of what no human body carries
            // (a prop, an animal) alike.
            goal.clearExternal === undefined
              ? clearHumanLimbGoal(goal)
              : [
                  ...clearHumanLimbGoal(goal),
                  ...clearHumanLimbGoalExternal(goal),
                ],
            true,
            rival,
            goal.bend,
            goal.rests ?? [],
          );
    const fitter: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace =
      fit(
        pose,
        goal,
        clear,
        near,
        readAuthored,
        plant === undefined
          ? undefined
          : (): IAutoMoviePreparedChainPlant | null => plant(pose, authored),
      );
    const fitted: IAutoMovieSeededChainFit = fitHumanLimbContact(
      fitter,
      goal,
      side,
      !arm,
      (
        point: IAutoMovieVector3,
        continued?: IAutoMovieSwivelNear,
        capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
      ): IAutoMovieSeededChainFit =>
        pass(fitter, point, near, continued, incumbent, capture),
      // A leg continuing a seed starts its re-aim where that seed's fit held
      // the contact (`IAutoMovieSwivelSeed.aim`).
      near,
    );
    // A continued arm whose admitted arc vanished while another arc takes
    // the hand's requested turn could keep it only by jumping to that elbow
    // path: refused. Where no swivel takes the turn at all (`unreached`),
    // the fit has refined its own seed, so the arm continues without a jump
    // and the rotation gives way, as the goal's contract states
    // (`IAutoMovieHumanLimbGoal.contact`): a sheathing hand 1.6 degrees and a
    // shoe pickup 0.025 degrees short of their turns were refused. A leg
    // returns its solved pose and seed so the caller can check the actual
    // ankle and support constraints.
    if (
      fitted.seed?.vanished === true &&
      fitted.seed.unreached !== true &&
      (limb === "leftArm" || limb === "rightArm")
    )
      throw new HumanLimbVanishedRefusal(limb);
    return fitted;
  };
}

/*
 * The chain's constants placed under a pose's frame of its root's parent.
 */
function preparePlant(
  constants: AutoMovieEngineMotionPlanting.IChainConstants,
): (
  pose: IAutoMoviePose,
  authored: IAutoMovieResolvedBones,
) => IAutoMoviePreparedChainPlant | null {
  if (constants.parent === null)
    return (pose: IAutoMoviePose): IAutoMoviePreparedChainPlant | null =>
      AutoMovieEngineMotionPlanting.placeChainPlant(constants, {
        worldPosition: pose.root?.translation ?? { x: 0, y: 0, z: 0 },
        worldRotation:
          pose.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
      });
  const index: number = AutoMovieEngineBoneIndex[constants.parent];
  return (
    _pose: IAutoMoviePose,
    authored: IAutoMovieResolvedBones,
  ): IAutoMoviePreparedChainPlant | null => {
    const parent: IAutoMovieResolvedBone | undefined = authored[index];
    return parent === undefined
      ? null
      : AutoMovieEngineMotionPlanting.placeChainPlant(constants, parent);
  };
}

/*
 * One pass of the fit's workspace toward a point. The continuous policy
 * continues the preceding pass's seed, or the supplied one, and fits the point
 * directly with neither. An ordinary re-aim pass continues its first pass, and
 * keeps the prescription of a prescribed fit at the swivel the first pass
 * settled on: re-aiming moves the target, never the swivel the trajectory
 * chose. A held seed only starts a swept fit's bounded search.
 */
function preparePass(policy: HumanLimbFitPolicy): Pass {
  if (policy === "continuous")
    return (workspace, point, near, continued): IAutoMovieSeededChainFit => {
      const from: IAutoMovieSwivelNear | undefined = continued ?? near;
      return from === undefined
        ? AutoMovieEngineMotionKinematics.solveSeededChainFit(workspace, point)
        : AutoMovieEngineMotionKinematics.solveContinuedChainFit(
            workspace,
            point,
            from,
          );
    };
  return (
    workspace,
    point,
    near,
    continued,
    incumbent,
    capture,
  ): IAutoMovieSeededChainFit => {
    const from: IAutoMovieSwivelNear | undefined =
      continued !== undefined && near?.prescribed === true
        ? { ...continued, prescribed: true }
        : continued;
    return AutoMovieEngineMotionKinematics.solveSeededChainFit(
      workspace,
      point,
      from,
      from === undefined ? incumbent : undefined,
      capture,
    );
  };
}

type Pass = (
  workspace: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  point: IAutoMovieVector3,
  near: IAutoMovieSwivelNear | undefined,
  continued: IAutoMovieSwivelNear | undefined,
  incumbent: IAutoMovieSwivelSeed | undefined,
  capture: AutoMovieEngineMotionKinematics.IChainEffectorReading | undefined,
) => IAutoMovieSeededChainFit;

/*
 * What a limb's fit must keep clear of: the degrees a mid joint and an end
 * joint, world metres, count as out of range.
 */
type IObstruction = (
  mid: IAutoMovieVector3,
  end: IAutoMovieVector3,
) => number;
