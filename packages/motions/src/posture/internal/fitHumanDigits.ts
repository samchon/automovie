import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { carryHumanDigitGoal } from "./carryHumanDigitGoal";
import { HUMAN_POSTURE_DIGITS } from "./HUMAN_POSTURE_DIGITS";
import { poseBones } from "./poseBones";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import { selectHumanDigitGoals } from "./selectHumanDigitGoals";
import type { HumanSideLabel } from "./HumanSideLabel";
import { HUMAN_DIGIT_COUPLING } from "./HUMAN_DIGIT_COUPLING";
import { readHumanDigitBones } from "./readHumanDigitBones";

/*
 * A posture's digit goals fitted on a pose whose arms are already placed: each
 * digit with a goal, in `HUMAN_POSTURE_DIGITS` order, brings its tip or pad to
 * its point by the engine's digit inverse kinematics (`fitDigitToTarget`), the
 * rest of the body held as the pose has it.
 *
 * The arm's goal never depends on a digit's (it places a hand frame from a
 * task, a grip socket or a palm), so fitting the digits after every limb is not
 * circular: the hand is where the arm put it and each digit reaches from there.
 * A goal on a bone (`on`) is carried into the world from the pose as fitted,
 * including any digit fitted before it, so a fingertip on the other hand's
 * thumb follows that thumb. A pad laid on a surface faces against the surface's
 * normal.
 *
 * A finger's distal joint follows its middle joint at two thirds as the fit's
 * second task, after the point (`HUMAN_DIGIT_COUPLING`); the thumb has none.
 * A goal outside a digit's workspace leaves the digit at the nearest point it
 * reaches; the residual is the audits' to report against the act's own bound.
 * How deep a hand's digits lie in the rest of the body is
 * `readHumanDigitDepth`.
 * Parameter body: The performer's body.
 * Parameter pose: The pose with its limbs fitted.
 * Parameter digits: The posture's digit goals.
 * Parameter source: Optional FK workspace or lazy supplier borrowed only for
 * this synchronous fit.
 * Parameter requested: Optional observational bone demand; independent
 * unobserved world digits may be omitted after ordered authored admission,
 * while unsupported/attached goals keep the full request.
 * Returns: The pose with the goals fitted; the same pose when there are none.
 */
export function fitHumanDigits(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  digits: IAutoMovieMotionHumanPosture["digits"],
  source?: IAutoMoviePoseResolution.ISource,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
): IAutoMoviePose {
  if (digits === undefined) return pose;
  const prepared: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  if (requested !== undefined) {
    const selected: NonNullable<IAutoMovieMotionHumanPosture["digits"]> =
      selectHumanDigitGoals(body, digits, requested);
    if (selected !== digits) {
      poseBones(body, pose, prepared(), NO_BONES);
      digits = selected;
    }
  }
  let out: IAutoMoviePose = pose;
  for (const digit of HUMAN_POSTURE_DIGITS) {
    const goal: IAutoMovieHumanDigitGoal | undefined = digits[digit];
    if (goal === undefined) continue;
    const workspace: IAutoMoviePoseResolution = prepared();
    const side: AutoMovieHumanSide = digit.startsWith("left")
      ? "left"
      : "right";
    const name: string = digit.slice(side.length);
    const Side: HumanSideLabel = side === "left" ? "Left" : "Right";
    const surface: string = goal.surface === "tip" ? "Tip" : "Pad";
    const region: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[
        `${name.toLowerCase()}${surface}${Side}` as AutoMovieHumanoidRegion
      ];

    // A goal on a bone is read in that bone's posed frame.
    const world: IFittedWorld =
      goal.on === undefined
        ? goal
        : carryHumanDigitGoal(body, out, goal.on, goal, workspace);
    const result: IAutoMovieFitDigitToTarget.IResult =
      AutoMovieEngineKinematics.fitDigitToTarget({
        skeleton: body.skeleton,
        pose: out,
        topology: body.topology,
        prepared: workspace,
        rig: body.poseResolution,
        bones: readHumanDigitBones(side, name),
        effector: {
          bone: region.bone,
          point: region.point,
          normal: region.normal,
        },
        target: world.point,
        ...(world.normal === undefined
          ? {}
          : {
              normal: AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.normalize(world.normal),
                -1,
              ),
              // A sliding pad meets the face's plane and facing first.
              ...(goal.slide === true ? { plane: true } : {}),
            }),
        ...(name === "Thumb" ? {} : { coupling: HUMAN_DIGIT_COUPLING }),
        // A goal in free space is eased short near the digit's full reach,
        // where a joint's rate per millimetre has no bound; a goal on a bone
        // is a contact, which is met or it is no contact, so it is not eased.
        ...(goal.on === undefined && goal.contact !== true
          ? { rate: RATE }
          : {}),
        jointAxes: AutoMovieEngineHumanoidJointAxes,
        restFrames: AutoMovieEngineHumanoidRestFrame,
      });
    out = {
      ...out,
      joints: out.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose =>
          result.joints.find(
            (fitted: IAutoMovieJointPose): boolean => fitted.bone === j.bone,
          ) ?? j,
      ),
    };
  }
  return out;
}

/*
 * A digit goal's point and facing in the world.
 */
interface IFittedWorld {
  point: IAutoMovieVector3;
  normal?: IAutoMovieVector3;
}

/*
 * The radial extension rate soft IK is derived for, degrees per metre: 5
 * degrees per millimetre, third acceptance line (`fitDigitToTarget`'s `rate`).
 * The target is eased only near full extension, with the distance traded away
 * left in the residual; a goal on a bone, a contact, is not eased.
 */
const RATE: number = 5000;

/*
 * Ordered clinical admission with no unobserved output frames or numerical
 * digit solve.
 */
const NO_BONES: ReadonlySet<AutoMovieHumanoidBone> = new Set();
