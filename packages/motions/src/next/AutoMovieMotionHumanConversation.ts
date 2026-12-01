import { conversationGaze as conversationGazeLaw } from "../everyday/internal/conversationGaze";
import { conversationGroupGaze as conversationGroupGazeLaw } from "../everyday/internal/conversationGroupGaze";
import { conversationShare as conversationShareLaw } from "../everyday/internal/conversationShare";
import type { IAutoMovieMotionHumanConversation } from "@automovie/interface";

/**
 * The Conversation family of motions.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `gaze`: A participant's gaze requests through a conversation with one
 *   partner: the glance model of {@link Model} (Acarturk et al. 2021).
 * - `groupGaze`: Plan a participant's gaze from authored turns in a group
 *   conversation.
 * - `share`: The share of a film span in which the requests target a person's
 *   face.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states.
 */
export namespace AutoMovieMotionHumanConversation {
  /**
   * A participant's gaze requests through a conversation with one partner: the
   * glance model of {@link Model} (Acarturk et al. 2021, Table 3 and Table 5)
   * applied to the same partner on every turn. A turn anchor keeps its seeded
   * glances replayable after edits to other turns.
   *
   * @param params The participant, the partner's subject id, the turns in time
   *   order, the participant's stream and the eye height in metres.
   * @returns Gaze layer requests in time order.
   * @throws {AutoMovieMotionHumanRefusal} For a turn that does not start at a
   *   finite film second, at least 0, or does not end at a finite second after
   *   its start, or on an empty or repeated turn anchor.
   */
  export const gaze: (
    params: IAutoMovieMotionHumanConversation.IGaze,
  ) => IAutoMovieMotionHumanConversation.IGlances = conversationGazeLaw;

  /**
   * Plan a participant's gaze from authored turns in a group conversation.
   *
   * At each turn start the listeners look toward the speaker and the speaker
   * looks toward the authored addressee. Auer (2018, doi:10.1075/ais.10.09aue)
   * observed speakers selecting addressees with gaze in three-party
   * interaction. Holler and Kendrick (2015, doi:10.3389/fpsyg.2015.00098)
   * observed unaddressed listeners shifting to the incoming speaker in
   * questions and replies. Here each change starts on the authored boundary.
   * Consecutive spans with one speaker can redirect their address. A turn
   * anchor keeps its seeded glances replayable after edits to other turns.
   *
   * @param params The participant, the distinct nonempty subject ids including
   *   silent listeners, the ordered non-overlapping speaking spans in film
   *   seconds, the participant's seeded stream and the eye height in metres.
   * @returns Requests for HumanGaze.layer. The last request of each span
   *   releases at its end.
   * @throws When a subject, span, or eye height falls outside the stated
   *   bounds, or on an empty or repeated turn anchor.
   */
  export const groupGaze: (
    params: IAutoMovieMotionHumanConversation.IGroupGaze,
  ) => IAutoMovieMotionHumanConversation.IGlances = conversationGroupGazeLaw;

  /**
   * The share of a film span in which the requests target a person's face. A
   * request ends at its release or the next request, whichever comes first.
   * This measures authored attention without modeling the layer's physical
   * blend.
   *
   * @param params The gaze requests in chronological order and the span's start
   *   and end in film seconds, the end greater than the start.
   * @returns The share in [0, 1].
   */
  export const share: (
    params: IAutoMovieMotionHumanConversation.IShare,
  ) => number = conversationShareLaw;
}
