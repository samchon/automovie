import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadHumanArmJointRotation } from "./readHumanArmJointRotation";
import { prepareSolveHumanArmShoulder } from "./solveHumanArmShoulder";

/*
 * Parent-first arm-chain forward kinematics for one set of coordinates.
 * Parameter setup: The unchanged arm rig metadata.
 * Returns: The stage of the current parent frame and optional completed
 * same-frame shoulder point. Its reader gives the nine arm coordinates' fresh
 * world joint positions and segment rotations, without probes.
 */
export function prepareResolveHumanArmChain(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
) => (
  c: readonly number[],
) => Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes"> {
  const rest: IAutoMovieMotionHumanArmGeometry.ISetup["rest"] = setup.rest;
  const shoulder = prepareSolveHumanArmShoulder(setup);
  const lower = prepareReadHumanArmJointRotation(setup, setup.bones.lower);
  const hand = prepareReadHumanArmJointRotation(setup, setup.bones.hand);
  return (at: IAutoMovieMotionHumanArmGeometry.IFrame) => {
    const parent: IAutoMovieMotionHumanArmGeometry.IFrame["parent"] = at.parent;
    const origin: IAutoMovieVector3 =
      at.shoulder === undefined
        ? AutoMovieEngineVector3.add(
            parent.position,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              rest.upper.translation,
            ),
          )
        : at.shoulder;
    return (
      c: readonly number[],
    ): Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes"> => {
      const wu: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        AutoMovieEngineQuaternion.multiply(rest.upper.rotation, shoulder(c)),
      );
      const pu: IAutoMovieVector3 = { x: origin.x, y: origin.y, z: origin.z };
      const wl: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        wu,
        AutoMovieEngineQuaternion.multiply(
          rest.lower.rotation,
          lower([c[3]!, c[4]!, c[5]!]),
        ),
      );
      const pl: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pu,
        AutoMovieEngineQuaternion.rotateVector(wu, rest.lower.translation),
      );
      const wh: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        wl,
        AutoMovieEngineQuaternion.multiply(
          rest.hand.rotation,
          hand([c[6]!, c[7]!, c[8]!]),
        ),
      );
      const ph: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pl,
        AutoMovieEngineQuaternion.rotateVector(wl, rest.hand.translation),
      );
      return {
        shoulder: pu,
        elbow: pl,
        upper: wu,
        lower: wl,
        wrist: ph,
        hand: wh,
      };
    };
  };
}
