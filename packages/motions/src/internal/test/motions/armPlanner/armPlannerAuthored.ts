import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareEncodeHumanArm } from "../../../arm-placement/prepareEncodeHumanArm";
import { prepareResolveHumanArmChain } from "../../../arm-placement/prepareResolveHumanArmChain";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../arm-trajectory/human-arm-trajectory-model/ISite";
import type { IHumanArmBase } from "../../../arm-trajectory/kinematics/IHumanArmBase";
import { prepareHumanArmFrame } from "../../../arm-trajectory/kinematics/prepareHumanArmFrame";
import { prepareHumanArmSetup } from "../../../arm-trajectory/kinematics/prepareHumanArmSetup";

/** One canonical shoulder, read on either a fixed or translating base. */
export function armPlannerAuthored(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  alone = true,
): {
  setup: IAutoMovieMotionHumanArmGeometry.ISetup;
  base: (offset?: IAutoMovieVector3) => IHumanArmBase;
  place: (
    at: IHumanArmBase,
  ) => ReturnType<ReturnType<typeof prepareResolveHumanArmChain>>;
  encode: ReturnType<typeof prepareEncodeHumanArm>;
} {
  const setup = prepareHumanArmSetup(body, side);
  const frame = prepareHumanArmFrame(setup, alone);
  const chain = prepareResolveHumanArmChain(setup);
  return {
    setup,
    base(offset?: IAutoMovieVector3): IHumanArmBase {
      const pose: IAutoMoviePose = {
        skeleton: body.skeleton.id,
        root:
          offset === undefined
            ? null
            : AutoMovieGeometryTransform.of(
                offset,
                AutoMovieGeometryQuaternion.identity(),
              ),
        joints: [],
      };
      return { pose, others: [] };
    },
    place: (at: IHumanArmBase) => chain(frame(at)),
    encode: prepareEncodeHumanArm(setup),
  };
}

/** Build wrist targets and compare forearm clearance for authored arm fixtures. */
export namespace armPlannerAuthored {
  /** A one-centimetre wrist cue derived from an independently authored pose. */
  export function wristSite(
    arm: ReturnType<typeof armPlannerAuthored>,
    base: IHumanArmBase,
    target: IAutoMovieMotionHumanArmClearance.IArm,
  ): IHumanArmTrajectoryModelSite {
    const placed = arm.place(base)(arm.encode(target));
    return {
      point: placed.wrist,
      rotation: placed.hand,
      contact: { x: 0, y: 0, z: 0 },
      disc: 0.01,
    };
  }

  /** The distance from a sphere centre to the forearm axis, in metres. */
  export function forearmDistance(
    { elbow, wrist }: Pick<
      IAutoMovieMotionHumanArmGeometry.IPlaced,
      "elbow" | "wrist"
    >,
    centre: IAutoMovieVector3,
  ): number {
    const vector = AutoMovieGeometryVector3.subtract(wrist, elbow);
    const offset = AutoMovieGeometryVector3.subtract(centre, elbow);
    const along = Math.max(
      0,
      Math.min(
        1,
        AutoMovieGeometryVector3.dot(vector, offset) /
          AutoMovieGeometryVector3.dot(vector, vector),
      ),
    );
    return AutoMovieGeometryVector3.distance(
      centre,
      AutoMovieGeometryVector3.add(
        elbow,
        AutoMovieGeometryVector3.scale(vector, along),
      ),
    );
  }
}
