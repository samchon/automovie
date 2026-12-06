import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePose,
} from "@automovie/interface";
import { prepareEncodeHumanArm } from "../../../../../../packages/motions/src/internal/arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmFrame } from "../../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmFrame";
import { prepareHumanArmSetup } from "../../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareResolveHumanArmChain } from "../../../../../../packages/motions/src/internal/arm-placement/prepareResolveHumanArmChain";
import { motionHumanBody } from "../../human/motionHumanBody";
import type { IProblem as IHumanArmTrajectoryProblem } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IProblem";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";

/** A stationary shoulder with authored one-arm poses and wrist sites. */
export function syntheticArmPath(
  times: readonly number[],
  side: AutoMovieHumanSide = "right",
): {
  problem: IHumanArmTrajectoryProblem;
  coordinates: ReturnType<typeof prepareEncodeHumanArm>;
  frame: ReturnType<ReturnType<typeof prepareResolveHumanArmChain>>;
  site: (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
  ) => IHumanArmTrajectoryModelSite;
} {
  const body = motionHumanBody("m-average");
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const base = { pose, others: [] };
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [0, 25, 0],
    lower: [85, 0, -25],
    hand: [0, 10, 0],
  };
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(
    body,
    side,
  );
  const coordinates = prepareEncodeHumanArm(setup);
  const frame = prepareResolveHumanArmChain(setup)(
    prepareHumanArmFrame(setup, true)(base),
  );
  return {
    problem: {
      body,
      times,
      bases: times.map(() => base),
      arms: [{ side, rest, sites: [] }],
      ratio: (seconds: number): number =>
        Math.max(0, Math.min(1, (seconds - times[0]!) / (times[1]! - times[0]!))),
    },
    coordinates,
    frame,
    site(
      arm: IAutoMovieMotionHumanArmClearance.IArm,
    ): IHumanArmTrajectoryModelSite {
      const placed = frame(coordinates(arm));
      return {
        point: placed.wrist,
        contact: { x: 0, y: 0, z: 0 },
        rotation: placed.hand,
        disc: 0.001,
      };
    },
  };
}
