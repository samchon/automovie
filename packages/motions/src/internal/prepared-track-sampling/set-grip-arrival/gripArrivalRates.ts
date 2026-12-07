import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLayPreparedLimb } from "../prepareLayPreparedLimb";
import { prepareReadPreparedRotation } from "../prepareReadPreparedRotation";
import {
  prepareAssembleHumanPosture,
} from "../../body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanLimb } from "../../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../body-kinematics/prepareReadHumanLimbSeed";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";
import { refuseMovingGrip } from "../../grasp/refuseMovingGrip";
import type { IGripArrivalRates } from "./IGripArrivalRates";
import { refineGripArrivalRates } from "./refineGripArrivalRates";

/** Continue the fixed wrist attitude along its velocity at the closing key. */
export function gripArrivalRates(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  point: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  closed: number,
  step: number,
): IGripArrivalRates {
  const { body } = context;
  const under: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const joint: AutoMovieHumanoidBone =
    track.limb === "leftArm" ? "leftLowerArm" : "rightLowerArm";
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    joint,
  ]);
  const lay: ReturnType<typeof prepareLayPreparedLimb> =
    prepareLayPreparedLimb(body, track);
  const posture: IAutoMovieMotionHumanPosture = under(closed);
  const shown: IAutoMoviePose = assemble(lay(closed, [], posture)).pose;
  const bend: IAutoMovieVector3 =
    bones(shown)[AutoMovieEngineBoneIndex[joint]]!.worldPosition;
  const rotation: IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation)(closed);
  const fit: ReturnType<typeof prepareFitHumanLimb> =
    prepareFitHumanLimb(body, track.limb);
  const goal: IAutoMovieHumanLimbGoal = { point, rotation, bend, touch: true };
  const closure: IAutoMovieSwivelSeed | null =
    prepareReadHumanLimbSeed(body, track.limb)(shown);
  if (closure === null)
    return refuseMovingGrip(closed, "the wrist has no hinged fit at the moving key");
  function at(delta: number, near: IAutoMovieSwivelSeed): IAutoMovieSwivelSeed {
    context.work?.({
      kind: "fit",
      operation: "fitHumanLimb",
      command: "AutoMovieMotionHumanGrip.on",
    });
    const seed: IAutoMovieSwivelSeed | null = fit(
      assemble(under(closed + delta)).pose,
      {
        ...goal,
        point: AutoMovieEngineVector3.addScaled(point, velocity, delta),
      },
      [],
      undefined,
      { ...near, tolerance: AutoMovieEngineRomTolerance },
    ).seed;
    if (seed === null || seed.unreached)
      return refuseMovingGrip(closed, "the wrist cannot keep its attitude through the moving key");
    return seed;
  }
  const before: IAutoMovieSwivelSeed = at(-step, closure);
  const after: IAutoMovieSwivelSeed = at(step, closure);
  const scale: number = Math.PI / (360 * step);
  // The wrist has no axial twist channel. The elbow swivel and forearm
  // twist continue its fixed world attitude while the wrist translates.
  const rates: IGripArrivalRates = {
    swivel: scale * AutoMovieEngineMath.shortestDegrees(
      after.swivel - before.swivel,
    ),
    twist: scale * AutoMovieEngineMath.shortestDegrees(
      (after.twist ?? 0) - (before.twist ?? 0),
    ),
  };
  return refineGripArrivalRates(
    context,
    track,
    under,
    point,
    rotation,
    velocity,
    closed,
    step,
    rates,
  );
}
