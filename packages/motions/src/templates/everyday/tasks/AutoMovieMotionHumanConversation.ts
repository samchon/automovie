import type {
  IAutoMovieMotionGazeAlternation,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";

/** Directs a participant's attention during conversation. */
export namespace AutoMovieMotionHumanConversation {
  /**
   * Looks at one partner and away through their shared turns.
   *
   * Each turn opens on the partner's face. Give a turn an anchor to keep its
   * looks when other turns change.
   *
   * @param props The participant, the partner, the habit of looking, such as
   *   `AutoMovieMotionHumanLook.CONVERSATION`, and the turns in film order.
   * @returns The participant's gaze on the film clock.
   */
  export function gaze(
    props: IAutoMovieMotionHumanLook.IGlances,
  ): IAutoMovieMotionGazeAlternation {
    return AutoMovieMotionHumanLook.glances(props);
  }

  /**
   * Directs a participant's gaze across a group conversation.
   *
   * The speaker looks at the addressee and everyone else at the speaker. Split a
   * continuous utterance into turns when the speaker changes addressee.
   *
   * @param props The participant, the habit of looking and the turns with their
   *   addressees.
   * @returns The participant's gaze on the film clock.
   */
  export function groupGaze(
    props: IAutoMovieMotionHumanLook.IGroupGlances,
  ): IAutoMovieMotionGazeAlternation {
    return AutoMovieMotionHumanLook.groupGlances(props);
  }
}
