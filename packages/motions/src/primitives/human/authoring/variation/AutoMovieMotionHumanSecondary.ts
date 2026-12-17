import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanBreath,
  IAutoMovieMotionHumanLayerAffect,
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieMotionHumanPartFollow,
  IAutoMovieMotionHumanPulses,
  IAutoMovieResult,
} from "@automovie/interface";

import { AFFECT_DISPLAYS } from "../../../../internal/affect-displays/AFFECT_DISPLAYS";
import { admitAffectLayer } from "../../../../internal/motion-compiler/film/affect/admitAffectLayer";
import { admitBreathLayer } from "../../../../internal/motion-compiler/film/layers/admitBreathLayer";

/**
 * Declares motion that follows from what the body already does: a limp limb
 * that swings after its driver, breathing, and shown affect.
 */
export namespace AutoMovieMotionHumanSecondary {
  /**
   * Declare a chain of bones that swings after its driver, lagging, overshooting
   * and settling as a limp segment does.
   *
   * Use it for a segment the person does not hold: a hand let go limp, a leg out
   * of a lost stirrup, an unconscious head. Declare it after the operations that
   * move the driver. The chain rests in the shape it has at `start`.
   *
   * @param props The chain from the driver outward, the driver, the window, and
   *   the natural frequency and damping ratio.
   * @returns The operation.
   */
  export function follow<Instant extends string>(
    props: IAutoMovieMotionHumanPartFollow<Instant>["props"],
  ): IAutoMovieMotionHumanPartFollow<Instant> {
    return { type: "follow", props };
  }

  /**
   * Declare breathing over everything a performer does.
   *
   * Give it as a performer's layer. Planted feet and gripping hands stay where
   * they are. Without a rate, each performer breathes at their own adult resting
   * rate. State a child's rate. A bout of exertion quickens and deepens the
   * breath and fades over its recovery. Use {@link affect} for a laugh or a sigh.
   *
   * @param options The resting rate and the bouts of exertion.
   * @returns The layer of the admitted bouts, or none for a rate that is not
   *   positive or when no bout is admitted. A bout is refused for a `level`
   *   outside 0 to 1, a `recovery` that is not positive or an `end` before its
   *   `start`.
   */
  export function breath(
    options: IAutoMovieMotionHumanBreath.IOptions = {},
  ): IAutoMovieResult<
    IAutoMovieMotionHumanLayerBreath,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanLayerBreath | null
  > {
    return admitBreathLayer(options);
  }

  /**
   * Declare shown affect over everything a performer does: laughing, sighing,
   * yawning, coughing, sneezing, shivering, sobbing, weeping or gasping.
   *
   * Give it as a performer's layer. A hand on a contact stays there.
   *
   * @param displays The displays, in any order. Overlapping ones add.
   * @returns The layer of the admitted displays, or none when every display is
   *   refused. A display is refused for a duration that is not positive or an
   *   amplitude that is not finite.
   */
  export function affect(
    displays: readonly IAutoMovieMotionHumanAffect.IDisplay[],
  ): IAutoMovieResult<
    IAutoMovieMotionHumanLayerAffect,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanLayerAffect | null
  > {
    return admitAffectLayer({
      type: "affect",
      displays: displays.map(
        ({
          kind,
          time,
          duration = AFFECT_DISPLAYS[kind].duration,
          amplitude = 1,
          seed,
        }: IAutoMovieMotionHumanAffect.IDisplay): IAutoMovieMotionHumanPulses => ({
          name: kind,
          time,
          duration,
          amplitude,
          ...(seed === undefined ? {} : { seed }),
          pulses: AFFECT_DISPLAYS[kind].pulses,
        }),
      ),
    });
  }
}
