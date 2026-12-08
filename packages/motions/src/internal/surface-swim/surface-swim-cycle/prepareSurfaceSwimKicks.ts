import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import type { ISurfaceSwimKick } from "./ISurfaceSwimKick";
import { prepareSurfaceSwimPhase } from "./prepareSurfaceSwimPhase";

/** The legs' kicks, by joint angles with their goals released. */
export function prepareSurfaceSwimKicks(
  prone: boolean,
  duration: number,
  period: number,
  extent: number,
): IAutoMovieMotionHumanPrimitive[] {
  const kicks: number = prone ? 6 : 2;
  const turn: number = 2 * Math.PI * (kicks / 2);
  const hip: number = prone ? 0 : 30;
  const knee: number = prone ? 15 : 60;
  const ankle: number = prone ? -40 : 0;
  function prepareKick(offset: number): (t: number) => ISurfaceSwimKick {
    const phase: (t: number) => number = prepareSurfaceSwimPhase(
      period,
      offset,
    );
    return (t: number): ISurfaceSwimKick => {
      const k: number = Math.sin(turn * phase(t));
      return {
        upper: [hip + 15 * k * extent, 0, 0],
        lower: [knee + 15 * Math.max(0, k), 0, 0],
        foot: [ankle, 0, 0],
      };
    };
  }
  const left: (t: number) => ISurfaceSwimKick = prepareKick(0);
  const right: (t: number) => ISurfaceSwimKick = prepareKick(1 / kicks);
  return [
    {
      channels: ["leftLeg"],
      reads: ["leftLeg"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const { upper, lower, foot }: ISurfaceSwimKick = left(t);
        const { leftLeg: _leftLeg, ...limbs } = posture.limbs;
        return {
          ...posture,
          limbs,
          joints: {
            ...posture.joints,
            leftUpperLeg: upper,
            leftLowerLeg: lower,
            leftFoot: foot,
          },
        };
      },
    },
    {
      channels: ["rightLeg"],
      reads: ["rightLeg"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const { upper, lower, foot }: ISurfaceSwimKick = right(t);
        const { rightLeg: _rightLeg, ...limbs } = posture.limbs;
        return {
          ...posture,
          limbs,
          joints: {
            ...posture.joints,
            rightUpperLeg: upper,
            rightLowerLeg: lower,
            rightFoot: foot,
          },
        };
      },
    },
  ];
}
