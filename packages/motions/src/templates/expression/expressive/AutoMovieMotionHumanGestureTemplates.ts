import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";

/**
 * Communicative gestures, each a play of its own over the entered posture or a
 * carrier.
 *
 * Every number of a gesture is a parameter. A named manner of it, such as a
 * thoughtful nod, is an exported value spread into the parameters. What the
 * eyes, the face or the rest of the body do besides is a change of the play.
 *
 * @example
 *   A thoughtful nod with the lips pressed and the eyes on the partner.
 *   ```ts
 *   AutoMovieMotionHumanChain.modify(
 *     AutoMovieMotionHumanGestureTemplates.nod({
 *       ...AutoMovieMotionHumanGestureTemplates.NODS.slowThoughtful,
 *       hold: 0.3,
 *     }),
 *     {
 *       gaze: {
 *         target: { type: "site", entity: "partner", site: "face" },
 *         recruit: "eyes", start: "start", end: "end",
 *       },
 *       face: { face: {
 *         type: "envelope", target: AutoMovieMotionHumanFaceAct.MICRO_MASKS.lipPress,
 *         onset: "strokeStart", hold: "strokeEnd", offset: "strokeEnd", end: "end",
 *       } },
 *     },
 *   );
 *   ```
 */
export namespace AutoMovieMotionHumanGestureTemplates {
  /**
   * Nod: the head bends forward from the entered attitude and comes back, once a
   * repetition.
   *
   * @param props The size at each joint, the repetitions and their time.
   * @returns The play. Its stroke runs from `strokeStart` to `strokeEnd`.
   */
  export function nod(props: INod): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanEveryday.gesture({ ...props, kind: "nod" }),
      name: "nod",
    };
  }

  /**
   * Shake the head: it turns to one side, across to the other and back, once a
   * repetition.
   *
   * @param props The side turned to first, the size at each joint, the
   *   repetitions and their time.
   * @returns The play. Its stroke runs from `strokeStart` to `strokeEnd`.
   */
  export function shakeHead(props: IShakeHead): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanEveryday.gesture({ ...props, kind: "shakeHead" }),
      name: "shakeHead",
    };
  }

  /**
   * Lift the chin once, as in a greeting from afar.
   *
   * @param props The size at each joint, the seconds up, held and back.
   * @returns The play. The chin is up from `strokeStart` to `retract`.
   */
  export function chinLift(props: IChinLift): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanEveryday.gesture({ ...props, kind: "chinLift" }),
      name: "chinLift",
    };
  }

  /** The parameters of {@link nod}. */
  export type INod = Omit<IAutoMovieMotionHumanGesture.INod, "kind">;

  /** The parameters of {@link shakeHead}. */
  export type IShakeHead = Omit<IAutoMovieMotionHumanGesture.IShakeHead, "kind">;

  /** The parameters of {@link chinLift}. */
  export type IChinLift = Omit<IAutoMovieMotionHumanGesture.IChinLift, "kind">;

  /**
   * Nods by what they say. The sizes and times are authored choices. The joints of a
   * nod bend by no more together than the 20 degrees Hadar et al. measured in
   * conversation (1983, Hum Mov Sci 2:35).
   */
  export const NODS = {
    /** One small dip: I see. */
    quickAcknowledge: { swing: { head: 5, neck: 3 }, count: 1, cycle: 0.3, hold: 0 },

    /** Yes. */
    affirmative: { swing: { head: 9, neck: 5 }, count: 2, cycle: 0.4, keep: 0.7, hold: 0 },

    /** Weighing what was said. */
    slowThoughtful: { swing: { head: 11.5, neck: 6.5 }, count: 2, cycle: 0.45, keep: 0.8, hold: 0 },

    /** Yes, with the upper trunk in it. */
    emphatic: { swing: { head: 11, neck: 6, chest: 3 }, count: 3, cycle: 0.28, keep: 0.8, hold: 0 },
  } as const satisfies Record<string, INod>;

  /**
   * Shakes of the head by what they say. The sizes and times are authored
   * choices. The side is the scene's.
   */
  export const HEAD_SHAKES = {
    /** No. */
    plain: { swing: { head: 10, neck: 6 }, count: 2, cycle: 0.5, keep: 0.8, hold: 0 },

    /** No, and that is final. */
    firm: { swing: { head: 13, neck: 8 }, count: 3, cycle: 0.45, keep: 0.9, hold: 0 },

    /** I cannot believe it. */
    disbelief: { swing: { head: 9, neck: 5 }, count: 4, cycle: 0.6, keep: 0.8, hold: 0 },
  } as const satisfies Record<string, Omit<IShakeHead, "side">>;

  /** Lifts of the chin. The sizes and times are authored choices. */
  export const CHIN_LIFTS = {
    /** A greeting in passing. */
    greeting: { lift: { head: 10, neck: 5 }, approach: 0.25, retract: 0.2, hold: 0 },
  } as const satisfies Record<string, IChinLift>;

  /** Faces that go with a movement of the head. The weights are authored choices. */
  export const FACES = {
    /** The brows up, with {@link chinLift}. */
    browFlash: {
      name: "browFlash", bases: [],
      channels: { browInnerUp: 0.4, browOuterUpLeft: 0.5, browOuterUpRight: 0.5 },
    },

    /** The brows drawn down, with a {@link shakeHead} of disbelief. */
    browFurrow: {
      name: "browFurrow", bases: [],
      channels: { browDownLeft: 0.4, browDownRight: 0.4 },
    },
  } as const satisfies Record<string, IAutoMovieExpressionRecipe>;
}
