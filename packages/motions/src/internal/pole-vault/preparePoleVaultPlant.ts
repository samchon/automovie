import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { prepareFrozen as gymnasticsFlightPrepareFrozen } from "../airborne-motion/gymnastics-flight/prepareFrozen";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { requested as prepareGymnasticsFrameRequested } from "../gymnastics-support/prepare-gymnastics-frame/requested";

/**
 * Fit the pole end to the floor with the vault's original wrist-height
 * secant corrections.
 *
 *   Every actual trial keeps its full source solve, original frozen-view
 *   re-admission and actual grip observation.
 *
 * @param props The unchanged body/model, held hand, pole-end offset in its
 *   grip frame, initial wrist height, original correction count and
 *   synchronous raw writer of each tried height. The writer must not retain
 *   either borrowed workspace.
 * @returns The final frozen posture, actual pole tip/grip points and world
 *   COM, all in world metres except the posture's clinical degrees. No
 *   workspace or canonical trial pose escapes.
 */
export function preparePoleVaultPlant(
  props: IPreparePoleVaultPlantProps,
): IPreparePoleVaultPlantResult {
  const projection: IAutoMovieMotionHumanPosture.Projection =
    props.body.projection;
  const readGrip: IHumanPoseBones = preparePoseBones(
    props.body,
    humanHandFrameBones(props.body, props.side, "grip"),
  );
  const freeze: ReturnType<typeof gymnasticsFlightPrepareFrozen> =
    gymnasticsFlightPrepareFrozen(props.body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(props.body);
  const gripFrame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(props.body, props.side, "grip");
  function trial(height: number): ITrial {
    const posture: IAutoMovieMotionHumanPosture = freeze(
      props.posture(height, projection),
    );
    const pose: IAutoMoviePose = resolve(posture).pose;
    return { posture, pose, bones: readGrip(pose) };
  }
  const hand: number =
    props.side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  function endOf(bones: ITrial["bones"]): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      gripFrame(bones).point,
      AutoMovieEngineQuaternion.rotateVector(
        bones[hand]!.worldRotation,
        props.end,
      ),
    );
  }
  let height: number = props.height;
  let shown: ITrial = trial(height);
  let last: IPreparePoleVaultPlantLast | undefined;
  for (let pass: number = 0; pass < props.passes; pass++) {
    const miss: number = endOf(shown.bones).y;
    if (Math.abs(miss) <= 1e-3) break;
    const slope: number =
      last === undefined || Math.abs(miss - last.miss) < 1e-9
        ? 1
        : (miss - last.miss) / (height - last.y);
    last = { y: height, miss };
    height = height - miss / slope;
    shown = trial(height);
  }
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    props.body,
    prepareGymnasticsFrameRequested([], props.model),
  )(shown.pose);
  return {
    height,
    posture: shown.posture,
    tip: endOf(shown.bones),
    grip: gripFrame(shown.bones).point,
    centre: AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      props.model,
    )(bones),
  };
}

/**
 * The record of `IPreparePoleVaultPlantLast`'s site.
 */
type IPreparePoleVaultPlantLast = { y: number; miss: number };

/**
 * The record of `IPreparePoleVaultPlantResult`'s site.
 */
type IPreparePoleVaultPlantResult = {
  height: number;
  posture: IAutoMovieMotionHumanPosture;
  tip: IAutoMovieVector3;
  grip: IAutoMovieVector3;
  centre: IAutoMovieVector3;
};

/**
 * The record of `IPreparePoleVaultPlantProps`'s site.
 */
type IPreparePoleVaultPlantProps = {
  body: IAutoMovieMotionHumanBody;
  model: IAutoMovieResolveCenterOfMass.IModel;
  side: AutoMovieHumanSide;
  end: IAutoMovieVector3;
  height: number;
  passes: number;
  posture: (
    height: number,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture;
};

/**
 * One actual frozen raw view, its independently admitted canonical pose and
 * fresh grip frames.
 */
interface ITrial {
  /**
   * The original limb-goal-free clinical view.
   */
  posture: IAutoMovieMotionHumanPosture;
  /**
   * Actual canonical re-admission of that view, preserving the original plant
   * pipeline.
   */
  pose: IAutoMoviePose;
  /**
   * Only actual grip/hand frames; canonical ancestry is handled by the body
   * producer.
   */
  bones: IAutoMovieResolvedBones;
}
