import type {
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanArmAngles,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { prepareHumanHandSurface } from "../hand-kinematics/prepareHumanHandSurface";
import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanPlacedWrist } from "../body-placement/prepareHumanPlacedWrist";
import { humanPlacedArm } from "../arm-trajectory/humanPlacedArm";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * The two arms' primitives.
 * Parameter props: The body, the stretched side, the stretch's seconds, each
 * arm's resting angles, the weight over time and the entry heading.
 * Returns: The primitives.
 */
export function stretchCrossBodyArms(props: IArmsProps): IAutoMovieMotionHumanPrimitive[] {
  const { body, side, rest, weight, forward, yaw } = props;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const sign: number = side === "left" ? 1 : -1;
  const target: IAutoMovieVector3 = {
    x: -sign * 1.2 * m.shoulderHalfWidth,
    y: m.shoulderHeight,
    z: 0.35 * (m.upperArm + m.forearm),
  };
  const shoulderRest: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!;
  const pressure: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    forward,
    m.forearmRadius + m.upperArmRadius,
  );
  const back: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const across: IAutoMovieVector3 = { x: -sign, y: 0, z: 0 };
  // Bind the target geometry once, as Godot's animation mixer binds its
  // track cache before playback. The sampled root still places both points.
  const fixed: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
    origin: { x: 0, y: 0, z: 0 },
    yaw,
  });
  const facing: IAutoMovieVector3 = fixed.direction(back);
  const fingers: IAutoMovieVector3 = fixed.direction(across);
  const palm: ReturnType<ReturnType<typeof humanHandPrepareOffset>> =
    humanHandPrepareOffset(body, side, "palm", "flat")();
  const wrist: ReturnType<typeof prepareHumanHandSurface> =
    prepareHumanHandSurface(
      palm.point,
      prepareAlignHumanHandSurface(palm)({
        normal: facing,
        forward: fingers,
      }),
    );
  const wristOf: ReturnType<typeof prepareHumanPlacedWrist> =
    prepareHumanPlacedWrist(body, side);
  function frame(
    posture: IAutoMovieMotionHumanPosture,
  ): ReturnType<typeof prepareHumanFrame> {
    return Object.is(posture.yaw, yaw)
      ? fixed
      : prepareHumanFrame({ origin: posture.root, yaw: posture.yaw });
  }
  function reach(
    posture: IAutoMovieMotionHumanPosture,
    floor: ReturnType<typeof prepareHumanFrame>,
  ): IAutoMovieVector3 {
    return floor.point(target, {
      x: posture.root.x,
      y: 0,
      z: posture.root.z,
    });
  }
  return [
    ...humanPlacedArm({
      body,
      side,
      start: 0,
      end: props.duration,
      rest: rest(side),
      weight,
      // The wrist, not the palm, is carried past the other shoulder: the
      // palm lies a hand's own reach further across.
      place: (
        posture: IAutoMovieMotionHumanPosture,
      ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
        const floor: ReturnType<typeof prepareHumanFrame> = frame(posture);
        const at: Parameters<typeof wristOf>[0] = {
          point: reach(posture, floor),
          facing: floor === fixed ? { ...facing } : floor.direction(back),
          forward: floor === fixed ? { ...fingers } : floor.direction(across),
        };
        const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          at.point,
          floor === fixed
            ? wrist(at.point).point
            : wristOf(at),
        );
        return { ...at, point: AutoMovieEngineVector3.add(at.point, off) };
      },
      bend: "forward",
    }),
    ...humanPlacedArm({
      body,
      side: other,
      start: 0,
      end: props.duration,
      rest: rest(other),
      weight,
      place: (
        posture: IAutoMovieMotionHumanPosture,
      ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
        const floor: ReturnType<typeof prepareHumanFrame> = frame(posture);
        const shoulder: IAutoMovieVector3 = floor.point(
          shoulderRest,
          posture.root,
        );
        return {
          point: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.prepareLerp(
              reach(posture, floor),
              shoulder,
            )(0.45),
            pressure,
          ),
          facing: floor === fixed ? { ...facing } : floor.direction(back),
        };
      },
      bend: "folded",
    }),
  ];
}

/**
 * The record of `IArmsProps`'s site.
 */
type IArmsProps = {
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  duration: number;
  rest: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanArmAngles.IAngles;
  weight: (t: number) => number;
  forward: IAutoMovieVector3;
  yaw: number;
};
