import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";

/** Take one particle of a cloth or a cord in a hand and bring it to each place in turn. */
export function materialGrip(props: materialGrip.IProps): IAutoMovieMotionHumanOperand<string> {
  const { side, prop, particle, anchored, stages, release, back } = props;
  return AutoMovieMotionHumanGrip.on<string>({
    side, time: stages[0].time, release, back,
    target: {
      type: "material", entity: prop, particle,
      ...(anchored === undefined ? {} : { anchored }),
    },
    stages: stages.map(({ time, to }) => ({
      type: "goal" as const, start: time,
      goal: { effector: { type: "hand" as const, side, surface: "grip" as const }, target: to, align: "frame" as const },
    })),
  });
}

/** Companion types of {@link materialGrip}. */
export namespace materialGrip {
  /** Where the held particle is at an instant. */
  export interface IStage {
    time: string;
    to: IAutoMovieMotionFrameTarget;
  }

  export interface IProps {
    side: AutoMovieHumanSide;
    /** The soft prop. */
    prop: string;
    /** Particle in the textile's native row-major order. */
    particle: number;
    /** Require a declared anchor on the textile. */
    anchored?: true;
    /** The grasp, then every later place in order. */
    stages: readonly [IStage, ...IStage[]];
    /** The instant the fingers open. */
    release: string;
    /** The instant the arm is back in the entered posture. */
    back: string;
  }
}
