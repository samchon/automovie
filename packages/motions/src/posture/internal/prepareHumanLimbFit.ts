import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";

/*
 * Prepare a limb's unchanged source pose, clinical mappings, reference and
 * clearance for every target of one contact re-aim operation. The caller keeps
 * these inputs fixed and releases the workspace when that fit ends. The
 * workspace is placed by the caller's plant, whose chain carries the body's
 * rig-only readers of the limb when it was placed from the body's chain
 * constants (`placeChainPlant`).
 */
export function prepareHumanLimbFit(
  body: IAutoMovieMotionHumanBody,
  chain: IAutoMoviePlantChain,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  obstruction?: IAutoMovieFitChainToTargetProps["obstruction"],
  near?: IAutoMovieSwivelNear,
  readAuthored?: AutoMovieEngineMotionKinematics.ISeededChainReadAuthored,
  plant?: AutoMovieEngineMotionKinematics.ISeededChainPlantReader,
) => AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  const hand: boolean =
    chain.effector === "leftHand" || chain.effector === "rightHand";
  const side: AutoMovieHumanSide =
    chain.upper === "leftUpperArm" || chain.upper === "leftUpperLeg"
      ? "left"
      : "right";
  const upper = prepareAngles(chain.upper);
  const lower = prepareAngles(chain.lower);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    obstruction?: IAutoMovieFitChainToTargetProps["obstruction"],
    near?: IAutoMovieSwivelNear,
    readAuthored?: AutoMovieEngineMotionKinematics.ISeededChainReadAuthored,
    plant?: AutoMovieEngineMotionKinematics.ISeededChainPlantReader,
  ): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace => {
    // A continued fit keeps its seed's basin. An uncontinued arm may instead
    // rank its own legal swivels by the same joint strain as Bend.solve.
    const strain: ReturnType<typeof AutoMovieMotionHumanBend.strainOf> =
      goal.elbow === "strain" && near === undefined && hand
        ? AutoMovieMotionHumanBend.strainOf({
            body,
            side,
            rotation: goal.rotation,
          })
        : null;
    const source: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
      skeleton: body.skeleton,
      pose,
      chain,
      bend: goal.bend,
      ...(goal.rotation === undefined ? {} : { effectorRotation: goal.rotation }),
      ...(obstruction === undefined ? {} : { obstruction }),
      ...(near === undefined ? {} : { near }),
      ...(strain === null ? {} : { strain }),
      // A bend the law's own elbow search placed is searched from, not again.
      ...(goal.elbow === "placed" ? { placed: true } : {}),

      // A reference of no weight decides nothing and remains absent, as in
      // the one-shot fit. Its root and non-chain pose never replace the source.
      ...(goal.reference === undefined || goal.reference.weight === 0
        ? {}
        : {
            ...(goal.reference.weight === undefined
              ? {}
              : { referenceWeight: goal.reference.weight }),
            referencePose: {
              ...pose,
              joints: [
                upper(goal.reference.upper),
                lower(goal.reference.lower),
              ],
            },
          }),
      topology: body.topology,
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    };
    return AutoMovieEngineMotionKinematics.prepareSeededChainFit(
      source,
      readAuthored,
      body.poseResolution,
      plant,
    );
  };
}

/*
 * A bone's record at the current clinical reference in degrees.
 */
function prepareAngles(
  bone: AutoMovieHumanoidBone,
): (of: readonly [number, number, number]) => IAutoMovieJointPose {
  return (of: readonly [number, number, number]): IAutoMovieJointPose => ({
    bone,
    flexion: of[0],
    abduction: of[1],
    twist: of[2],
  });
}
