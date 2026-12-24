import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnastics,
} from "@automovie/interface";

/**
 * The courses of the common tumbling skills: where the palms and the soles bear, the
 * posture at each beat and its seconds, for `AutoMovieMotionHumanGymnastics.tumble`.
 *
 * Every place is a share of the performer's own body, from where the performer stands as
 * the skill begins, so skills follow one another without a mark on the floor. The side
 * that leads is the author's, and the other side is its mirror image. The shares, the
 * postures and the seconds are authored form; no measurement of a gymnast was read.
 *
 * @example
 *   AutoMovieMotionHumanGymnastics.tumble({
 *     ...AutoMovieMotionHumanTumblingCourse.cartwheel({ lead: "left" }), blend: 0.15,
 *   });
 * @todo Waits for a flight between two supports that lasts as long as the rise of the
 *   body's middle asks. Then the height of the spring replaces the seconds of `feetDown`
 *   in the skills that fly, and those of `handsDown` in the vault.
 */
export namespace AutoMovieMotionHumanTumblingCourse {
  /** A skill on the floor. */
  export interface IFloor<Beat extends string> {
    /** The first hand to bear. */
    lead: AutoMovieHumanSide;

    /**
     * Where the skill begins: a frame on the floor whose +Z is the way the performer
     * faces and whose +Y is up. Between the performer's own soles when absent.
     */
    from?: IAutoMovieMotionFrameTarget;

    /** Seconds of the beats that differ from the usual ones, each longer than 0. */
    seconds?: Readonly<Partial<Record<Beat, number>>>;
  }

  /** A vault over a box. */
  export interface IVault {
    /** The top of the box where the hands bear, +Y out of it and +Z the way of the vault. */
    box: IAutoMovieMotionFrameTarget;

    /** The mat where the feet land, +Y out of it and +Z the way of the vault. */
    mat: IAutoMovieMotionFrameTarget;

    /** Seconds of the beats that differ from the usual ones, each longer than 0. */
    seconds?: Readonly<Partial<Record<FlyingBeat, number>>>;
  }

  /** The beats of a cartwheel in their order. */
  export type WheelBeat =
    | "kick" | "handsDown" | "inverted" | "firstHandUp" | "firstFootDown" | "feetDown" | "relax";

  /** The beats of a skill that springs from both palms, in their order. */
  export type FlyingBeat = "kick" | "handsDown" | "inverted" | "release" | "feetDown" | "relax";

  /** A cartwheel toward the leading side, which ends as it began, a wheel's roll aside. */
  export function cartwheel(
    props: IFloor<WheelBeat>,
  ): IAutoMovieMotionHumanGymnastics.ICartwheel {
    const { lead, from = STANCE } = props;
    const side: number = lead === "left" ? 1 : -1;
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const seconds = { ...WHEEL_SECONDS, ...props.seconds };
    const hand = (first: boolean) => station(from, {
      x: { shares: { stature: side * (first ? 0.4 : 0.6) } },
    });
    const foot = (of: AutoMovieHumanSide) => station(from, {
      x: {
        shares: { stature: side * 0.95, shoulderHalfWidth: apart(of, 0.75) },
      },
    });
    const straight: IAutoMovieMotionHumanExerciseKey.IKey = posture(
      0,
      0,
      side * 360,
    );
    return {
      kind: "cartwheel",
      lead,
      hands: { left: hand(lead === "left"), right: hand(lead === "right") },
      feet: { left: foot("left"), right: foot("right") },
      kick: { seconds: seconds.kick, posture: posture(35, -side * 35, 0, 80) },
      handsDown: { seconds: seconds.handsDown, posture: folded(lead, side * 90) },
      // Both arms follow the line between the hand stations.
      inverted: { seconds: seconds.inverted, posture: posture(180, 0, side * 180, 180) },
      // Continue from the inverted pitch and heading without rewinding either axis.
      firstHandUp: { seconds: seconds.firstHandUp, posture: posture(180, -side * 58, side * 180, 142) },
      firstFootDown: { seconds: seconds.firstFootDown, posture: folded(trail, side * 270) },
      feetDown: { seconds: seconds.feetDown, posture: straight },
      relax: { seconds: seconds.relax, posture: straight },
    };
  }

  /** A round-off, which lands on both feet and faces back to where it began. */
  export function roundOff(
    props: IFloor<FlyingBeat>,
  ): IAutoMovieMotionHumanGymnastics.IRoundOff {
    const { lead, from = STANCE } = props;
    const straight: IAutoMovieMotionHumanExerciseKey.IKey = posture(0, 0, 180);
    return {
      kind: "roundOff",
      lead,
      hands: springHands(from),
      // The performer lands turned, so each foot stands on the other side of the line.
      feet: { left: landing(from, "right", 180), right: landing(from, "left", 180) },
      // Both hands still bear at the release. The half turn happens in the flight after it.
      ...spring(lead, { ...SPRING_SECONDS, ...props.seconds }, straight),
    };
  }

  /** A front handspring, which flies from both palms onto both feet, facing ahead. */
  export function frontHandspring(
    props: IFloor<FlyingBeat>,
  ): IAutoMovieMotionHumanGymnastics.IHandspring {
    const { lead, from = STANCE } = props;
    return {
      kind: "frontHandspring",
      lead,
      hands: springHands(from),
      feet: { left: landing(from, "left"), right: landing(from, "right") },
      ...spring(lead, { ...SPRING_SECONDS, ...props.seconds }, posture(0, 0, 0)),
    };
  }

