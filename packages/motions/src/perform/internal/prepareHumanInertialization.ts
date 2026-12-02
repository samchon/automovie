import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieMotionSampleSide,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseRig,
  IAutoMoviePoseState,
} from "@automovie/interface";

import { HumanSegmentClock } from "./HumanSegmentClock";

/*
 * A one-sided shown-pose state: the instant is fitted on its own; its rate
 * samples continue that instant's fits to the tolerance an inertialization of
 * `duration` asks (`AutoMovieEngineMotionSampling.samplePoseVelocityTolerance`).
 *
 * Follows Bollo (Inertialization: High-Performance Animation Transitions in
 * Gears of War, GDC 2018).
 */
export function prepareContinueHumanFrame(
  read: (
    t: number,
    near?: IAutoMovieMotionHumanComposed.INear,
  ) => IAutoMovieMotionHumanComposed.IShown,
  posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  side: AutoMovieMotionSampleSide,
  rig: IAutoMoviePoseRig,
): (t: number, duration: number) => prepareContinueHumanFrame.IContinued {
  const step: number = HumanSegmentClock.STEP;
  const way: number = side === "before" ? -1 : 1;
  const near: number = way * step;
  const far: number = way * 2 * step;
  const sampled: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity
  > = AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
    AutoMovieEngineKinematics.preparePoseJointCodec(rig),
    step,
    side,
  );
  return (
    t: number,
    duration: number,
  ): prepareContinueHumanFrame.IContinued => {
    const instant: IAutoMovieMotionHumanComposed.IShown = read(t);
    const continued: IAutoMovieMotionHumanComposed.INear = {
      fits: instant.fits,
      tolerance: AutoMovieEngineMotionSampling.samplePoseVelocityTolerance(
        step,
        duration,
      ),
    };
    const shown: IAutoMoviePose = posed(instant.posture);
    const samples: prepareContinueHumanFrame.Samples = [
      posed(read(t, continued).posture),
      posed(read(t + near, continued).posture),
      posed(read(t + far, continued).posture),
    ];
    return {
      state: sampled(
        (): IAutoMoviePose => shown,
        t,
        (at: number): IAutoMoviePose =>
          at === t ? samples[0] : at === t + near ? samples[1] : samples[2],
      ),
      samples,
      posture: instant.posture,
    };
  };
}

export namespace prepareContinueHumanFrame {
  /* A state, and what its rates were read from. */
  export interface IContinued {
    /* The state. */
    state: IAutoMoviePoseState;

    /* The continued samples: the instant, then one and two steps from it. */
    samples: Samples;

    /* The posture shown at the instant. */
    posture: IAutoMovieMotionHumanPosture;
  }

  /* Three poses, nearest first. */
  export type Samples = readonly [
    IAutoMoviePose,
    IAutoMoviePose,
    IAutoMoviePose,
  ];
}
