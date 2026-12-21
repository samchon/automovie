import type {
  IAutoMovieMotionGazeAlternation,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPartAim,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanPartLookTilt,
} from "@automovie/interface";

/**
 * Declares where a person looks and what they point.
 *
 * `at`, `tilt` and `aim` return operations of a composition, on the instants of
 * the clock they are bound on. Time a phase by the look itself with an
 * `operation` length. Use `AutoMovieMotionHumanTrunk.turn` for a twist with no
 * target.
 */
export namespace AutoMovieMotionHumanLook {
  /**
   * Look at a target, following it as it moves.
   *
   * The eyes turn first, then the head and the trunk as far as `recruit` allows.
   *
   * @param props The interval, the target, the parts that may turn, what drew
   *   the look, and the movement a quiet eye serves.
   * @returns The look.
   */
  export function at<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanLook.IAt<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartLookAt<Instant> {
    return {
      type: "lookAt",
      props: props.quiet === undefined ? props : { arrival: "gazeOn", ...props },
    };
  }

  /**
   * Tilt the head toward one shoulder and back, alone or over a look.
   *
   * @param props The interval and the roll in degrees, fixed or a range read at
   *   the performer's skill.
   * @returns The tilt.
   */
  export function tilt<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanLook.ITilt<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartLookTilt<Instant> {
    return { type: "lookTilt", props };
  }

  /**
   * Point a bone or a held prop at a target: an arm, a torch, a muzzle.
   *
   * For a hand that must arrive at a point use `AutoMovieMotionHumanReach.arm`.
   *
   * @param props The interval, the pointed axis, the first joint that may turn
   *   and the target.
   * @returns The aim.
   */
  export function aim<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanLook.IAim<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartAim<Instant> {
    return { type: "aim", props };
  }

  /**
   * Alternate looks at one partner's face and looks away through a conversation.
   *
   * The mean lengths and the directions of looks away are those Acarturk et al.
   * measured for speakers and listeners (2021, J Eye Mov Res 14(1):1, Tables 3
   * and 5). A turn opens on the face, as speakers look up at a turn's end
   * (Kendon 1967).
   *
   * @param props The person, the partner and the turns.
   * @returns The gaze on the film clock.
   */
  export function glances(
    props: IAutoMovieMotionHumanLook.IGlances,
  ): IAutoMovieMotionGazeAlternation {
    const { subject, partner, turns }: typeof props = props;
    return groupGlances({
      subject,
      turns: turns.map((turn) => ({ ...turn, addressee: partner })),
    });
  }

  /**
   * Direct one person's gaze through a group conversation.
   *
   * The speaker looks at whom they address, and everyone else at the speaker
   * (Auer 2018; Holler and Kendrick 2015). The habit is that of `glances`.
   *
   * @param props The person and the turns with their addressees.
   * @returns The gaze on the film clock.
   */
  export function groupGlances(
    props: IAutoMovieMotionHumanLook.IGroupGlances,
  ): IAutoMovieMotionGazeAlternation {
    const { subject, turns }: typeof props = props;
    return {
      type: "gazeAlternation",
      subject,
      spans: turns.map(({ speaker, addressee, start, end, anchor }) => ({
        start,
        end,
        anchor,
        dwells:
          speaker === subject
            ? [
                {
                  target: { kind: "person", subject: addressee, region: "face" },
                  mean: 1.82,
                },
                {
                  target: {
                    kind: "aside",
                    directions: {
                      right: 0.39,
                      left: 0.19,
                      down: 0.2,
                      diagonal: 0.19,
                      up: 0.03,
                    },
                  },
                  mean: 0.83,
                },
              ]
            : [
                {
                  target: { kind: "person", subject: speaker, region: "face" },
                  mean: 3.89,
                },
                {
                  target: { kind: "aside", directions: { diagonal: 1 } },
                  mean: 0.29,
                },
              ],
      })),
    };
  }
}
