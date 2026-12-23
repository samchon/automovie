import type { IAttitude } from "../../../../internal/attitude/IAttitude";
import { attitudes } from "../../../../internal/attitude/attitudes";
import { CARRIAGE_FACES } from "../../../../internal/carriage/CARRIAGE_FACES";
import { GESTURE_FACES } from "../../../../internal/gesture/GESTURE_FACES";
import type { handPhrase } from "../../../../internal/gesture/handPhrase";

/**
 * Declares what somebody does in a conversation while they listen, think, speak
 * and react.
 *
 * Every turn is an attitude of the whole body that grows out of the one before.
 * It moves no foot and names no base, so it lies over a stand as well as a seat,
 * and a hand that a turn leaves out stays free for what it holds.
 *
 * @example
 *   // Listen to the visitor, think it over and answer.
 *   const { ROLES } = AutoMovieMotionHumanDialogueState;
 *   const { clock, operations } = AutoMovieMotionHumanDialogueState.over({
 *     turns: [
 *       { ...ROLES.listening, name: "listen", approach: 0.4, hold: 3, gaze: { target: visitor, recruit: "head" } },
 *       { ...ROLES.thinking, name: "think", approach: 0.4, hold: 1.5 },
 *       { ...ROLES.speaking, name: "answer", approach: 0.3, hold: 2.5, gaze: { target: visitor, recruit: "head" } },
 *     ],
 *     retract: 0.5,
 *   });
 */
export namespace AutoMovieMotionHumanDialogueState {
  /**
   * Pass through the turns of a conversation in order.
   *
   * A turn is there from the instant of its `name` to `<name>Leave`. Pin that
   * name to a word of the other to answer it.
   *
   * @param props The turns and the way back.
   * @returns The clock and what the body does on it.
   */
  export function over(props: IOver): IStaged {
    return attitudes(props.turns, props.retract);
  }

  /** The parameters of {@link over}. */
  export interface IOver {
    /**
     * The turns in order.
     *
     * @minItems 1
     */
    readonly turns: readonly ITurn[];

    /**
     * Seconds from the last turn back to the entered posture.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** One turn of a conversation. */
  export type ITurn = IAttitude;

  /** The clock and the operations of a conversation. */
  export type IStaged = handPhrase.IPhrase;

  /**
   * What each role does, apart from its name, its seconds and where it looks. The
   * numbers are authored choices.
   */
  export const ROLES = {
    /** Waiting, nothing to say. */
    idle: { face: CARRIAGE_FACES.content },

    /** Leaning in, the head a little to one side, with small nods. */
    listening: {
      face: CARRIAGE_FACES.attentive, lean: 4, angles: { head: [0, 5, 0] },
      swings: [{ angles: { head: [6, 0, 0] }, repeat: { count: 2 } }],
    },

    /**
     * Looking away and up, a finger at the chin.
     *
     * @todo Waits for an arm whose elbow is chosen so that the arm clears the body.
     *   The forearm passes 43 mm into the chest of an average man today.
     */
    thinking: {
      face: GESTURE_FACES.thoughtful, angles: { neck: [-3, 0, 8], head: [-5, 0, 10] },
      hands: [{ side: "right", surface: "indexPad", fingers: "eased", at: { type: "site", site: "chin" }, touch: true }],
    },

    /** Both palms open before the body, the head going with the words. */
    speaking: {
      face: CARRIAGE_FACES.attentive, lean: 2,
      hands: [
        {
          side: "left", fingers: "eased",
          at: { out: 1, up: -0.9, ahead: 1.2, fingers: { x: 0, y: 0.1, z: 1 }, palm: { x: -0.6, y: 0.8, z: 0 } },
        },
        {
          side: "right", fingers: "eased",
          at: { out: 1, up: -0.9, ahead: 1.2, fingers: { x: 0, y: 0.1, z: 1 }, palm: { x: -0.6, y: 0.8, z: 0 } },
        },
      ],
      swings: [{ angles: { head: [3, 0, 2], leftHand: [6, 0, 0], rightHand: [6, 0, 0] }, repeat: { count: 3 } }],
    },

    /** Taken aback: the brows up, the chest and the head drawn back. */
    reacting: {
      face: GESTURE_FACES.eureka, angles: { chest: [-4, 0, 0], head: [-4, 0, 0], leftShoulder: [0, 4, 0], rightShoulder: [0, 4, 0] },
    },
  } as const satisfies Record<string, Omit<ITurn, "name" | "approach" | "hold">>;
}
