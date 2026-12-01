import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanLimbFit } from "./HumanLimbFit";
import { HumanLimbMirror } from "./HumanLimbMirror";
import { HumanLimbView } from "./HumanLimbView";
import { poseBones } from "./poseBones";
import { humanLimbGoalWorld } from "./humanLimbGoalWorld";

/*
 * A limb posed at a prescribed swivel and bend branch, and the swivel and
 * branch a posed limb has, in the frame its fits' seeds use: the closed-form
 * readings a caller choosing its own swivel (an arm trajectory) needs, with no
 * search, score or continuation.
 *
 * A left limb is read as the right limb of its mirror image (`HumanLimbMirror`)
 * and mirrored back, as `HumanLimbFit.fit` solves it, so its swivel is the one
 * its fits' seeds carry. A goal attached to a bone is carried into the world by
 * the pose first (`HumanLimbFit.world`). The request is the fit's own: the
 * performer's skeleton, topology and the humanoid axis and rest tables, the
 * goal's point, bend and rotation.
 */
export namespace HumanLimbAt {
  /*
   * The limb posed at a swivel and branch.
   * Parameter body: The performer's body.
   * Parameter pose: The pose before the limb is placed.
   * Parameter limb: The limb.
   * Parameter goal: Its goal, attached or not; its point is the end joint's target.
   * Parameter swivel: The swivel, degrees, in the fit's seed frame (a left limb's
   * in its mirror image).
   * Parameter branch: The bend branch, 0 or 1.
   * Returns: The pose with the limb placed, its seed and the shortfall on the
   * legal shell, metres; null for a chain that is not hinged or is
   * degenerate.
   */
  export function at(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    limb: AutoMovieHumanLimb,
    goal: IAutoMovieHumanLimbGoal,
    swivel: number,
    branch: number,
  ): (IAutoMovieSeededChainFit & IAtResult) | null {
    // The chain is posed on the records it reads (`HumanLimbView`), a left
    // limb's in their mirror image, and the posed records are merged back.
    const read: IRead = mirrored(body, pose, limb, goal);
    return placed(
      pose,
      read,
      AutoMovieEngineMotionKinematics.fitHingedChainAt(
        read.request,
        swivel,
        branch,
      ),
    );
  }

  /*
   * `at` for one limb of one pose toward any point of one goal: the records
   * the chain reads, their mirror image and the engine's chain setup
   * (`AutoMovieEngineMotionKinematics.prepareHingedChainAt`) are prepared once,
   * and each call carries only its goal, moved to the point, into the world
   * and places the chain there. A call equals `at` of the goal moved to its
   * point, to the bit; a contact's re-aim, which places the limb again at the
   * same seed for each aimed point, prepares the limb once instead of once a
   * pass. Keep the body, pose and goal unchanged while the result is in use.
   * Parameter body: The performer's body.
   * Parameter pose: The pose before the limb is placed.
   * Parameter limb: The limb.
   * Parameter goal: Its goal, attached or not; each call replaces its point.
   * Returns: The limb placed at a point (the goal's frame, as `goal.point`), a
   * swivel and a branch, as `at` returns it.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    limb: AutoMovieHumanLimb,
    goal: IAutoMovieHumanLimbGoal,
  ): (
    point: IAutoMovieVector3,
    swivel: number,
    branch: number,
  ) => (IAutoMovieSeededChainFit & IAtResult) | null {
    const read: IRead = mirrored(body, pose, limb, goal);
    const placer: AutoMovieEngineMotionKinematics.IHingedChainPlacer =
      AutoMovieEngineMotionKinematics.prepareHingedChainAt(read.request);
    const chain: AutoMovieHumanLimb = read.left
      ? HumanLimbMirror.limb(limb)
      : limb;
    return (
      point: IAutoMovieVector3,
      swivel: number,
      branch: number,
    ): (IAutoMovieSeededChainFit & IAtResult) | null => {
      const moved: IAutoMovieHumanLimbGoal = { ...goal, point };
      const carried: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
        body,
        read.image,
        chain,
        read.left ? HumanLimbMirror.goal(moved) : moved,
      );
      return placed(
        pose,
        read,
        placer.place(request(body, read.image, chain, carried), swivel, branch),
      );
    };
  }

  /*
   * The limb's joint angles at a swivel and branch before the range of motion
   * applies (`AutoMovieEngineMotionKinematics.fitHingedChainAtFree`: Tolani,
   * Goswami and Badler's theta_1 to
   * theta_7), with no placement: the request is `at`'s own. A left limb is read
   * as the right limb of its mirror image, so its angles are that right limb's,
   * read against the right bone's range (the ranges are mirror images).
   * Parameter body: The performer's body.
   * Parameter pose: The pose before the limb is placed.
   * Parameter limb: The limb.
   * Parameter goal: Its goal, attached or not; its point is the end joint's target
   * and its rotation, if any, the end joint's.
   * Parameter swivel: The swivel, degrees, in the fit's seed frame (a left limb's
   * in its mirror image).
   * Parameter branch: The bend branch, 0 or 1.
   * Returns: The angles, clinical degrees, in the fit's frame; null for a chain
   * that is not hinged or is degenerate.
   */
  export function free(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    limb: AutoMovieHumanLimb,
    goal: IAutoMovieHumanLimbGoal,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null {
    return AutoMovieEngineMotionKinematics.fitHingedChainAtFree(
      mirrored(body, pose, limb, goal).request,
      swivel,
      branch,
    );
  }

  /*
   * The swivel and branch of a posed limb.
   * Parameter body: The performer's body.
   * Parameter pose: The posed body.
   * Parameter limb: The limb.
   * Returns: Its seed in the fit's frame (a left limb's in its mirror image);
   * null for a chain that is not hinged or is degenerate, or an end joint the
   * rig lacks.
   */
  export function seed(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    limb: AutoMovieHumanLimb,
  ): IAutoMovieSwivelSeed | null {
    // Read on the records the chain's frames depend on (`HumanLimbView`), a
    // left limb's in their mirror image; the whole pose is admitted first.
    HumanLimbView.admitted(body, pose);
    const view: HumanLimbView.IView = HumanLimbView(
      body,
      pose,
      limb,
      NOWHERE,
      [],
    );
    const left: boolean = limb.startsWith("left");
    const image: IAutoMoviePose = left
      ? HumanLimbMirror.pose(view.pose)
      : view.pose;
    const side: AutoMovieHumanLimb = left ? HumanLimbMirror.limb(limb) : limb;
    const chain: IAutoMoviePlantChain = HumanLimbFit.chain(side);
    const end: IAutoMovieResolvedBone | undefined = poseBones(
      body,
      image,
      undefined,
      new Set([chain.effector]),
    ).get(chain.effector);
    if (end === undefined) return null;
    function joint(bone: AutoMovieHumanoidBone): IAutoMovieJointPose {
      let found: IAutoMovieJointPose = {
        bone,
        flexion: 0,
        abduction: 0,
        twist: 0,
      };
      for (const j of image.joints) if (j.bone === bone) found = j;
      return found;
    }
    return AutoMovieEngineMotionKinematics.readHingedChainSeed(
      request(body, image, side, {
        point: end.worldPosition,
        bend: end.worldPosition,
      }),
      joint(chain.upper),
      joint(chain.lower),
    );
  }
}

/*
 * The record of `IAtPosed`'s site.
 */
type IAtPosed = { shortfall: number };

/*
 * The record of `IAtResult`'s site.
 */
type IAtResult = { shortfall: number };

/*
 * A goal that rides no bone, for a reading that has none: only its absent
 * attachment is read.
 */
const NOWHERE: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 0, z: 0 },
  bend: { x: 0, y: 0, z: 0 },
};

