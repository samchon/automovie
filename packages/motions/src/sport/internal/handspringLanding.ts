import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandspring,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { JUMP_ABSORB } from "../../internal/jump/JUMP_ABSORB";
import { JUMP_RISE } from "../../internal/jump/JUMP_RISE";
import { STAND_TOE_OUT } from "../../internal/foot-support/STAND_TOE_OUT";
import { exerciseKeyPosed } from "../../internal/exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyBlend } from "../../internal/exercise-keys/prepareExerciseKeyBlend";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { prepareStrikingTrunkBones } from "../../internal/striking-body/prepareStrikingTrunkBones";

/*
 * Prepare the planted recovery from a handspring's touchdown posture.
 * Parameter input: The displayed flight, entry feet and landing surface.
 * Returns: The lowered posture at the seconds since touchdown, with optional
 * synchronous FK resolution.
 * When either foot is outside a supplied landing
 * surface.
 */
export function handspringLanding(
  input: IHandspringLanding,
): (t: number) => IAutoMovieMotionHumanPosture {
  const {
    body,
    standing,
    entered,
    footBones,
    landingSurface,
    riseOfMat,
    yaw,
    flying,
    flight,
    rising,
    land,
  } = input;

  // The landing: feet where they came down, the root carrying the
  // touchdown's velocity out to the standing place over them.
  const touched: IAutoMovieMotionHumanPosture = flying(flight);
  const shown: IAutoMovieResolvedBones = prepareStrikingTrunkBones(
    body,
    footBones,
  )(touched);
  const landed: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: shown[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
    right: shown[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
  };
  if (landingSurface !== undefined) {
    landingSurface.within(landed.left);
    landingSurface.within(landed.right);
  }
  const rootDown: IAutoMovieVector3 = touched.root;
  const rootSpeed: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(rootDown, flying(flight - 1e-3).root),
    1e3,
  );
  const stoodFeet: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    entered[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
    entered[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
  )(0.5);
  const rootUp: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.prepareLerp(landed.left, landed.right)(0.5),
      AutoMovieEngineVector3.subtract(standing.root, stoodFeet),
    ),
    y: standing.root.y + riseOfMat,
  };
  const forward: IAutoMovieVector3 = {
    x: Math.sin((yaw * Math.PI) / 180),
    y: 0,
    z: Math.cos((yaw * Math.PI) / 180),
  };
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
    leftLeg: {
      point: landed.left,
      rotation: HumanFootRotation(yaw + STAND_TOE_OUT, 0),
      bend: AutoMovieEngineVector3.add(landed.left, {
        x: forward.x,
        y: body.measure.hipHeight / 2,
        z: forward.z,
      }),
      planted: true,
    },
    rightLeg: {
      point: landed.right,
      rotation: HumanFootRotation(yaw - STAND_TOE_OUT, 0),
      bend: AutoMovieEngineVector3.add(landed.right, {
        x: forward.x,
        y: body.measure.hipHeight / 2,
        z: forward.z,
      }),
      planted: true,
    },
  };
  const span: number = JUMP_ABSORB + JUMP_RISE;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const carried = AutoMovieEngineMotionSampling.prepareCarriedRate(span);
  const rootAt = AutoMovieEngineVector3.prepareLerp(rootDown, rootUp);
  const lower = prepareLowerHumanPosture(body)();
  return (t: number): IAutoMovieMotionHumanPosture => {
    const u: number = share(t / span);
    const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rootAt(u),
      AutoMovieEngineVector3.scale(rootSpeed, carried(t)),
    );
    return lower({
      ...exerciseKeyPosed(rising(u), yaw),
      // The same tip as the flight's, written below a whole turn so the
      // landing ends at 0 and the next action does not unwind a turn.
      pitch: (land - 360) * (1 - u),
      root,
      limbs,
    });
  };
}

/*
 * The observed entry, flight and planted recovery inputs for a floor handspring
 * or vault.
 */
interface IHandspringLanding {
  /*
   * The performer.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The entry stand used to restore the standing root.
   */
  standing: IAutoMovieMotionHumanPosture;

  /*
   * Entry ankle positions in world metres.
   */
  entered: IAutoMovieResolvedBones;

  /*
   * The same two foot bones demanded by the entry observation.
   */
  footBones: readonly AutoMovieHumanoidBone[];

  /*
   * An optional landing surface whose extents both feet must satisfy.
   */
  landingSurface: IAutoMovieMotionHumanHandspring.ISurface | undefined;

  /*
   * Landing elevation relative to the entry ground, metres.
   */
  riseOfMat: number;

  /*
   * The landing heading, degrees.
   */
  yaw: number;

  /*
   * The flight posture at seconds since hand release.
   */
  flying: (t: number) => IAutoMovieMotionHumanPosture;

  /*
   * The flight duration from hand release to touchdown, seconds.
   */
  flight: number;

  /*
   * The arch-to-stand articulation at eased recovery share.
   */
  rising: ReturnType<typeof prepareExerciseKeyBlend>;

  /*
   * The unwrapped touchdown pitch, degrees.
   */
  land: number;
}
