import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";

/**
 * An arm that goes to places given as a direction out of the shoulder and how
 * far the arm is stretched along it, so the hand goes alike for a child and a
 * giant. Ahead is the way the performer faces.
 *
 * @param side The arm.
 * @param props The elbow, the hand and the places in order.
 * @returns The arm's reach, back at the end of the action.
 */
export function stretchedArm(
  side: AutoMovieHumanSide,
  props: stretchedArm.IProps,
): IAutoMovieMotionHumanPartReachArm<string>["props"] {
  return {
    side,
    elbow: props.elbow === "out"
      ? AutoMovieMotionHumanBend.arm(side, "shoulder", 1, 0)
      : AutoMovieMotionHumanBend.arm(
          side,
          "hips",
          props.elbow === "back" ? 0.5 : 1,
          props.elbow === "back" ? -1.5 : 0,
        ),
    ...(props.shape === undefined ? {} : { shape: props.shape }),
    recourse: [],
    back: "end",
    stages: props.places.map(({ start, end, ...place }) => ({
      type: "goal",
      start,
      end: end ?? start,
      goal: stretchedArm.goal(side, place),
    })),
  };
}

export namespace stretchedArm {
  export interface IProps {
    /** Whether the elbow is held out at shoulder height, hangs by the side or is drawn back behind it. */
    elbow: "out" | "down" | "back";

    /** The hand; what the performance gives it when absent. */
    shape?: IAutoMovieMotionHumanHand.Shape;

    /** The places in order, each with the events between which the hand is there. */
    places: readonly (IPlace & { start: string; end?: string })[];
  }

  export interface IPlace {
    /**
     * Where the line starts: at the arm's own shoulder, or midway between both, so
     * that two hands meet ahead of the breastbone.
     */
    from?: "shoulder" | "middle";

    /** Degrees the line goes out to the arm's own side from straight ahead. */
    out: number;

    /** Degrees the line rises above level. */
    up: number;

    /**
     * The distance of the hand from its shoulder, a share of the arm's length.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    stretch: number;

    /** Which way the palm faces, seen by the left hand; the right one mirrors it. */
    palm: IAutoMovieVector3;

    /** Which way the fingers point as nearly as the palm allows, seen by the left hand. */
    fingers: IAutoMovieVector3;

    /**
     * How far outward from the line the palm lies: on the side of this round
     * prop, or this many of the performer's own head radii.
     */
    beside?: string | number;
  }

  /** One of these places without the palm's attitude: where a hand or its fist is. */
  export function point(
    side: AutoMovieHumanSide, place: Omit<IPlace, "palm" | "fingers">,
  ): IAutoMovieMotionFrameTarget {
    const out: 1 | -1 = side === "left" ? 1 : -1;
    const line: IAutoMovieMotionFrameTargetProportional = {
      type: "proportional",
      of: SHOULDERS,
      axes: "heading",
      x: {
        shares: {
          shoulderHalfWidth: place.from === "middle" ? 0 : out,
          ...(typeof place.beside === "number" ? { headRadius: out * place.beside } : {}),
        },
        ...(typeof place.beside === "string" ? { radii: { [place.beside]: out } } : {}),
      },
      yaw: out * place.out,
      pitch: -place.up,
    };
    return {
      type: "extended",
      of: line,
      limb: "arm",
      side,
      share: place.stretch,
    };
  }

  /** The frame of the palm at one of these places: `+Y` the way it faces and `+Z` the way the fingers point. */
  export function frame(
    side: AutoMovieHumanSide,
    place: IPlace,
  ): IAutoMovieMotionFrameTarget {
    const out: 1 | -1 = side === "left" ? 1 : -1;
    const at = point(side, place);
    return {
      type: "proportional",
      // The point with the performer's own heading, whichever way that is in the film.
      of: { type: "between", a: at, b: at, axes: "root" },
      facing: {
        y: { ...place.palm, x: out * place.palm.x },
        z: { ...place.fingers, x: out * place.fingers.x },
        exact: "y",
      },
    };
  }

  /** The palm brought to one of these places. */
  export function goal(
    side: AutoMovieHumanSide,
    place: IPlace,
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side, surface: "palm" },
      target: frame(side, place),
      align: "frame",
      track: "live",
    };
  }
}

const SHOULDERS: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};