/*
 * A limb's request as the fit reads it: on the records the chain reads
 * (`HumanLimbView`), a left limb's in their mirror image, its goal carried into
 * the world; the whole pose admitted first.
 */
interface IRead {
  /*
   * The records the chain reads.
   */
  view: HumanLimbView.IView;

  /*
   * Whether the limb is a left one, read in its mirror image.
   */
  left: boolean;

  /*
   * The records the chain is posed on, mirrored for a left limb.
   */
  image: IAutoMoviePose;

  /*
   * The fit's request toward the carried goal.
   */
  request: IAutoMovieFitChainToTargetProps;
}

/*
 * A chain posed on the limb's read records merged back into the pose: the
 * chain is posed on the records it reads (`HumanLimbView`), a left limb's in
 * their mirror image, and the posed records are merged back.
 */
function placed(
  pose: IAutoMoviePose,
  read: IRead,
  posed: (IAutoMovieSeededChainFit & IAtPosed) | null,
): (IAutoMovieSeededChainFit & IAtResult) | null {
  return posed === null
    ? null
    : {
        ...posed,
        pose: HumanLimbView.merged(
          pose,
          read.view,
          read.image.joints,
          posed.pose.joints,
          null,
          read.left
            ? HumanLimbMirror.joint
            : (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint,
        ),
      };
}

/*
 * A limb's request as the fit reads it (`IRead`).
 */
function mirrored(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): IRead {
  const view: HumanLimbView.IView = HumanLimbView(body, pose, limb, goal, []);
  const left: boolean = limb.startsWith("left");
  const image: IAutoMoviePose = left
    ? HumanLimbMirror.pose(view.pose)
    : view.pose;
  const chain: AutoMovieHumanLimb = left ? HumanLimbMirror.limb(limb) : limb;
  const carried: IAutoMovieHumanLimbGoal = humanLimbGoalWorld(
    body,
    image,
    chain,
    left ? HumanLimbMirror.goal(goal) : goal,
  );
  HumanLimbView.admitted(body, pose);
  return { view, left, image, request: request(body, image, chain, carried) };
}
/*
 * The alternatives of `RequestGoal`'s site.
 */
type RequestGoal = "point" | "bend" | "rotation";

/*
 * The fit's own request for a limb toward a world goal.
 */
function request(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
  goal: Pick<IAutoMovieHumanLimbGoal, RequestGoal>,
): IAutoMovieFitChainToTargetProps {
  return {
    skeleton: body.skeleton,
    pose,
    chain: HumanLimbFit.chain(limb),
    target: goal.point,
    bend: goal.bend,
    ...(goal.rotation === undefined ? {} : { effectorRotation: goal.rotation }),
    topology: body.topology,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  };
}
