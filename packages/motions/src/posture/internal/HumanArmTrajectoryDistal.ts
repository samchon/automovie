import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMotionDistalTwist,
  AutoMovieEngineMotionJointProjection,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/*
 * Project the desired world hand rotation across native forearm pronation and
 * wrist axes, writing their clinical coordinates into the trial arm.
 */
export function HumanArmTrajectoryDistal(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  upper: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
  c: number[],
): void {
  const fixed: IFixed = prepared(setup);
  // Pronation belongs to the forearm. Assigning all the axial turn
  // to the wrist would reject even the first small approach step.
  const split: ReturnType<
    typeof AutoMovieEngineMotionDistalTwist.withProjection
  > = AutoMovieEngineMotionDistalTwist.withProjection({
    joint: {
      bone: setup.bones.lower,
      flexion: c[3]!,
      abduction: c[4]!,
      twist: c[5]!,
    },
    effector: {
      bone: setup.bones.hand,
      flexion: c[6]!,
      abduction: c[7]!,
      twist: c[8]!,
    },
    above: AutoMovieEngineQuaternion.multiply(upper, setup.rest.lower.rotation),
    lowerBasis: fixed.lowerBasis,
    lowerFrame: AutoMovieEngineHumanoidRestFrame[setup.bones.lower],
    effectorRest: setup.rest.hand.rotation,
    effectorRestInverse: fixed.effectorRestInverse,
    effectorBasis: fixed.effectorBasis,
    effectorFrame: AutoMovieEngineHumanoidRestFrame[setup.bones.hand],
    rotation: hand,
    skeleton: setup.body.skeleton,
    clamps: fixed.clamps,
    projectEffector: fixed.project,
    projectEffectorWithQuaternion: fixed.project.withQuaternion,
    composeLower: fixed.composeLower,
    preparedEffector: fixed.effector,
  });
  // A null clinical axis contributes the rest rotation in
  // AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis. The arm chart stores clinical degrees,
  // so its representation of that same rotation is the frame neutral.
  c[5] =
    split.joint.twist ??
    AutoMovieEngineHumanoidRestFrame[setup.bones.lower]?.twist?.neutral ??
    0;
  c[6] =
    split.projection.joint.flexion ??
    AutoMovieEngineHumanoidRestFrame[setup.bones.hand]?.flexion?.neutral ??
    0;
  c[7] =
    split.projection.joint.abduction ??
    AutoMovieEngineHumanoidRestFrame[setup.bones.hand]?.abduction?.neutral ??
    0;
  c[8] =
    split.projection.joint.twist ??
    AutoMovieEngineHumanoidRestFrame[setup.bones.hand]?.twist?.neutral ??
    0;
}

/*
 * What every distal solve of one arm setup reads unchanged: the two bases, the
 * joints' clamps, the hand's projector and its fixed rest readings, and the
 * forearm's composer. Each is what the solve would otherwise prepare afresh on
 * each call from the same setup (`AutoMovieEngineMotionDistalTwist.IProps`),
 * so sharing them across a contact circle's candidates changes no reading.
 */
interface IFixed {
  /*
   * The forearm's admitted basis.
   */
  lowerBasis: IAutoMovieJointAxes;

  /*
   * The hand's admitted basis.
   */
  effectorBasis: IAutoMovieJointAxes;

  /*
   * The inverse of the hand's rest rotation.
   */
  effectorRestInverse: IAutoMovieQuaternion;

  /*
   * The forearm's and the hand's clamps on the body's skeleton.
   */
  clamps: NonNullable<AutoMovieEngineMotionDistalTwist.IProps["clamps"]>;

  /*
   * The hand's projection onto its range.
   */
  project: AutoMovieEngineMotionJointProjection.IProjector;

  /*
   * The forearm's composition on its basis.
   */
  composeLower: ReturnType<
    typeof AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis
  >;

  /*
   * The hand's fixed rest readings.
   */
  effector: AutoMovieEngineMotionDistalTwist.IPrepared;
}

/*
 * Each setup's fixed readings, prepared at its first distal solve. A setup is
 * immutable for its operation, so its readings live as long as it does.
 */
const FIXED: WeakMap<IAutoMovieMotionHumanArmGeometry.ISetup, IFixed> =
  new WeakMap();

/*
 * The setup's fixed readings, as the solve prepares them when none is given.
 */
function prepared(setup: IAutoMovieMotionHumanArmGeometry.ISetup): IFixed {
  const known: IFixed | undefined = FIXED.get(setup);
  if (known !== undefined) return known;
  const lowerBasis: IAutoMovieJointAxes = setup.basis(
    setup.bones.lower,
    "contact transport forearm",
  );
  const effectorBasis: IAutoMovieJointAxes = setup.basis(
    setup.bones.hand,
    "contact transport wrist",
  );
  const skeleton: IAutoMovieMotionHumanArmGeometry.ISetup["body"]["skeleton"] =
    setup.body.skeleton;
  const effectorClamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    AutoMovieEngineKinematics.clampJointToSkeletonOf(
      setup.bones.hand,
      skeleton,
    );
  const fixed: IFixed = {
    lowerBasis,
    effectorBasis,
    effectorRestInverse: AutoMovieEngineQuaternion.inverse(
      setup.rest.hand.rotation,
    ),
    clamps: {
      lower: AutoMovieEngineKinematics.clampJointToSkeletonOf(
        setup.bones.lower,
        skeleton,
      ),
      effector: effectorClamp,
    },
    project: AutoMovieEngineMotionJointProjection.prepare({
      domain: {
        bone: setup.bones.hand,
        constraint: AutoMovieEngineKinematics.getConstraint(
          setup.bones.hand,
          skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === setup.bones.hand,
          )?.constraint ?? null,
        ),
      },
      basis: effectorBasis,
      frame: AutoMovieEngineHumanoidRestFrame[setup.bones.hand],
      clamp: effectorClamp,
    }),
    composeLower:
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        lowerBasis,
        AutoMovieEngineHumanoidRestFrame[setup.bones.lower],
      ),
    effector: AutoMovieEngineMotionDistalTwist.prepare({
      effectorRest: setup.rest.hand.rotation,
      effectorBasis,
      effectorFrame: AutoMovieEngineHumanoidRestFrame[setup.bones.hand],
    }),
  };
  FIXED.set(setup, fixed);
  return fixed;
}
