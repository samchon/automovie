import type { Voicing as ResolvePianoScoreVoicingVoicing } from "../resolve-piano-score-voicing/Voicing";

/**
 * One hand's position on its voicing and the preceding transport.
 */
export interface ISample {
  /**
   * The place of the voicing the hand plays or travels to in the timeline.
   */
  index: number;

  /**
   * The voicing the hand plays or travels to.
   */
  note: ResolvePianoScoreVoicingVoicing;

  /**
   * The voicing before it, none for the first.
   */
  previous: ResolvePianoScoreVoicingVoicing | undefined;

  /**
   * The hand's transport from the previous voicing, a share in [0, 1].
   */
  transport: number;
}
