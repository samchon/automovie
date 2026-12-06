import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanArmBase } from "../../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmBase";
import { prepareEncodeHumanArm } from "../../../../../../packages/motions/src/internal/arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmFrame } from "../../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmFrame";
import { prepareHumanArmSetup } from "../../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareResolveHumanArmChain } from "../../../../../../packages/motions/src/internal/arm-placement/prepareResolveHumanArmChain";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";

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
            : AutoMovieEngineTransform.of(
                offset,
                AutoMovieEngineQuaternion.identity(),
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
    const vector = AutoMovieEngineVector3.subtract(wrist, elbow);
    const offset = AutoMovieEngineVector3.subtract(centre, elbow);
    const along = Math.max(
      0,
      Math.min(
        1,
        AutoMovieEngineVector3.dot(vector, offset) /
          AutoMovieEngineVector3.dot(vector, vector),
      ),
    );
    return AutoMovieEngineVector3.distance(
      centre,
      AutoMovieEngineVector3.add(
        elbow,
        AutoMovieEngineVector3.scale(vector, along),
      ),
    );
  }
}
