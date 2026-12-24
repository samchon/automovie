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
   * @todo A roll past the neck waits for a goal whose shortfall is reported. Today
   *   the compiler cuts it to the range of the joints and says nothing.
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
   * @todo Waits for a goal on the direction of an axis that the joints from `root`
   *   on share. Then this declaration plays as it stands; today the compiler has no
   *   law for a part `aim` that stands alone.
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
   * The looks Acarturk et al. measured for speakers and listeners face to face
   * (2021, J Eye Mov Res 14(1):1, Tables 3 and 5).
   */
  export const CONVERSATION: IAutoMovieMotionHumanLook.IGlanceHabit = {
    speaking: {
      face: 1.82,
      away: 0.83,
      directions: {
        right: 0.39,
        left: 0.19,
        down: 0.2,
        diagonal: 0.19,
        up: 0.03,
      },
    },
    listening: { face: 3.89, away: 0.29, directions: { diagonal: 1 } },
  };

  /**
   * Alternate looks at one partner's face and looks away through a conversation.
   *
   * A turn opens on the face, as speakers look up at a turn's end (Kendon 1967).
   *
   * @param props The person, the partner, the habit, such as `CONVERSATION`, and
   *   the turns.
   * @returns The gaze on the film clock.
   */
  export function glances(
    props: IAutoMovieMotionHumanLook.IGlances,
  ): IAutoMovieMotionGazeAlternation {
    const { subject, partner, habit, turns }: typeof props = props;
    return groupGlances({
      subject,
      habit,
      turns: turns.map((turn) => ({ ...turn, addressee: partner })),
    });
  }

  /**
   * Direct one person's gaze through a group conversation.
   *
   * The speaker looks at whom they address, and everyone else at the speaker
   * (Auer 2018; Holler and Kendrick 2015).
   *
   * @param props The person, the habit and the turns with their addressees.
   * @returns The gaze on the film clock.
   */
  export function groupGlances(
    props: IAutoMovieMotionHumanLook.IGroupGlances,
  ): IAutoMovieMotionGazeAlternation {
    const { subject, habit, turns }: typeof props = props;
    return {
      type: "gazeAlternation",
      subject,
      spans: turns.map(({ speaker, addressee, start, end, anchor }) => {
        const speaks: boolean = speaker === subject;
        const { face, away, directions }: IAutoMovieMotionHumanLook.IGlanceShare =
          speaks ? habit.speaking : habit.listening;
        return {
          start,
          end,
          anchor,
          dwells: [
            {
              target: { kind: "person", subject: speaks ? addressee : speaker, region: "face" },
              mean: face,
            },
            { target: { kind: "aside", directions }, mean: away },
          ],
        };
      }),
    };
  }
}
