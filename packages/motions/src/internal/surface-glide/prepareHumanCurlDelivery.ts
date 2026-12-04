import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanActionPlan,
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanSurfaceGlide } from "./prepareHumanSurfaceGlide";
import { SURFACE_GLIDE_BRAKE } from "./SURFACE_GLIDE_BRAKE";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { preparePivotSurfaceFoot } from "./preparePivotSurfaceFoot";
import { ICE_GLIDE_UP } from "./ICE_GLIDE_UP";
import { shiftIceGlideGoal } from "./shiftIceGlideGoal";

/**
 * Bring a flat-foot curler into a low delivery on a straight glide.
 * Parameter context: The lead side, trailing shoe and pelvis drop.
 * Returns: The straight glide with a distinct forefoot and loaded sole.
 */
export function prepareHumanCurlDelivery(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ICurlDeliveryParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, params }: typeof context = context;
  const base: IAutoMovieMotionHumanActionPlan =
    prepareHumanSurfaceGlide(context);
  const leg: number = body.measure.thigh + body.measure.shank;
  AutoMovieMotionHumanRefusal.Bound.within(
    "drop",
    params.drop,
    0,
    leg,
    "m",
    "minimum",
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "trail",
    params.trail,
    0,
    leg,
    "m",
    "minimum",
  );
  // The toes extend by the heel's rise to stay on the ice, so the rise is
  // bounded by the toes' own extension.
  AutoMovieMotionHumanRefusal.Bound.within(
    "heel",
    params.heel,
    0,
    prepareHumanRangeLimit(params.lead === "left" ? "rightToes" : "leftToes")(
      "flexion",
    ) ?? 90,
    "deg",
    "minimum",
  );
  const side: AutoMovieHumanSide = params.lead === "left" ? "right" : "left";
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "ball",
  )();
  const pivot: (
    goal: IAutoMovieHumanLimbGoal,
    degrees: number,
  ) => IAutoMovieHumanLimbGoal = preparePivotSurfaceFoot(ball, CROSS);
  const leadsLeft: boolean = params.lead === "left";
  const stopped: boolean = params.stop === true;
  const turnUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(ICE_GLIDE_UP);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    ...base,
    events: [...base.events, { name: "delivery", time: CURL_DELIVERY * base.end }].sort(
      (left: IAutoMovieMotionEvent, right: IAutoMovieMotionEvent): number =>
        left.time - right.time,
    ),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = base.posture(t);
      const ratio: number = t / base.end;
      const set: number =
        share(ratio / CURL_SET) *
        (stopped
          ? 1 -
            share(
              (ratio - 1 + SURFACE_GLIDE_BRAKE) / SURFACE_GLIDE_BRAKE,
            )
          : 1);
      const facing: IAutoMovieQuaternion = turnUp(posture.yaw);
      const back: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        facing,
        {
          x: 0,
          y: 0,
          z: -params.trail * set,
        },
      );
      const ahead: IAutoMovieHumanLimbGoal = shiftIceGlideGoal(
        leadsLeft ? posture.limbs.leftLeg! : posture.limbs.rightLeg!,
        AutoMovieEngineVector3.scale(back, -1),
      );
      const behind: IAutoMovieHumanLimbGoal = shiftIceGlideGoal(
        pivot(
          leadsLeft ? posture.limbs.rightLeg! : posture.limbs.leftLeg!,
          params.heel * set,
        ),
        back,
      );
      // The trailing shoe's heel rises about its ball; its toes extend
      // by as much, so they lie on the ice ahead of the ball instead of
      // dipping into it.
      const lifted: readonly [number, number, number] = [
        params.heel * set,
        0,
        0,
      ];
      return {
        ...posture,
        root: { ...posture.root, y: posture.root.y - params.drop * set },
        joints: {
          ...posture.joints,
          ...(leadsLeft ? { rightToes: lifted } : { leftToes: lifted }),
        },
        limbs: {
          ...posture.limbs,
          ...(leadsLeft
            ? { leftLeg: ahead, rightLeg: behind }
            : { rightLeg: ahead, leftLeg: behind }),
        },
      };
    },
  };
}

const CROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * Share of a curling delivery spent lowering into the slide (provisional
 * staging; the cited study gives the stance, not its timing).
 */
const CURL_SET: number = 0.3;

/**
 * Share of a curling delivery at which its `delivery` event is named, mid-slide
 * (provisional staging).
 */
const CURL_DELIVERY: number = 0.5;