  /** A handspring over a box, with a flight onto it and a flight off it. */
  export function handspringVault(
    props: IVault,
  ): IAutoMovieMotionHumanGymnastics.IHandspringVault {
    const { box, mat } = props;
    const seconds = { ...VAULT_SECONDS, ...props.seconds };
    const beside = (
      of: IAutoMovieMotionFrameTarget,
      side: AutoMovieHumanSide,
      shoulders: number,
    ) =>
      station(of, {
        x: { shares: { shoulderHalfWidth: apart(side, shoulders) } },
      });
    return {
      kind: "handspringVault",
      hands: { left: beside(box, "left", 1), right: beside(box, "right", 1) },
      feet: { left: beside(mat, "left", 0.75), right: beside(mat, "right", 0.75) },
      kick: { seconds: seconds.kick, posture: posture(28, 0, 0, 130) },
      handsDown: { seconds: seconds.handsDown, posture: posture(140, 0, 0, 160) },
      // The body is still rising as the hands meet the box, and turns over on that rise.
      inverted: { seconds: seconds.inverted, posture: posture(180, 0, 0, 180) },
      release: { seconds: seconds.release, posture: posture(220, 0, 0, 155) },
      feetDown: { seconds: seconds.feetDown, posture: posture(20, 0, 0) },
      relax: { seconds: seconds.relax, posture: posture(0, 0, 0) },
    };
  }

  const WHEEL_SECONDS: Readonly<Record<WheelBeat, number>> = {
    kick: 0.3,
    handsDown: 0.32,
    inverted: 0.3,
    firstHandUp: 0.18,
    firstFootDown: 0.24,
    feetDown: 0.18,
    relax: 0.36,
  };

  const SPRING_SECONDS: Readonly<Record<FlyingBeat, number>> = {
    kick: 0.3,
    handsDown: 0.32,
    inverted: 0.3,
    release: 0.16,
    feetDown: 0.52,
    relax: 0.36,
  };

  const VAULT_SECONDS: Readonly<Record<FlyingBeat, number>> = {
    kick: 0.32,
    handsDown: 0.36,
    inverted: 0.15,
    release: 0.16,
    feetDown: 0.52,
    relax: 0.45,
  };

  /** The floor between the performer's soles, turned the way the performer faces. */
  const STANCE: IAutoMovieMotionFrameTarget = {
    type: "between",
    a: { type: "site", site: "soleLeft" },
    b: { type: "site", site: "soleRight" },
    axes: "root",
  };

  /** The beats that a round-off and a front handspring have in common. */
  function spring(
    lead: AutoMovieHumanSide,
    seconds: Readonly<Record<FlyingBeat, number>>,
    landed: IAutoMovieMotionHumanExerciseKey.IKey,
  ): Pick<IAutoMovieMotionHumanGymnastics.IHandspring, FlyingBeat> {
    return {
      kick: { seconds: seconds.kick, posture: posture(35, 0, 0, 80) },
      handsDown: { seconds: seconds.handsDown, posture: folded(lead, 0) },
      inverted: { seconds: seconds.inverted, posture: posture(180, 0, 0, 180) },
      release: { seconds: seconds.release, posture: posture(225, 0, 0, 155) },
      feetDown: { seconds: seconds.feetDown, posture: landed },
      relax: { seconds: seconds.relax, posture: landed },
    };
  }

  function springHands(
    from: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanGymnastics.IContactCourse["hands"] {
    const hand = (side: AutoMovieHumanSide) =>
      station(from, {
        x: { shares: { shoulderHalfWidth: apart(side, 1) } },
        z: { shares: { stature: 0.56 } },
      });
    return { left: hand("left"), right: hand("right") };
  }

  function landing(
    from: IAutoMovieMotionFrameTarget, side: AutoMovieHumanSide, yaw?: number,
  ): IAutoMovieMotionFrameTarget {
    return station(from, {
      x: { shares: { shoulderHalfWidth: apart(side, 0.75) } },
      z: { shares: { stature: 1.3 } },
      ...(yaw === undefined ? {} : { yaw }),
    });
  }

  function station(
    of: IAutoMovieMotionFrameTarget, place: Pick<IAutoMovieMotionFrameTargetProportional, "x" | "z" | "yaw">,
  ): IAutoMovieMotionFrameTargetProportional {
    return { type: "proportional", of, axes: "of", ...place };
  }

  /** A share out to one side: +X is the performer's left. */
  function apart(side: AutoMovieHumanSide, share: number): number {
    return side === "left" ? share : -share;
  }

  /** The body folded onto the hands, with the supporting leg and both arms straight down. */
  function folded(
    foot: AutoMovieHumanSide,
    yaw: number,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const key: IAutoMovieMotionHumanExerciseKey.IKey = posture(
      FOLD,
      0,
      yaw,
      FOLD,
    );
    return {
      ...key,
      joints: {
        ...key.joints,
        [foot === "left" ? "leftUpperLeg" : "rightUpperLeg"]: [FOLD, 0, 0],
      },
    };
  }

  /** Degrees the trunk is turned over as the hands come down. */
  const FOLD = 120;

  function posture(
    pitch: number,
    roll: number,
    yaw: number,
    arm: number = 0,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return {
      pitch,
      roll,
      yaw,
      lift: 0,
      joints: arm === 0
        ? {}
        : { leftUpperArm: [arm, 0, 0], rightUpperArm: [arm, 0, 0] },
    };
  }
}
