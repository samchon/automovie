import {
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
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMoviePreparedChainPlant,
  IAutoMovieResolvedBone,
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
import { humanLimbGoalWorld } from "./humanLimbGoalWorld";
import { poseBones } from "./poseBones";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { prepareHumanArmOvershoot } from "./HumanArmOvershoot";

/*
 * The fit of a limb's own chain in the pose and frame given, with no mirror
 * image and no reduction of the pose: what `solveHumanLimbFit` runs on the
 * reduced pose of a right limb, or of a left limb's mirror image, after
 * moving it into the frame it solves in.
 * Parameter body: The performer's body.
 * Parameter pose: The pose the chain is solved in, holding at least the records
 * the fit reads (`HumanLimbView.of`).
 * Parameter limb: The limb whose own chain is solved.
 * Parameter attached: Its goal, attached or not.
 * Parameter placed: The arms already placed.
 * Parameter rival: Where the other arm's wrist will be, while it is still to be
 * fitted.
 * Parameter near: A nearby fit of the same limb to continue; omitted, the fit is
 * solved cold.
 * Parameter resolution: Optional exact reader or lazy supplier borrowed from this
 * synchronous evaluation.
 * Parameter policy: The ordinary fit, or the owned continuous curve's current
 * hinged correction.
 * Parameter incumbent: A nearby target's seed that starts a swept fit's bounded
 * search and never changes its answer.
 * Returns: The given pose with the limb fitted, and the seed that continues
 * it.
 */
export function solveHumanLimbChain(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  attached: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  rival: IAutoMovieVector3 | undefined,
  near: IAutoMovieSwivelNear | undefined,
  resolution: IAutoMoviePoseResolution.ISource | undefined,
  policy: HumanLimbFitPolicy,
  incumbent?: IAutoMovieSwivelSeed,
): IAutoMovieSeededChainFit {
  const readResolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(resolution);
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";

  // The chain as the rig alone fixes it: placed under this pose from the
  // frame of its root's parent, which the source's one read gives, in
  // place of a second read of the whole pose with the chain left out.
  const constants: IAutoMovieMotionHumanBody["chains"][AutoMovieHumanLimb] =
    body.chains[limb];

  // Every consumer reads the one unchanged source pose: the body's bound
  // demand of the chain's bones (`IHumanBody.reads`) for a goal on no bone, or
  // on one the demand already holds; another attachment reads its own set.
  const others: readonly AutoMovieHumanSide[] = placed.filter(
    (other: AutoMovieHumanSide): boolean => other !== side,
  );
  const arm: boolean = limb.endsWith("Arm");
  const kept: IAutoMovieMotionHumanBody["reads"][AutoMovieHumanLimb][number] =
    body.reads[limb][arm && others.length !== 0 ? 1 : 0];
  const authored: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    attached.on === undefined || kept.requested.has(attached.on)
      ? kept.demand.map(pose, readResolution())
      : poseBones(
          body,
          pose,
          readResolution(),
          new Set([
            ...(arm ? readHumanArmObstacleBones(others) : []),
            humanLimbChain(limb).effector,
            attached.on,
            ...(constants === undefined || constants.parent === null
              ? []
              : [constants.parent]),
          ]),
        );
  function readAuthored(): ReadonlyMap<
    AutoMovieHumanoidBone,
    IAutoMovieResolvedBone
  > {
    return authored;
  }
  const goal: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
    body,
    pose,
    limb,
    attached,
    readAuthored,
  );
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
  const fitter: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace = prepareHumanLimbFit(
    body,
    pose,
    humanLimbChain(limb),
    goal,
    clear,
    near,
    readAuthored,
    readResolution(),
    constants === undefined
      ? undefined
      : (): IAutoMoviePreparedChainPlant | null => {
          const parent:
            | Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
            | undefined =
            constants.parent === null
              ? {
                  worldPosition: pose.root?.translation ?? {
                    x: 0,
                    y: 0,
                    z: 0,
                  },
                  worldRotation:
                    pose.root?.rotation ??
                    AutoMovieEngineQuaternion.identity(),
                }
              : authored.get(constants.parent);
          return parent === undefined
            ? null
            : AutoMovieEngineMotionPlanting.placeChainPlant(
                constants,
                parent,
              );
        },
  );
  const fitted: IAutoMovieSeededChainFit = fitHumanLimbContact(
    fitter,
    goal,
    side,
    limb.endsWith("Leg"),
    (
      point: IAutoMovieVector3,
      continued?: IAutoMovieSwivelNear,
      capture?: AutoMovieEngineMotionKinematics.IChainEffectorReading,
    ): IAutoMovieSeededChainFit =>
      pass(policy, fitter, point, near, continued, incumbent, capture),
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
}

/*
 * One pass of the fit's workspace toward a point. The continuous policy
 * continues the preceding pass's seed, or the supplied one, and fits the point
 * directly with neither. An ordinary re-aim pass continues its first pass, and
 * keeps the prescription of a prescribed fit at the swivel the first pass
 * settled on: re-aiming moves the target, never the swivel the trajectory
 * chose. A held seed only starts a swept fit's bounded search.
 */
function pass(
  policy: HumanLimbFitPolicy,
  workspace: AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace,
  point: IAutoMovieVector3,
  near: IAutoMovieSwivelNear | undefined,
  continued: IAutoMovieSwivelNear | undefined,
  incumbent: IAutoMovieSwivelSeed | undefined,
  capture: AutoMovieEngineMotionKinematics.IChainEffectorReading | undefined,
): IAutoMovieSeededChainFit {
  if (policy === "continuous") {
    const from: IAutoMovieSwivelNear | undefined = continued ?? near;
    return from === undefined
      ? AutoMovieEngineMotionKinematics.solveSeededChainFit(workspace, point)
      : AutoMovieEngineMotionKinematics.solveContinuedChainFit(
          workspace,
          point,
          from,
        );
  }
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
}

/*
 * What a limb's fit must keep clear of: the degrees a mid joint and an end
 * joint, world metres, count as out of range.
 */
type IObstruction = (
  mid: IAutoMovieVector3,
  end: IAutoMovieVector3,
) => number;
