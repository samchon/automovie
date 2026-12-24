import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { HAMMER_TURN } from "./HAMMER_TURN";
import { stretchedArm } from "./stretchedArm";

/**
 * Whole turns of a hammer thrower on heel and ball, on any body.
 *
 * The thrower turns toward the pivot foot. Every mark is read from the feet as the
 * action is entered: the foot turns on its heel, then on the place where its ball has
 * come to, and the free sole lands where it stood beside the pivot foot. So a turn
 * carries the whole stance on by what the two pivots carry the heel.
 *
 * @param props The pivot foot, the turns, the hands and the pace.
 * @returns The wind-up, the turns with their marks, the recovery and the hands.
 */
export function hammerTurns(props: hammerTurns.IProps): hammerTurns.ITurning {
  const { pivot, turns, release = false } = props;
  const form = HAMMER_TURN;
  const seconds: hammerTurns.ISeconds = { ...form.seconds, ...props.seconds };
  const free = AutoMovieMotionHumanSide.other(pivot);
  const way: 1 | -1 = pivot === "left" ? 1 : -1;
  const site = (
    point: "heel" | "ball" | "sole",
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTarget =>
    ({ type: "site", site: `${point}${side === "left" ? "Left" : "Right"}` });
  const entered = site("heel", pivot);
  const firstBall = about(entered, site("ball", pivot), way * form.onHeel);
  const secondHeel = about(firstBall, entered, way * (360 - form.onHeel));
  /** Where a place of the stance is after so many whole turns. */
  const carried = (
    of: IAutoMovieMotionFrameTarget,
    turned: number,
  ): IAutoMovieMotionFrameTarget => {
    let place = of;
    for (let i = 0; i < turned; i++)
      place =
        { type: "kept", of: place, from: entered, to: secondHeel, axes: "world" };
    return place;
  };
  const posture = (
    yaw: number,
    pitch: number,
    joints: IAutoMovieMotionHumanPose.IBodyShape["joints"],
  ) =>
    ({ yaw: way * yaw, pitch, joints });
  const bent = (
    flexion: number,
    other: number = flexion,
  ): IAutoMovieMotionHumanPose.IBodyShape["joints"] =>
    ({
      [`${pivot}LowerLeg`]: { flexion },
      [`${free}LowerLeg`]: { flexion: other },
    });
  const last = `turn${turns}`;
  const hands: readonly AutoMovieHumanSide[] = props.hand === undefined
    ? ["left", "right"]
    : [props.hand];
  return {
    windup: { seconds: seconds.windup, posture: posture(0, form.pitch.windup, bent(form.knees.both)) },
    turns: Array.from({ length: turns }, (_, index) => {
      const pace = form.quicker ** index;
      const yaw = 360 * index;
      return {
        heel: {
          seconds: seconds.heel * pace, target: carried(entered, index),
          posture: posture(yaw + form.onHeel, form.pitch.heel, {
            ...bent(form.knees.pivot, form.knees.free), [`${free}UpperLeg`]: { flexion: form.freeHip },
          }),
        },
        ball: {
          seconds: seconds.ball * pace, target: carried(firstBall, index),
          posture: posture(yaw + form.bodyAtBall, form.pitch.ball, bent(form.knees.pivot)),
        },
        plant: {
          seconds: seconds.plant * pace, target: carried(site("sole", free), index + 1),
          posture: posture(yaw + 360, form.pitch.plant, bent(form.knees.both)),
        },
      };
    }),
    recovery: {
      seconds: seconds.recover,
      posture: posture(360 * turns + (release ? form.followed : 0), form.pitch.end, bent(form.knees.end)),
    },
    hands: hands.map((side) => AutoMovieMotionHumanReach.arm(stretchedArm(side, {
      elbow: "down",
      ...(props.hand === undefined ? { shape: "fist" } : {}),
      places: [
        // Both fists lie side by side on a handle that is only mimed.
        { ...form.turning, ...(props.hand === undefined ? { beside: 0.5 } : {}), start: "heel", end: release ? `plant${turns}` : last },
        ...(release ? [{ ...form.released, ...(props.hand === undefined ? { beside: 0.5 } : {}), start: last }] : []),
      ],
    }))),
  };
}

/** A place turned about the upright line through another one. */
function about(
  pivot: IAutoMovieMotionFrameTarget,
  of: IAutoMovieMotionFrameTarget,
  degrees: number,
): IAutoMovieMotionFrameTarget {
  return {
    type: "turn",
    degrees,
    of,
    from: pivot,
    to: {
      type: "offset",
      of: pivot,
      axes: "world",
      transform: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}

/** Companion types of {@link hammerTurns}. */
export namespace hammerTurns {
  export interface IProps {
    /** The foot that turns; the thrower turns toward its side. */
    pivot: AutoMovieHumanSide;

    /** Whole turns. */
    turns: number;

    /** The hands open at the end of the last turn. */
    release?: boolean;

    /** The hand that carries a real hammer; both hands mime one when absent. */
    hand?: AutoMovieHumanSide;

    /** The pace, in place of the form's own; each part alone. */
    seconds?: Partial<ISeconds>;
  }

  /** The seconds of the parts; those of a turn are the first turn's. */
  export interface ISeconds {
    windup: number;
    heel: number;
    ball: number;
    plant: number;
    recover: number;
  }

  /** The body at the end of a part and the seconds that lead there. */
  export interface IBeat {
    seconds: number;
    posture: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
  }

  /** A part that bears on a mark. */
  export interface IPlant extends IBeat {
    target: IAutoMovieMotionFrameTarget;
  }

  /** What the thrower's feet, body and hands do. */
  export interface ITurning {
    windup: IBeat;
    turns: readonly { heel: IPlant; ball: IPlant; plant: IPlant }[];
    recovery: IBeat;
    hands: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}
