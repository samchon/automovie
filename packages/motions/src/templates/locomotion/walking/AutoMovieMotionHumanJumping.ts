import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { jumpPlay } from "../../../internal/play/jumpPlay";

/** Leaps from a stance or a walk onto a chosen spot. */
export namespace AutoMovieMotionHumanJumping {
  export interface IJump extends Omit<
    IAutoMovieMotionHumanJump.IParams,
    "rotation"
  > {
    /** The foot bearing the last push. */
    foot: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;
    /** Rise in metres above the launch support. */
    apex: number;
    /** Time on the launch foot before takeoff, seconds. */
    push: number;
    /** Time to absorb the landing and stand, seconds. */
    recover: number;
    /** Signed turns and the body shape maintained between closing and opening. */
    rotation?: IAutoMovieMotionHumanJumpAirborne.IRotation & {
      shape: "straight" | IAutoMovieMotionHumanExerciseKey.IShape;
    };
  }

  /**
   * Leave one foot, clear both feet at the apex and settle over the world mark.
   *
   * `AutoMovieMotionHumanAerial.jump` leaves both feet and ends as they touch, for a landing
   * of its own.
   */
  export function jump(
    props: IJump,
  ): IAutoMovieMotionHumanPlay {
    const { to, on, foot, apex, push, recover, rotation, manner } = props;
    return jumpPlay({
      name: "jump", feet: foot, apex, push, landing: { recover, ...(on === undefined ? {} : { on }) },
      to: { type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      ...(rotation === undefined ? {} : {
        turning: {
          shape: rotation.shape,
          turns: {
            somersaults: (rotation.way === "backward" || rotation.way === "right" ? -1 : 1)
              * (rotation.somersault ?? 0),
            axis: rotation.way === "left" || rotation.way === "right" ? "sagittal" : "transverse",
            ...(rotation.twist === undefined ? {} : { twists: rotation.twist }),
          },
        },
      }),
      ...(manner === undefined ? {} : { manner }),
    });
  }
}
